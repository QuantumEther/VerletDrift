(() => {
  'use strict';
  const {port,classify,labels}=window.ApexQuantities;
  const scalarSources={
    rpmRaw:['rpm'],rpm:['ratio','Normalized engine speed'],
    speedPhysical:['m/s'],speed:['ratio','Normalized vehicle speed'],
    throttle:['ratio','Throttle opening'],engineLoad:['ratio','Engine load'],
    clutch:['ratio','Clutch engagement'],upshift:['ratio','Forward upshift state']
  };
  const studioSources={rpm:['rpm'],speed:['km/h'],load:scalarSources.engineLoad,
    throttle:scalarSources.throttle,torque:['N·m'],lfo:['ratio','LFO position']};
  const stockParameters={
    hp:['Hz','Filter cutoff'],lp:['Hz','Filter cutoff'],boomHz:['Hz','Filter center frequency'],
    vol:['ratio','Amplitude gain'],envPan:['ratio','Stereo position'],
    envDistance:['m','Distance'],labourAttack:['ms'],labourRelease:['ms']
  };
  const studioParameters={
    attack:['s'],decay:['s'],damping:['s'],time:['s'],pitch:['semitones'],bend:['semitones'],
    cutoff:['Hz','Filter cutoff'],gain:['ratio','Amplitude gain'],amplitude:['ratio','Amplitude gain'],
    pan:['ratio','Stereo position'],threshold:['dB','Compression threshold'],q:['Q'],
    mix:['ratio','Wet balance'],intensity:['ratio','Excitation intensity'],drive:['factor','Saturation drive'],
    tilt:['ratio','Spectral tilt'],strikeLevel:['ratio','Manual strike intensity'],
    response:['scalar','Drive curve exponent'],mechanical:['ratio','Mechanical coupling'],
    direct:['ratio','Direct note playback'],sympathy:['ratio','Sympathetic coupling'],
    bandwidth:['cents','Pitch interval']
  };
  const rateUnits={'rate:rpm':'rpm/s','rate:krpm':'krpm/s','rate:Hz':'Hz/s','rate:m/s':'m/s²'};
  const nonScalar={
    audio:{quantity:'PCM audio',rate:'Audio sample clock',temporal:'Continuous stream'},
    event:{quantity:'Acoustic trigger event',rate:'Event dispatch',temporal:'Discrete messages'},
    spectrum:{quantity:'Octave-band energy profile',rate:'Profile refresh',temporal:'Sampled band energies'}
  };
  const formats={ratio:'fraction',scalar:'unitless number',factor:'multiplier',semitones:'st',degrees:'°',
    percent:'%',inertia:'kg·m²'};
  const describeUnit=unit=>unit?formats[unit]??unit:'unit unverified';
  const number=value=>typeof value==='number'&&Number.isFinite(value)?
    value.toLocaleString('en',{maximumSignificantDigits:8}):value??'Unavailable';
  const valueLabel=(value,spec)=>typeof value==='number'?
    number(value)+(spec.unit?' '+describeUnit(spec.unit):''):number(value);
  const remaps=new Set(['map','curve','units']);

  function install({panel,inspector,list,model,studio,stock,signals,stockPorts,stockUnit,stockRead,stockLabel,checkStock}){
    let view=null,timer=null;
    panel.querySelector('.v-brand').textContent='APEX COMPOSITION LAB · STAGE 07';
    const node=id=>studio.nodes().get(id)??stock.nodes.get(id);
    const item=(tag,text)=>{
      const element=document.createElement(tag);
      if(text!==undefined)element.textContent=text;
      return element;
    };
    function stockEndpoint(id,key){
      const n=stock.nodes.get(id),control=stock.controls.get(id);
      const input=key?stockPorts(id).find(p=>p.key===key):null;
      const unit=input?.unit??stockUnit(id);
      const mapping=stockParameters[id]??scalarSources[id];
      // Several stock tags come from legacy label heuristics. Only explicit
      // nodes and audited host bindings provide quantity evidence here.
      const verifiedUnit=mapping?.[0]??(n?rateUnits[unit]??unit:null);
      const explicitRange=n?.kind==='map'?(key?[n.fromLow,n.fromHigh]:[n.toLow,n.toHigh]):null;
      const range=control?[control.limits.low,control.limits.high]:explicitRange;
      return port({unit:verifiedUnit,quantity:mapping?.[1],displayUnit:verifiedUnit==='ratio'?'percent':verifiedUnit,
        range,rate:signals.has(id)?'Host telemetry':'WIRE19 frame',
        temporal:n?.kind==='rate'?'Stateful derivative':n?.kind==='smooth'?'Stateful smoothing':null,
        magnitude:n?.kind==='map'&&key==='in'&&unit==='scalar'});
    }
    function endpoint(id,key){
      const n=studio.nodes().get(id);
      if(!n)return stockEndpoint(id,key);
      const type=model.types[n.kind],input=key?studio.ports(id).find(p=>p.key===key):null;
      const signalClass=input?.unit??type.out??'control';
      if(signalClass!=='control')return port({signalClass,...nonScalar[signalClass]});
      const [unit,quantity]=(key?studioParameters[key]:studioSources[n.kind])??[];
      const field=key&&model.fields[key];
      const range=remaps.has(n.kind)?
        key?[n.params.min,n.params.max]:n.kind==='curve'&&n.params.outside==='extend'?null:[n.params.low,n.params.high]:
        field?[field.min,field.max]:n.kind==='lfo'?[0,1]:null;
      return port({unit,quantity,range,rate:key&&!field?.live&&type.event?'At event dispatch':'Control read',
        temporal:key&&type.event&&!field?.live?'Latched when triggered':key&&field?.live?'Live parameter read':n.kind==='lfo'?'Audio-clock position':null});
    }
    const nextStep=result=>[result.recommendation,
      result.scale!==null?'Scale factor ×'+number(result.scale):null].filter(Boolean).join(' ');
    const title=spec=>spec.quantity?spec.quantity+(spec.unit?' · '+describeUnit(spec.unit):''):
      spec.unit?'Unverified quantity · '+describeUnit(spec.unit):'Quantity and unit unverified';
    function operation(n,isStudio){
      if(!n)return null;
      if(n.kind==='map'||n.kind==='curve'){
        if(isStudio){
          const {min,max,low,high,outside}=n.params;
          return (n.kind==='curve'?'Curve':'Map Range')+' · '+min+'…'+max+' → '+low+'…'+high+
            (outside==='extend'?' · extrapolates':' · clamps input')+' · missing input uses the low endpoint';
        }
        return 'Map Range · '+n.fromLow+'…'+n.fromHigh+' '+describeUnit(n.inputUnit)+' → '+
          n.toLow+'…'+n.toHigh+' '+describeUnit(n.unit)+' · clamps input · waits for signal';
      }
      if(n.kind==='units')return 'Map to units · fraction 0…1 → '+n.low+'…'+n.high+' '+describeUnit(n.unit);
      if(n.kind==='legacy')return 'Legacy offset · manual base plus combined signal';
      if(n.kind==='rate')return 'Rate of Change · '+n.mode+' derivative';
      if(n.kind==='smooth')return 'Smooth · attack '+n.attack+' ms, release '+n.release+' ms';
      if(n.kind==='shape')return 'Signal shaping · '+n.response.shape;
      return null;
    }
    function reading(edge,source,destination){
      const isStudio=Boolean(edge.type),target=node(edge.target),sourceNode=node(edge.source);
      const muted=edge.muted||sourceNode?.muted;
      if(source.signalClass==='control'){
        if(isStudio){
          const current=studio.signalMotion(edge);
          const raw=current?.value;
          let applied=current?.applied,saturated=!muted&&Number.isFinite(raw)&&Number.isFinite(applied)&&raw!==applied;
          if(edge.port==='value'&&target){
            applied=studio.cardValue(edge.target);
            saturated=!muted&&Number.isFinite(raw)&&target.params.outside!=='extend'&&Boolean(destination.range)&&
              (raw<Math.min(...destination.range)||raw>Math.max(...destination.range));
          }
          return {raw,applied,saturated,muted,mapOutput:edge.port==='value'};
        }
        const raw=stock.values.get(edge.source);
        const mapOutput=target?.kind==='map';
        const applied=target?stock.values.get(edge.target):stockRead(edge.target);
        const sink=stock.readings.get(edge.target);
        const saturated=!muted&&(mapOutput?Number.isFinite(raw)&&(raw<target.fromLow||raw>target.fromHigh):
          Boolean(sink?.receiving)&&sink.raw!==applied);
        return {raw,applied,saturated,muted,mapOutput,nodeOutput:Boolean(target)};
      }
      return {muted,raw:source.signalClass==='audio'?'Audio stream':source.signalClass==='event'?'On dispatch':'On profile refresh',
        applied:source.signalClass==='audio'?'Branch gain '+number(edge.level):undefined};
    }
    function describeEdge(edge,section){
      const source=endpoint(edge.source),destination=endpoint(edge.target,edge.port);
      const sourceNode=node(edge.source),target=node(edge.target);
      const remap=remaps.has(sourceNode?.kind)||remaps.has(target?.kind);
      const summary=item('summary','Quantity diagnostics');
      const rows=item('dl');
      const keys=['Source','Destination','Source value','Effective destination','Runtime rule','Existing operations',
        'Classification','Range','Possible next step'];
      const values=Object.fromEntries(keys.map(key=>{
        const value=item('dd');value.dataset.field=key;rows.append(item('dt',key),value);return [key,value];
      }));
      const operations=[
        operation(sourceNode,studio.nodes().has(edge.source)),operation(target,studio.nodes().has(edge.target)),
        edge.type&&edge.type!=='audio'&&edge.level!==1?'Saved branch level '+edge.level+' is ignored for '+edge.type:null,
        edge.type==='control'&&edge.port==='cutoff'&&['lowpass','highpass','filter'].includes(target?.kind)?
          'The audio processor also caps cutoff at 46% of sample rate and smooths the parameter':null,
        edge.type==='control'&&edge.port==='bend'?'The audio engine expresses live pitch in cents for Web Audio detune':null
      ].filter(Boolean).join(' · ');
      const initial=classify(source,destination,{remap,legacy:edge.legacyUnit});
      if(initial.primary!=='exact')summary.textContent+=' · '+labels[initial.primary];
      section.append(summary,rows);
      const formatExtended=spec=>[
        title(spec),spec.rate,spec.temporal,spec.displayUnit&&spec.displayUnit!==spec.unit?
          'displayed as '+describeUnit(spec.displayUnit):null
      ].filter(Boolean).join(' · ');
      function refresh(){
        const state=reading(edge,source,destination);
        const result=classify(source,destination,{remap,legacy:edge.legacyUnit,sourceValue:state.muted?undefined:state.raw,saturated:state.saturated});
        const runtime=edge.legacyUnit?'WIRE19 preserves the saved raw numeric transfer':
          edge.type==='audio'?'Studio applies branch gain to native audio':
          edge.type==='event'?'Studio forwards the event payload using existing routing':
          edge.type==='spectrum'?'Studio forwards the band profile using existing routing':
          edge.type?'Studio accepts scalar inputs and uses the existing parameter or map rules':
            'WIRE19 accepts this cable under its literal unit-tag rules';
        const range=destination.range?.map(number).join('…');
        const displayed={
          Source:formatExtended(source),Destination:formatExtended(destination),
          'Source value':state.muted?'Cable inactive':valueLabel(state.raw,source),
          'Effective destination':(state.mapOutput?'Map output · ':state.nodeOutput?'Node output · ':
            destination.temporal?.startsWith('Latched')?'Next-trigger preview · ':source.signalClass==='control'?'Parameter target · ':'')+
            (state.mapOutput&&typeof state.applied==='number'?number(state.applied)+' '+describeUnit(endpoint(edge.target).unit):valueLabel(state.applied,destination)),
          'Runtime rule':runtime,'Existing operations':operations||'Direct cable',
          Classification:result.tags.filter(k=>k!=='saturation').map(k=>labels[k]).join(' · '),
          Range:(range?range+' · ':'')+(result.saturated?'Clamped now':
            result.potential?'Unconverted values may exceed the input range':range?'Within observed range':'No confirmed bound'),
          'Possible next step':nextStep(result)||'No adaptation suggested'
        };
        for(const [key,text] of Object.entries(displayed))if(values[key].textContent!==text)values[key].textContent=text;
        values.Range.dataset.state=result.saturated?'limited':'';
      }
      return refresh;
    }
    function compare(source){
      const details=item('details');details.className='quantity-compare';
      details.append(item('summary','Compare another input'));
      details.addEventListener('toggle',()=>{
        if(!details.open||details.childElementCount>1)return;
        const label=item('label','Destination port');
        const select=item('select');select.add(new Option('Choose a port',''));
        const opts=[];
        const targets=[...stock.controls.keys(),...stock.nodes.keys(),...studio.nodes().keys()];
        for(const id of targets){
          if(id===source)continue;
          for(const p of stockPorts(id)){
            opts.push([id,p.key]);
            select.add(new Option(stockLabel(id)+' · '+p.name,String(opts.length)));
          }
        }
        const output=item('p');output.setAttribute('role','status');
        label.append(select);details.append(label,output);
        select.onchange=()=>{
          const selected=opts[Number(select.value)-1];
          if(!selected){output.textContent='';return;}
          const [id,key]=selected,from=endpoint(source),to=endpoint(id,key);
          const result=classify(from,to);
          const custom=studio.isCustom(source,id);
          const error=custom?(studio.nodes().has(id)?studio.portError(source,id,key):'Studio outputs cannot drive a WIRE19 inlet directly'):
            checkStock(source,id,key);
          output.textContent=[title(from)+' → '+title(to),labels[result.compatibility],
            error?'Direct connection blocked · '+error:'Direct connection permitted by '+(custom?'Studio':'WIRE19'),
            nextStep(result),custom?null:'The existing WIRE19 mapper may offer a separate, explicit map.'
          ].filter(Boolean).join(' · ');
        };
      });
      return details;
    }
    function sync(){
      clearInterval(timer);timer=null;
      if(!view?.section.open||!panel.open||!inspector.open||document.hidden||
        panel.dataset.inspector==='off'||['gallery','performance'].includes(panel.dataset.view))return;
      view.refresh?.();
      if(view.refresh)timer=setInterval(()=>{
        if(view.section.isConnected)view.refresh();else syncDetached();
      },200);
    }
    function syncDetached(){clearInterval(timer);timer=null;view=null;}
    new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['open','data-inspector','data-view']});
    inspector.addEventListener('toggle',sync);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('pagehide',()=>{clearInterval(timer);timer=null;});
    window.addEventListener('pageshow',sync);
    return {render(id,edge){
      const prior=view?.key,open=view?.section.open;
      syncDetached();
      const source=edge?.source??id;
      if(!source||!node(source)&&!stock.controls.has(source)&&!signals.has(source))return;
      const section=item('details');section.className='quantity-diagnostics';
      const key=edge?.id??id;
      section.open=prior===key&&open;
      let refresh;
      if(edge)refresh=describeEdge(edge,section);
      else{
        section.append(item('summary','Quantity diagnostics'));
        section.append(item('p',title(endpoint(source))));
        const transform=operation(node(source),studio.nodes().has(source));
        if(transform)section.append(item('p',transform));
        if(studio.nodes().has(source)&&remaps.has(node(source)?.kind)){
          const incoming=studio.links().find(link=>link.target===source&&link.port==='value');
          if(!incoming||incoming.muted||studio.nodes().get(incoming.source)?.muted)
            section.append(item('p','No active input · existing output uses the low endpoint.'));
        }
      }
      if(!studio.nodes().has(source)||studio.output(source))section.append(compare(source));
      list.prepend(section);
      view={section,key,refresh};
      section.addEventListener('toggle',sync);
      if(section.open)sync();
    }};
  }
  window.ApexQuantityInspector={install};
})();
