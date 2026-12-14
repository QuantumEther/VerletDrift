(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const workspaces = [
    ['cockpit','Cockpit'],['library','Sound Library'],['gallery','Gallery'],
    ['mixer','Mixer'],['studio','Patch Studio'],['analysis','Analysis']
  ];
  const aliases = {
    vol:'master volume output level gain', powerBtn:'engine start stop power ignition',
    ebLevel:'Bayan gain primary manual left level rebalance',rbLevel:'right hand reed volume manual',
    rbImprint:'right hand coupling imprint', rbResonance:'right hand reed independent resonance sympathetic',
    eb7Primary:'tonic Maqam volume primary drone',eb7Degrees:'Maqam tuning degree cents scale table',
    rpmRaw:'RPM engine speed revs',clutch:'clutch engagement pedal', throttle:'accelerator gas pedal',
    acousticEditor:'listener geometry ears cockpit spatial position', soundLibrary:'sample bank recording resources'
  };
  const commands = [
    {id:'powerBtn',name:'Engine power',exec:true},{id:'undoBtn',name:'Undo edit',exec:true},
    {id:'redoBtn',name:'Redo edit',exec:true},{id:'wire19Open',name:'Open Patch Studio',workspace:'studio'},
    {id:'libraryOpen',name:'Open Sound Library',workspace:'library'},
    {id:'specClear',name:'Clear analysis history',exec:true},{id:'presetSave',name:'Save preset',exec:true},
    {id:'clutchPedal',name:'Clutch pedal'},{id:'brakePedal',name:'Brake pedal'},{id:'pedal',name:'Throttle pedal'}
  ];
  const normalize = value=>String(value??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
  const copy = value=>structuredClone(value);
  const labelOf = (el,fallback) =>
    (el.getAttribute('aria-label')||el.labels?.[0]?.textContent||el.closest('label')?.textContent||el.title||fallback)
      .trim().replace(/\s+/g,' ').slice(0,125);
  const display = value => typeof value==='number' ? Number.isFinite(value)?String(+value.toPrecision(6)):'Unavailable'
    : value===undefined||value===null||value===''?'Unavailable':String(value);
  const takeValue = el => el.type==='checkbox'?el.checked:['range','number'].includes(el.type)?el.valueAsNumber:el.value;
  const el = (tag,text,css)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(css)node.className=css;return node;};
  const button = (text,run)=>{const node=el('button',text);node.type='button';node.onclick=run;return node;};
  const visible = node => Boolean(node?.getClientRects().length&&getComputedStyle(node).visibility!=='hidden'&&!node.closest('[hidden]'));
  const traceEvent = (action,extra={})=>document.dispatchEvent(new CustomEvent('apex:finder',{detail:{action,...extra}}));
  const announce = (reference, text) => { reference.textContent=text; };
  const finderShortcut = event => (event.ctrlKey||event.metaKey)&&!(event.altKey||event.shiftKey)&&event.code==='KeyK';
  const textEntry = node=>node instanceof Element&&!!node.closest('input,textarea,select,[contenteditable=true]');
  const result = (ok,reason='')=>({ok,reason});

  function install(host) {
    const finder=el('dialog',undefined,'apex4-dialog apex4-finder');
    const work=el('dialog',undefined,'apex4-dialog apex4-workspace');
    finder.id='apexFinder';finder.setAttribute('aria-labelledby','apexFinderTitle');
    work.id='apexWorkspace';work.setAttribute('aria-labelledby','apexWorkspaceTitle');
    const openSearch=button('Find controls',()=>showFinder(''));
    openSearch.id='apex4Find';openSearch.title='Search APEX · Ctrl+K / Command+K';
    const openWork=button('Workspaces',showWorkspace);
    openWork.id='apex4Workspaces';openWork.title='Read-only view of this running session';
    host.mount.after(openSearch,openWork);

    function parameterLocation(input) {
      if(input.closest('#soundLibrary'))return 'library';
      if(input.closest('#spectralPanel'))return 'analysis';
      if(input.closest('#ebPanel,#spatialPanel,#acousticEditor,#v12Right'))return 'mixer';
      if(input.closest('#wire19Panel'))return 'studio';
      return 'cockpit';
    }
    function groupParameter(item) {
      return {...item,type:'parameter',location:'studio',owner:'Studio group · '+item.groupId,
        name:item.name??item.id,aliases:item.description??'',effective:item.effective,exposable:true,
        persistence:'Studio patch · promoted parameter'};
    }
    function fromInput(input,analysisIds) {
      const id=input.id, owner=host.controls.get(id);
      if(!id||input.type==='file'||input.type==='hidden'||input.closest('#apexFinder,#apexWorkspace'))return null;
      const d=owner?host.quantity(id):null;
      const driver=host.route(id), reading=owner&&host.reading(id);
      const observation=host.consumers[id];
      const base=takeValue(input);
      const label=owner?.name||labelOf(input,id);
      const where=parameterLocation(input);
      const limits=owner?.limits;
      const range=limits?[limits.low,limits.high]:
        input.min!==undefined&&input.min!==''&&input.max!==''?[+input.min,+input.max]:null;
      return {id,type:'parameter',name:label,location:where,category:
        workspaces.find(row=>row[0]===where)?.[1],owner:owner?'Session · host parameter':'Session · native setting',
        aliases:aliases[id]??'',quantity:d?.quantity??null,unit:d?.unit??null,
        displayUnit:d?.displayUnit??null,default:input.type==='checkbox'?input.defaultChecked:
          ['number','range'].includes(input.type)?input.defaultValue===''?null:Number(input.defaultValue):
            input instanceof HTMLSelectElement?Array.from(input.options).find(o=>o.defaultSelected)?.value??input.options[0]?.value:input.defaultValue,
        range,step:limits?.step??(Number.isFinite(+input.step)?+input.step:null),base,
        effective:owner?host.effective(id):null,
        applied:observation?.sample()??null,scheduled:observation?.schedule?.target??null,
        consumer:observation?.name??null,writer:reading?.receiving?driver?.source??'Graph route':'Base / preset',
        binding:driver?.binding?copy(driver.binding):null,
        connected:!!driver,sourceNode:driver?.source??null,
        status:input.disabled?'disabled':Number.isFinite(reading?.raw)&&reading.raw!==host.effective(id)?'clamped':
          reading?.receiving?'driven':driver?'inactive':'ready',
        availability:input.disabled?'Disabled by current host state':'Mounted',
        persistence:analysisIds.has(id)?'Analysis preset':'Host preset',exposable:Boolean(owner?.target)
      };
    }
    function parameters() {
      const analysis=host.analysisSettings().filter(Boolean);
      const analysisIds=new Set(analysis.map(input=>input.id));
      const entries=new Map();
      function set(input) {
        const data=fromInput(input,analysisIds);
        if(data)entries.set(data.id,data);
      }
      for(const input of host.settings())set(input);
      for(const input of analysis)set(input);
      for(const control of host.controls.values())set(control.input);
      for(const parameter of host.studio.groupControls?.()??[])entries.set(parameter.id,groupParameter(parameter));
      return [...entries.values()];
    }
    function inspectParameter(id) {
      const direct=byId(id);
      if(direct && (host.controls.has(id)||host.settings().includes(direct)||host.analysisSettings().includes(direct))) {
        return fromInput(direct,new Set(host.analysisSettings().filter(Boolean).map(input=>input.id)));
      }
      const group=(host.studio.groupControls?.()??[]).find(item=>item.id===id);
      return group?groupParameter(group):null;
    }
    function graphs() {
      const wires=[];
      const nodes=host.studio.nodes();
      const routes=host.routes();
      const studioData=host.studio.data();
      for(const [id,n] of host.nodes()){
        const output=host.quantity(id);
        wires.push({id,name:host.label(id),type:'node',location:'studio',owner:'WIRE19',unit:output.unit,
          quantity:output.quantity,aliases:n.operation?.op??n.kind,connected:routes.some(edge=>edge.source===id||edge.target===id),
          status:n.muted?'muted':n.foundationError?'invalid':null});
      }
      for(const [id,n] of nodes){
        const description=host.quantities.studioPort(window.ApexStudioModel,n);
        const group=studioData.groups.find(row=>row.members.includes(id));
        wires.push({id,name:host.label(id),type:'node',location:'studio',owner:'Studio',unit:description.unit,
          quantity:description.quantity,aliases:n.params?.operation?.op??n.kind,
          group:group?.name??null,connected:routes.some(edge=>edge.source===id||edge.target===id),status:n.muted?'muted':null});
      }
      for(const group of studioData.groups)wires.push({id:group.id,type:'group',name:group.name,
        location:'studio',owner:'Studio',members:group.members.length,aliases:group.description??''});
      for(const route of routes)wires.push({id:route.id,type:'connection',
        name:host.label(route.source)+' → '+host.label(route.target),location:'studio',
        owner:route.type?'Studio':'WIRE19',source:route.source,target:route.target,port:route.port,
        status:route.muted?'muted':'connected',connected:!route.muted});
      for(const [id,signal] of host.signals) {
        const description=host.quantity(id);
        wires.push({id,type:'signal',name:signal.name??id,location:'studio',owner:'Vehicle / host',
          aliases:aliases[id]??'',unit:description.unit,quantity:description.quantity,
          connected:routes.some(edge=>edge.source===id)});
      }
      return wires;
    }
    function searchIndex() {
      return [...parameters(),...graphs(),...workspaces.map(([id,name])=>({id,name,type:'workspace',location:id})),
        ...commands.filter(row=>byId(row.id)).map(row=>({...row,type:'command',aliases:aliases[row.id],location:row.workspace||parameterLocation(byId(row.id))})),
        ...host.resources().rows.map(row=>({...row,id:'resource:'+row.id,resource:row.id,type:'resource',location:'library',aliases:'samples recording bank'})),
        ...host.studio.data().banks.map(bank=>({id:'bank:'+bank.name,type:'bank',name:bank.name,location:'studio',owner:'Studio patch',status:'saved reference',size:bank.entries.length})),
        ...host.instruments().map(row=>({id:'instrument:'+row.id,type:'instrument',name:row.name,location:'gallery',owner:'Factory Gallery',aliases:row.description??''})),
        ...Object.entries(host.operations.operations).map(([id,row])=>({id:'operation:'+id,type:'operation',name:row.label,
          location:'studio',aliases:id+' '+row.description,owner:'Shared typed operations'})),
        ...Object.entries(window.ApexTemporal?.names??{}).map(([id,name])=>({id:'temporal:'+id,
          type:'operation',name,location:'studio',aliases:id+' event state time',owner:'WIRE19 temporal catalog'})),
        ...Object.entries(window.ApexStudioModel.types).filter(([id])=>window.ApexCollections?.isKind(id)).map(([id,row])=>({
          id:'collection:'+id,type:'operation',name:row.label,location:'studio',aliases:id+' table bounded iteration',owner:'Studio collection catalog'})),
        ...Object.entries(host.quantities.units).map(([id,row])=>({id:'unit:'+id,type:'unit',name:id,unit:id,quantity:row.quantity,
          aliases:row.representation,description:row.dimension,owner:'Shared quantity registry'}))
      ];
    }
    function query(text='',limit=100) {
      const clauses=[];
      const body=text.replace(/\b(type|unit|owner|status|connected|group):(?:"([^"]+)"|([^\s]+))/gi,(_,key,quoted,plain)=>{
        clauses.push([key.toLowerCase(),normalize(quoted??plain)]);return ' ';
      });
      const word=normalize(body);
      const tokens=word.split(' ').filter(Boolean);
      return searchIndex().map(item=>{
        const name=normalize(item.name), id=normalize(item.id);
        const haystack=normalize([item.id,item.name,item.aliases,item.type,item.unit,item.displayUnit,item.quantity,
          item.status,item.owner,item.location,item.category,item.group,item.connected===false?'unconnected':''].join(' '));
        if(!clauses.every(([key,value])=>normalize(item[key]).includes(value)))return null;
        if(!tokens.every(token=>haystack.includes(token)))return null;
        const score=word?(Number(name===word)*40+Number(id===word)*36+Number(name.startsWith(word))*12+
          Number(name.includes(word))*6+Number(id.includes(word))*3):0;
        return {item,score};
      }).filter(Boolean).sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name)).slice(0,limit).map(row=>row.item);
    }
    const selectedTab = () => byId('v12Tabs')?.querySelector('button[aria-selected=true]')?.dataset.tab;
    function current() {
      if(byId('soundLibrary')?.open)return 'library';
      if(byId('acousticEditor')?.open)return 'mixer';
      const panel=byId('wire19Panel');
      if(panel?.open)return ({gallery:'gallery',lab:'analysis',performance:'mixer'})[panel.dataset.view]||'studio';
      return ['sound','spatial'].includes(selectedTab())?'mixer':'cockpit';
    }
    const blockingModal = ()=>Array.from(document.querySelectorAll('dialog[open]')).find(d=>d!==finder&&d!==work&&d.matches(':modal'));
    const focus = node=>{
      if(!visible(node))return result(false,'The production target is currently unavailable.');
      if(!node.matches('a,button,summary,input,select,textarea,[tabindex]'))node.tabIndex=-1;
      node.scrollIntoView({block:'nearest',inline:'nearest'});
      node.focus({preventScroll:true});
      node.classList.add('apex4-located');
      setTimeout(()=>node.classList.remove('apex4-located'),1400);
      return result(true);
    };
    const showHostTab = name=>{
      const tab=byId('v12Tabs')?.querySelector('[data-tab="'+name+'"]');
      if(tab&&tab.getAttribute('aria-selected')!=='true')tab.click();
    };
    const toCockpit = () => { const panel=byId('wire19Panel');if(panel?.open)panel.close();showHostTab('none'); };
    function navigate(where) {
      if(blockingModal())return result(false,'Close the active production dialog first.');
      switch(where) {
        case 'cockpit': toCockpit();return focus(byId('powerBtn'));
        case 'library': host.openLibrary();return focus(byId('soundFolder'));
        case 'gallery': host.openStudio('gallery');return focus(document.querySelector('#wire19Panel .ac-nav [data-view="gallery"]'));
        case 'studio': host.openStudio('patch');return focus(byId('wireCanvasBoard'));
        case 'analysis': host.openStudio('lab');return focus(document.querySelector('#wire19Panel .ac-nav [data-view="lab"]'));
        case 'mixer': toCockpit();showHostTab('sound');return focus(byId('ebPanel'));
        default: return result(false,'Unknown workspace');
      }
    }
    function expose(input) {
      const zone=input.closest('dialog');
      if(zone&&!zone.open){
        if(zone.id==='soundLibrary')host.openLibrary();
        else if(zone.id==='wire19Panel')host.openStudio('patch');
        else return result(false,'Open the native dialog to reveal this control.');
      }
      if(!zone&&byId('wire19Panel')?.open)toCockpit();
      if(input.closest('#ebPanel'))showHostTab('sound');
      if(input.closest('#spatialPanel'))showHostTab('spatial');
      const vehicle=document.querySelector('#v12WorkContent > aside:not(#ebPanel):not(#spatialPanel)');
      if(vehicle?.contains(input))showHostTab('vehicle');
      const ancestors=[];
      for(let node=input.parentElement;node;node=node.parentElement)if(node instanceof HTMLDetailsElement&&!node.hidden)ancestors.unshift(node);
      ancestors.forEach(node=>{node.open=true;});
      if(input.matches('.wire-original-range')){
        const wrapper=host.inputs.get(input)?.wrapper;
        const knob=wrapper?.querySelector('[role="slider"],button,input[tabindex]');
        if(visible(knob))return focus(knob);
        if(visible(wrapper))return focus(wrapper);
      }
      if(visible(input))return focus(input);
      if(host.controls.has(input.id)){
        host.inspectControl(input.id);
        return focus(document.querySelector('#wire19List .wire-dial,#wire19List input,#wire19List button'));
      }
      return result(false,'A host gate hides this control. Its setting is unchanged.');
    }
    function locate(item) {
      if(!item||blockingModal())return result(false,'Close the active production dialog first.');
      if(item.type==='workspace')return navigate(item.id);
      if(item.type==='node'||item.type==='group'||item.type==='signal'){
        host.openStudio('patch',item.id);return focus(byId('wireCanvasBoard'));
      }
      if(item.type==='connection'){
        const edge=host.routes().find(row=>row.id===item.id);
        if(!edge)return result(false,'That edge changed.');
        host.inspectCable(edge);return focus(byId('wireCanvasBoard'));
      }
      if(item.type==='operation'){
        host.openStudio('patch');
        byId('wireToolbarAdd')?.click();
        const search=byId('wireQuickSearch');
        if(search){search.value=item.name;search.dispatchEvent(new Event('input',{bubbles:true}));}
        return focus(search);
      }
      if(item.type==='resource'){
        host.openLibrary();
        return focus(document.querySelector('#libList [data-role="'+item.resource+'"]')||byId('v17_'+item.resource)||byId('soundAssets'));
      }
      if(item.type==='instrument'){
        const opened=navigate('gallery');
        if(!opened.ok)return opened;
        const card=Array.from(document.querySelectorAll('#wire19Panel .v-instrument')).find(x=>x.querySelector('h3')?.textContent===item.name);
        return focus(card||document.querySelector('#wire19Panel .v-gallery'));
      }
      if(item.type==='bank'){
        host.openStudio('patch');return focus(document.querySelector('#wire19Panel .studio-library summary')||byId('wireCanvasBoard'));
      }
      if(item.type==='command'&&item.workspace)return navigate(item.workspace);
      if(item.nodeId){host.openStudio('patch',item.nodeId);return focus(byId('wireCanvasBoard'));}
      const native=byId(item.id);
      return native?expose(native):result(false,'This registry entry is available through Inspect.');
    }
    function execute(id) {
      const command=commands.find(row=>row.id===id&&row.exec);
      if(!command)return result(false,'Command is available only from its owning editor.');
      const found=locate({...command,type:'command'});
      if(!found.ok)return found;
      const control=byId(id);
      if(!(control instanceof HTMLButtonElement)||!visible(control)||control.disabled)
        return result(false,'Command is unavailable right now.');
      control.click();
      return result(true);
    }
    function graphTrace(id) {
      const rows=host.routes();
      const nodeIds=new Set([id]),upstream=new Set(),downstream=new Set();
      function walk(first, next, marks) {
        const pending=[id],seen=new Set(pending);
        while(pending.length){
          const current=pending.pop();
          for(const route of rows)if(route[first]===current){
            marks.add(route.id);nodeIds.add(route[next]);
            if(!seen.has(route[next])){seen.add(route[next]);pending.push(route[next]);}
          }
        }
      }
      walk('target','source',upstream);walk('source','target',downstream);
      return {id,nodes:[...nodeIds],upstream:[...upstream],downstream:[...downstream],
        edges:copy(rows.filter(r=>upstream.has(r.id)||downstream.has(r.id)))};
    }

    const finderTitle=el('h2','APEX Finder');finderTitle.id='apexFinderTitle';
    const finderHeader=el('header');finderHeader.append(finderTitle,button('Close',()=>finder.close()));
    const search=el('input');search.type='search';search.id='apexFinderQuery';search.placeholder='Search RPM, right hand, Maqam, type:node…';
    search.setAttribute('aria-label','Search APEX');
    const hints=el('p','Enter locates the selected result. Selecting a result previews its metadata. Execute is separate.','apex4-muted');
    const finderStatus=el('div',undefined,'apex4-status');finderStatus.setAttribute('role','status');
    const layout=el('div',undefined,'apex4-results');
    const results=el('div',undefined,'apex4-result-list');results.setAttribute('aria-label','Search results');
    const details=el('section',undefined,'apex4-detail');
    layout.append(results,details);finder.append(finderHeader,search,hints,finderStatus,layout);
    const toast=el('div',undefined,'apex4-toast');toast.setAttribute('role','status');toast.hidden=true;
    let toastTimer;
    function notify(text){
      toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);
      toastTimer=setTimeout(()=>{toast.hidden=true;},4000);
    }
    let selected, finderFocus, finderStarted=0, previousQuery='', resultRows=[];
    let restoreFinderFocus=true;
    const showDetail = item=>{
      selected=item;
      for(const row of results.children)row.setAttribute('aria-pressed',String(resultRows[+row.dataset.index]===item));
      details.replaceChildren();
      if(!item)return;
      const heading=el('h3',item.name);
      const native=item.type==='parameter'?inspectParameter(item.id)??item:item;
      details.append(heading,el('small',item.type+' · '+item.id));
      const data=el('dl');
      const pick = item.type==='parameter'?
        ['location','owner','quantity','unit','base','effective','applied','scheduled','consumer','writer','status','availability','range','step','default','persistence']:
        ['location','owner','status','unit','quantity','source','target','port','description','assignment','evidence','available'];
      for(const key of pick)if(native[key]!==undefined) {
        data.append(el('dt',key),el('dd',display(native[key])));
      }
      details.append(data);
      const actions=el('div',undefined,'apex4-actions');
      if(item.type!=='unit'){
        const locateButton=button('Locate',()=>finderAction('locate'));
        locateButton.dataset.finderAction='locate';
        actions.append(locateButton);
      }
      if(item.type==='parameter'&&host.controls.has(item.id))actions.append(button('Inspect ownership',()=>finderAction('inspect')));
      else if(item.type==='node'||item.type==='group'||item.type==='signal')actions.append(button('Inspect dependencies',()=>{
        const graph=graphTrace(item.id);
        const summary=el('p',graph.upstream.length+' upstream and '+graph.downstream.length+' downstream connections.');
        const list=el('ul');
        for(const route of graph.edges.slice(0,24))list.append(el('li',host.label(route.source)+' → '+host.label(route.target)));
        details.querySelector('.apex4-trace')?.remove();
        const trace=el('div',undefined,'apex4-trace');trace.append(summary,list);details.append(trace);
      }));
      if(item.type==='command'&&item.exec)actions.append(button('Execute · '+item.name,()=>finderAction('execute')));
      details.append(actions);
    };
    function refreshSearch() {
      previousQuery=search.value;
      const old=selected;
      resultRows=query(search.value,120);
      results.replaceChildren(...resultRows.map((row,index)=>{
        const node=button(row.name,()=>showDetail(row));
        node.dataset.index=index;
        node.append(el('small',row.type+(row.status?' · '+row.status:'')));
        return node;
      }));
      announce(finderStatus,resultRows.length===120?'120 matches shown. Narrow the search to see fewer results.':resultRows.length+' results');
      showDetail(resultRows.find(row=>row.id===old?.id&&row.type===old.type)??resultRows[0]);
    }
    function finderAction(action){
      if(!selected)return;
      const item=selected;
      const elapsedMs=performance.now()-finderStarted;
      restoreFinderFocus=false;
      finder.close();
      let outcome;
      if(action==='inspect'){
        host.inspectOwner(item.id);outcome=result(true);
      }
      else outcome=action==='execute'?execute(item.id):locate(item);
      if(!outcome.ok){
        restoreFinderFocus=true;
        showFinder(previousQuery);
        announce(finderStatus,outcome.reason);
        return;
      }
      traceEvent(action,{id:item.id,elapsedMs});
      if(action==='locate'&&item.type!=='workspace')notify('Located '+item.name+' in '+(workspaces.find(row=>row[0]===current())?.[1]??'APEX'));
    }
    function showFinder(value=previousQuery) {
      if(finder.open){search.focus();return true;}
      if(blockingModal()||work.open)return false;
      finderFocus=document.activeElement;
      finderStarted=performance.now();
      restoreFinderFocus=true;
      host.release();
      search.value=value;
      finder.showModal();refreshSearch();search.focus();search.select();
      traceEvent('open');
      return true;
    }
    finder.addEventListener('close',()=>{
      if(finder.open)return;
      traceEvent('close');
      if(restoreFinderFocus&&visible(finderFocus))finderFocus.focus({preventScroll:true});
    });
    search.oninput=refreshSearch;
    search.onkeydown=event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        finderAction('locate');
      } else if(event.key==='ArrowDown'){
        event.preventDefault();results.querySelector('button')?.focus();
      }
    };

    const workTitle=el('h2','Production workspaces');workTitle.id='apexWorkspaceTitle';
    const workHeader=el('header');workHeader.append(workTitle,button('Return to Classic',()=>work.close()));
    const workspaceNav=el('nav',undefined,'apex4-actions');workspaceNav.setAttribute('aria-label','Production workspaces');
    const nativeStatus=el('div',undefined,'apex4-status');nativeStatus.setAttribute('role','status');
    const projection=el('div',undefined,'apex4-values');
    const rows=new Map();
    for(const [key,name] of [
      ['instrument','Active instrument'],['rpm','RPM'],['gear','Gear'],['pedal','Pedal demand'],
      ['throttle','Simulated throttle'],['master','Master effective / observed'],
      ['bayan','Primary Bayan effective'],['listener','Listener position'],
      ['voices','Studio active voices'],['readiness','Base recording readiness'],['spectrum','Spectral capture'],
      ['audio','Audio context']
    ]) {
      const row=el('div'),value=el('output');
      row.append(el('span',name),value);projection.append(row);rows.set(key,value);
    }
    let workFocus,workTimer,freeze=null;
    const monitor=el('canvas');monitor.width=560;monitor.height=70;monitor.setAttribute('aria-label','Production spectral bands, when available');
    const frozen=button('Freeze observations',()=>{
      freeze=freeze?null:projectionSnapshot();
      frozen.textContent=freeze?'Resume observations':'Freeze observations';
      frozen.setAttribute('aria-pressed',String(Boolean(freeze)));
      paintProjection();
    });
    const workActions=el('div',undefined,'apex4-actions');
    workActions.append(frozen);
    const draft=el('details',undefined,'apex4-draft');
    const draftChooser=el('select');draftChooser.setAttribute('aria-label','Live field for draft');
    const draftValue=el('input');draftValue.type='number';draftValue.step='any';draftValue.setAttribute('aria-label','Draft value');
    const draftStatus=el('div',undefined,'apex4-status');draftStatus.setAttribute('role','status');
    let transaction, fields=[], fieldSelection='';
    function cancelDraft(){
      transaction?.discard();
      transaction=null;
    }
    function mountDraft(){
      cancelDraft();
      fields=host.studio.draftFields?.()??[];
      draftChooser.replaceChildren(new Option('Choose an unmodulated live field',''),...fields.map(row=>new Option(row.name,row.id+'\n'+row.key)));
      if(fields.some(row=>row.id+'\n'+row.key===fieldSelection))draftChooser.value=fieldSelection;
      selectDraft();
    }
    function selectDraft(){
      cancelDraft();
      fieldSelection=draftChooser.value;
      const field=fields.find(row=>row.id+'\n'+row.key===fieldSelection);
      draftValue.disabled=!field;
      draftValue.value=field?.base??'';
      if(field){
        draftValue.min=field.min;draftValue.max=field.max;
      }
      announce(draftStatus,field?'Draft changes stay outside the live graph until Apply.':'Choose a field to edit.');
    }
    draftChooser.onchange=selectDraft;
    function draftAction(kind){
      const field=fields.find(row=>row.id+'\n'+row.key===draftChooser.value);
      if(!field)return;
      if(kind==='discard'){
        cancelDraft();selectDraft();
        announce(draftStatus,'Draft discarded. The active value is restored.');
        return;
      }
      try{
        transaction??=host.studio.draftLiveField(field.id,field.key);
        transaction[kind](draftValue.valueAsNumber);
        if(kind==='apply'){
          mountDraft();
          announce(draftStatus,'Applied to the active Studio patch with native undo.');
        } else announce(draftStatus,'Transient preview. Apply saves the value or Discard restores it.');
      }catch(error){announce(draftStatus,error.message);}
    }
    const draftButtons=el('div',undefined,'apex4-actions');
    draftButtons.append(draftChooser,draftValue,button('Audition',()=>draftAction('audition')),
      button('Apply',()=>draftAction('apply')),button('Discard',()=>draftAction('discard')));
    draft.append(el('summary','Draft one live instrument field'),el('p','Start Studio audio with a sounding patch before auditioning. Apply changes one existing field.'),
      draftButtons,draftStatus);
    work.append(workHeader,el('p','One running session. These observations are drawn from the current production runtime.'),
      workspaceNav,nativeStatus,projection,workActions,monitor,draft);
    let restoreWorkFocus=true;
    for(const [id,name] of workspaces){
      const tab=button(name,()=>{
        restoreWorkFocus=false;
        cancelDraft();work.close();
        const opened=navigate(id);
        if(!opened.ok)notify(opened.reason);
      });
      tab.dataset.workspace=id;
      workspaceNav.append(tab);
    }
    function projectionSnapshot() {
      const raw=host.snapshot(),audio=host.studio.motionAudio?.();
      return {state:raw,monitoring:host.spectrum(),readiness:host.resources(),
        instrument:host.studio.data().name,voices:audio?.active?.size??null,workspace:current()};
    }
    function percent(n){return Number.isFinite(n)?(n*100).toFixed(1)+'%':'Unavailable';}
    function paintProjection() {
      if(!work.open||document.hidden)return;
      const data=freeze??projectionSnapshot();
      const s=data.state,v=data.monitoring,r=data.readiness;
      nativeStatus.textContent='Native view · '+(workspaces.find(([id])=>id===current())?.[1]??'Unavailable')+(freeze?' · Observations frozen':' · Live');
      for(const button of workspaceNav.children)button.setAttribute('aria-current',String(button.dataset.workspace===current()));
      const values={instrument:data.instrument,rpm:display(s.rpm)+' rpm',gear:s.gear===0?'Neutral':display(s.gear),
        pedal:percent(s.rawThrottle),throttle:percent(s.throttle),master:percent(s.master.effective)+' / '+display(s.master.observed),
        bayan:percent(s.bayan.effective),listener:[s.listener.x,s.listener.y,s.listener.z].map(display).join(' · ')+' m'+(s.listener.active?'':' (geometry bypassed)'),
        voices:display(data.voices),readiness:r.engineCondition,
        spectrum:v.frames?display(v.peakDb)+' dB · '+v.source+' · '+v.frames+' frames':'No captured spectral frames',audio:s.audioContext};
      for(const [key,value] of Object.entries(values))if(rows.get(key).textContent!==value)rows.get(key).textContent=value;
      const ctx=monitor.getContext('2d');ctx.clearRect(0,0,monitor.width,monitor.height);
      if(!v.spectrum)return;
      ctx.fillStyle='#90d8d8';
      v.spectrum.forEach((db,i)=>{
        const height=Math.max(0,Math.min(monitor.height,(db+140)*monitor.height/140));
        ctx.fillRect(i*(monitor.width/v.spectrum.length),monitor.height-height,monitor.width/v.spectrum.length-2,height);
      });
    }
    function showWorkspace(){
      if(work.open)return true;
      if(blockingModal()||finder.open)return false;
      workFocus=document.activeElement;restoreWorkFocus=true;
      host.release();freeze=null;
      frozen.textContent='Freeze observations';frozen.setAttribute('aria-pressed','false');
      work.showModal();mountDraft();paintProjection();
      workTimer=setInterval(paintProjection,200);
      return true;
    }
    work.addEventListener('close',()=>{
      if(work.open)return;
      clearInterval(workTimer);cancelDraft();freeze=null;
      if(restoreWorkFocus&&visible(workFocus))workFocus.focus({preventScroll:true});
    });
    document.body.append(finder,work,toast);
    window.addEventListener('keydown',event=>{
      if(finderShortcut(event)||(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!textEntry(event.target)&&!work.open)){
        if(showFinder()){
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }
    },true);
    for(const dialog of [finder,work]){
      dialog.addEventListener('keydown',event=>{
        event.stopPropagation();
        if(event.key==='Escape'){
          event.preventDefault();
          if(dialog===work)cancelDraft();
          dialog.close();
          const origin=dialog===finder?finderFocus:workFocus;
          if(visible(origin))origin.focus({preventScroll:true});
        }
      });
    }
    if(new URLSearchParams(location.search).get('phase4')==='workspace'){
      byId('exploreApex')?.addEventListener('click',showWorkspace,{once:true});
    }

    return Object.freeze({
      version:1,
      navigation:Object.freeze({current,open:navigate}),
      parameters:Object.freeze({list:parameters,inspect:inspectParameter}),
      graph:Object.freeze({list:graphs,locateNode:id=>{
        const found=graphs().find(row=>row.id===id&&['node','group','signal'].includes(row.type));
        return found?locate(found):result(false,'Unknown graph component');
      },trace:graphTrace}),
      library:Object.freeze({getReadiness:host.resources}),
      session:Object.freeze({getActiveInstrument:()=>host.studio.data().name,snapshot:host.snapshot}),
      monitoring:Object.freeze({getState:host.spectrum}),
      search:Object.freeze({query,open:showFinder}),
      commands:Object.freeze({execute})
    });
  }
  window.ApexApplicationHost={install};
})();
