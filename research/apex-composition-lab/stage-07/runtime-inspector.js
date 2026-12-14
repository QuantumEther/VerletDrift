(() => {
  'use strict';

  const historyLimit = 24;
  const intervalMs = 160;
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const format = value => finite(value) ? Number(value.toPrecision(7)).toString() : '—';
  const rowLabels = [
    ['base','Base'], ['effective','Effective'], ['requested','Requested target'],
    ['scheduled','Last scheduled target'], ['instantaneous','Reported AudioParam.value'],
    ['consumer','Consumer'], ['metadata','Quantity / representation'],
    ['activeWriter','Active writer'], ['routing','Source / port / cable'],
    ['conversion','Conversion'], ['clamp','Limiting'], ['conflict','Override status'], ['activity','Last observed base / driver change'],
    ['dispatch','Audio schedule'], ['sequence','Evaluation sequence'],
    ['explanation','Reason for differences']
  ];
  const item = (tag, text) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  };

  function install(host) {
    const dialog = item('dialog');
    dialog.className = 'runtime-ownership';
    dialog.setAttribute('aria-label','Parameter ownership');
    const trigger = item('button','Ownership');
    trigger.type = 'button';
    trigger.id = 'runtimeOwnership';
    trigger.className = 'runtime-ownership-open';
    trigger.title = 'Inspect base, effective and audio values';
    host.mount.after(trigger);
    const header = item('header');
    const heading = item('strong','Parameter ownership');
    const freeze = item('button','Freeze');
    const copy = item('button','Copy report');
    const close = item('button','Close');
    for (const button of [freeze,copy,close]) button.type = 'button';
    freeze.setAttribute('aria-pressed','false');
    header.append(heading,freeze,copy,close);
    const status = item('p');
    status.className = 'runtime-ownership-status';
    status.setAttribute('role','status');
    const detail = item('p','Inspect a continuous stock parameter or compare two. Audio targets and browser readbacks are distinct from effective values.');
    const columns = item('div');
    columns.className = 'runtime-ownership-columns';
    const choices = [...host.controls.keys()].sort((a,b)=>host.label(a).localeCompare(host.label(b)));
    const views = [createView(false),createView(true)];
    const captures = new Map();
    let frozen = false;
    let sequence = 0;
    let timer;
    let returnFocus;

    function createView(compare) {
      const column = item('section');
      const choice = item('select');
      choice.setAttribute('aria-label',compare ? 'Compare parameter' : 'Parameter');
      if (compare) choice.add(new Option('No comparison',''));
      for (const id of choices) choice.add(new Option(host.label(id)+' · '+id,id));
      choice.value = compare ? '' : 'vol';
      const ledger = item('dl');
      const fields = Object.fromEntries(rowLabels.map(([key,label])=>{
        const field = item('dd','—');
        field.dataset.ownershipField = key;
        ledger.append(item('dt',label),field);
        return [key,field];
      }));
      const history = item('details');
      const scrollbar = item('div');
      scrollbar.className = 'ownership-history';
      const trace = item('table');
      const headings = trace.createTHead().insertRow();
      for (const key of ['Observed ms','Base','Effective','Scheduled','Readback']) headings.append(item('th',key));
      const rows = trace.createTBody();
      scrollbar.append(trace);
      history.append(item('summary','Short sampled history'),scrollbar);
      column.append(choice,ledger,history);
      columns.append(column);
      let lastData = null;
      let previous;
      const observations = [];
      function reset() {
        lastData = null;
        previous = null;
        observations.length = 0;
        rows.replaceChildren();
      }
      function refresh() {
        if (!choice.value) { ledger.hidden = history.hidden = true; return; }
        ledger.hidden = history.hidden = false;
        const observation = sample(choice.value,previous);
        previous = observation;
        lastData = observation;
        const {
          base,effective,requested,scheduled,instantaneous,consumer,meta,driver,
          processing,schedule,writerChangedAt,baseChangedAt,at,context
        } = observation;
        const unit = meta.unit || '(unverified)';
        const shown = {
          base: display(base,unit), effective:display(effective,unit),
          requested:display(requested,'gain'),scheduled:display(scheduled,'gain'),
          instantaneous:display(instantaneous,'gain'),
          consumer:consumer?.name || 'No instrumented consumer for this control',
          metadata:[meta.quantity||'Unverified quantity',meta.representation||'unverified representation',unit,
            ...(meta.displayUnit && meta.displayUnit!==meta.unit?['display '+meta.displayUnit]:[])].join(' · '),
          activeWriter: processing.active ? 'WIRE19 scalar route' : 'Stored control / preset fallback',
          conflict:processing.active?'Route owns the effective value. The base returns when the route is inactive.':
            driver?'Route attached. Fallback remains effective.':'No competing WIRE19 writer',
          routing:driver?[driver.source,'output','→',driver.target,driver.port,'·',driver.id,
            processing.receiving?'active':driver.muted?'muted':'waiting for signal'].join(' '):'No incoming cable',
          conversion:driver?.scale!==undefined?
            display(driver.sourceValue,driver.sourceUnit)+' × '+format(driver.scale)+' → '+display(processing.raw,unit):
            driver?'No conversion applied':'—',
          clamp:processing.limited?'Clamped at destination':'Within current destination limits',
          activity:'Base '+format(baseChangedAt)+' ms · driver '+format(writerChangedAt)+' ms (page elapsed)',
          dispatch:(schedule?.at===undefined?'':format(schedule.at)+' s audio clock · '+format(schedule.smoothing*1000)+' ms time constant · last submitted '+format(schedule.writtenAt)+' ms · ')+context,
          sequence:String(observation.sequence)+' · sampled at '+format(at)+' ms',
          explanation:consumer?.describe || 'Only base, effective and route provenance are observed here.'
        };
        for (const [key,text] of Object.entries(shown)) {
          const el=fields[key];
          if (el.textContent!==text) el.textContent=text;
        }
        fields.effective.classList.toggle('ownership-different',base!==effective);
        fields.clamp.classList.toggle('ownership-different',processing.limited);
        fields.requested.classList.toggle('ownership-different',finite(requested)&&finite(scheduled)&&Math.abs(requested-scheduled)>1e-8);
        fields.instantaneous.classList.toggle('ownership-different',finite(scheduled)&&finite(instantaneous)&&Math.abs(scheduled-instantaneous)>1e-4);
        observations.push([at,base,effective,scheduled,instantaneous]);
        if (observations.length>historyLimit) observations.shift();
        if (history.open) updateHistory();
      }
      function updateHistory() {
        const newRows = [...observations].reverse().map(sample=>{
          const row = item('tr');
          for (const value of sample) row.append(item('td',format(value)));
          return row;
        });
        rows.replaceChildren(...newRows);
      }
      history.ontoggle=()=>{ if (history.open) updateHistory(); };
      choice.onchange=()=>{
        reset();
        syncWatches();
        refresh();
      };
      return {choice, reset, refresh, export:()=>lastData&&{...lastData,observations:observations.slice()}};
    }

    const display = (value,unit) => finite(value) ? format(value)+' '+unit : '—';
    function sample(id,previous) {
      const at = performance.now();
      const base = host.manual(id);
      const effective = host.read(id);
      const reading = host.reading(id) || {};
      const connection = host.driver(id);
      const driver = connection && {
        id:connection.id,source:connection.source,target:connection.target,port:connection.port,muted:connection.muted,
        scale:connection.scale,sourceUnit:host.quantity(connection.source).unit,sourceValue:host.candidate(connection.source)
      };
      const consumer = host.consumers[id];
      const track = consumer?.schedule || captures.get(id);
      const schedule = track && {...track};
      const writerChanged = !previous || previous.driver?.id!==driver?.id ||
        previous.processing.receiving!==Boolean(reading.receiving) || previous.effective!==effective;
      return {
        id,at,sequence,base,effective,meta:host.quantity(id),driver,
        processing:{active:Boolean(reading.active),receiving:Boolean(reading.receiving),raw:reading.raw,limited:Boolean(reading.receiving&&effective!==reading.raw)},
        baseChangedAt:!previous||previous.base!==base?at:previous.baseChangedAt,
        writerChangedAt:writerChanged?at:previous.writerChangedAt,
        consumer:consumer&&{name:consumer.name,describe:consumer.describe},
        schedule,context:host.context(),requested:id==='vol'?effective*.65:schedule?.target,
        scheduled:schedule?.target,instantaneous:consumer?.sample()
      };
    }
    function syncWatches() {
      const ids = views.map(view=>view.choice.value).filter(id=>id&&id!=='vol'&&Object.hasOwn(host.consumers,id));
      for (const id of captures.keys()) if (!ids.includes(id)) captures.delete(id);
      for (const id of ids) if (!captures.has(id)) captures.set(id,{});
    }
    function refresh() {
      if (!dialog.open || frozen || document.hidden) return;
      for (const view of views) view.refresh();
    }
    function setFrozen(value) {
      frozen=value;
      freeze.textContent=frozen?'Resume':'Freeze';
      freeze.setAttribute('aria-pressed',String(frozen));
    }
    function open(id) {
      if (host.controls.has(id)) views[0].choice.value=id;
      if (!dialog.open) {
        returnFocus=document.activeElement;
        dialog.showModal();
        setFrozen(false);
        sequence=0;
        for (const view of views) view.reset();
        timer=setInterval(refresh,intervalMs);
      }
      syncWatches();
      refresh();
    }

    trigger.onclick=()=>open();
    freeze.onclick=()=>{setFrozen(!frozen);refresh();};
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>{
      clearInterval(timer);
      captures.clear();
      if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    };
    copy.onclick=async()=>{
      const report=JSON.stringify(views.map(view=>view.export()).filter(Boolean),null,2);
      try {
        await navigator.clipboard.writeText(report);
        status.textContent='Report copied';
      } catch {
        const text=item('textarea');
        text.value=report;
        text.setAttribute('aria-label','Diagnostic JSON');
        status.replaceChildren(text);
        text.select();
      }
    };
    dialog.append(header,detail,columns,status);
    document.body.append(dialog);

    return {
      has:id=>host.controls.has(id),
      open,
      evaluated(){if(dialog.open)sequence++;},
      scheduled(id,target,at,smoothing){
        const entry=captures.get(id);
        if (!entry || !dialog.open) return;
        entry.target=target;
        entry.at=at;
        entry.smoothing=smoothing;
        entry.writtenAt=performance.now();
      }
    };
  }

  window.ApexRuntimeInspector = Object.freeze({install});
})();
