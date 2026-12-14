(() => {
  'use strict';
  const {classify,labels,apply,referenceUnits}=window.ApexQuantities;
  const formats={ratio:'fraction',scalar:'unitless number',factor:'multiplier',semitones:'st',degrees:'°',
    percent:'%',inertia:'kg·m²',bool:'Boolean'};
  const describeUnit=unit=>unit?formats[unit]??unit:'unit unverified';
  const number=value=>typeof value==='boolean'?(value?'True':'False'):typeof value==='number'&&Number.isFinite(value)?
    value.toLocaleString('en',{maximumSignificantDigits:8}):value??'Unavailable';
  const valueLabel=(value,spec)=>typeof value==='number'?
    number(value)+(spec.unit?' '+describeUnit(spec.unit):''):number(value);
  const remaps=new Set(['map','curve','units']);

  function install({panel,inspector,list,model,studio,stock,signals,stockPorts,stockRead,stockLabel,describeStock,checkStock,connectMagnitude}){
    let view=null,timer=null;
    panel.querySelector('.v-brand').textContent='APEX COMPOSITION LAB · STAGE 07';
    const node=id=>studio.nodes().get(id)??stock.nodes.get(id);
    const item=(tag,text)=>{
      const element=document.createElement(tag);
      if(text!==undefined)element.textContent=text;
      return element;
    };
    const endpoint=(id,key)=>studio.nodes().has(id)?
      window.ApexQuantities.studioPort(model,studio.nodes().get(id),key):
      describeStock(id,key);
    const nextStep=result=>[result.recommendation,
      result.scale!==null?'Scale factor ×'+number(result.scale):null].filter(Boolean).join(' ');
    const title=spec=>spec.quantity?spec.quantity+(spec.unit?' · '+describeUnit(spec.unit):''):
      spec.unit?'Unverified quantity · '+describeUnit(spec.unit):'Quantity and unit unverified';
    function operation(n,isStudio){
      if(!n)return null;
      if(n.kind==='magnitude'){
        const unit=isStudio?n.params.referenceUnit:n.referenceUnit;
        return 'MagnitudeIn('+unit+') · plain numeric output · waits for a verified input';
      }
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
      if(n.kind==='foundation'){
        const operation=n.operation??n.params?.operation;
        return window.ApexOperations?.operations[operation?.op]?.label??'Typed operation';
      }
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
          const raw=current?.raw??current?.value,converted=apply(raw,edge.scale);
          let applied=current?.applied,saturated=!muted&&Number.isFinite(converted)&&Number.isFinite(applied)&&converted!==applied;
          if(edge.port==='value'&&target){
            applied=studio.cardValue(edge.target);
            saturated=!muted&&Number.isFinite(converted)&&target.params.outside!=='extend'&&Boolean(destination.range)&&
              (converted<Math.min(...destination.range)||converted>Math.max(...destination.range));
          }
          return {raw,converted,applied,saturated,muted,mapOutput:edge.port==='value'&&target?.kind!=='magnitude',
            nodeOutput:['magnitude','foundation'].includes(target?.kind)};
        }
        const raw=stock.values.get(edge.source),converted=apply(raw,edge.scale);
        const mapOutput=target?.kind==='map';
        const applied=target?stock.values.get(edge.target):stockRead(edge.target);
        const sink=stock.readings.get(edge.target);
        const saturated=!muted&&(mapOutput?Number.isFinite(converted)&&(converted<target.fromLow||converted>target.fromHigh):
          Boolean(sink?.receiving)&&sink.raw!==applied);
        return {raw,converted,applied,saturated,muted,mapOutput,nodeOutput:Boolean(target)};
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
      const keys=['Source','Destination','Source value',...(edge.scale===undefined?[]:['Converted value']),
        'Effective destination','Runtime rule','Existing operations',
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
      const binding=edge.binding;
      const transformed=binding?.kind==='unit'||binding?.kind==='magnitude';
      const bindingTitle=binding?.kind==='unit'?'Unit conversion':
        binding?.kind==='magnitude'?'MagnitudeIn('+binding.referenceUnit+')':null;
      const legacy=source.signalClass==='control'&&!binding;
      const initial=classify(source,destination,{remap,legacy:edge.legacyUnit});
      if(bindingTitle||initial.primary!=='exact')summary.textContent+=' · '+(bindingTitle??labels[initial.primary]);
      section.append(summary,rows);
      const formatExtended=spec=>[
        title(spec),spec.rate,spec.temporal,spec.displayUnit&&spec.displayUnit!==spec.unit?
          'displayed as '+describeUnit(spec.displayUnit):null
      ].filter(Boolean).join(' · ');
      function refresh(){
        const state=reading(edge,source,destination);
        const comparable=edge.scale!==undefined?{...source,range:source.range?.map(v=>apply(v,edge.scale))}:source;
        const result=classify(comparable,destination,{remap,legacy,sourceValue:state.muted?undefined:state.converted,saturated:state.saturated});
        const runtime=transformed?bindingTitle+' · scale ×'+number(edge.scale)+' · no extra clamp':
          edge.legacyUnit?'WIRE19 preserves the saved raw numeric transfer':
          legacy?'Saved raw connection · existing runtime behavior':
          binding?.kind==='exact'?'New exact connection · direct scalar transfer':
          binding?.kind==='raw'?'Raw numeric transfer · existing runtime rules':
          edge.type==='audio'?'Studio applies branch gain to native audio':
          edge.type==='event'?'Studio forwards the event payload using existing routing':
          edge.type==='spectrum'?'Studio forwards the band profile using existing routing':
          edge.type?'Studio accepts scalar inputs and uses the existing parameter or map rules':
            'WIRE19 accepts this cable under its literal unit-tag rules';
        const range=destination.range?.map(number).join('…');
        const displayed={
          Source:formatExtended(source),Destination:formatExtended(destination),
          'Source value':state.muted?'Cable inactive':valueLabel(state.raw,source),
          ...(transformed?{'Converted value':state.muted?'Cable inactive':valueLabel(state.converted,destination)}:{}),
          'Effective destination':(state.mapOutput?'Map output · ':state.nodeOutput?'Node output · ':
            destination.temporal?.startsWith('Latched')?'Next-trigger preview · ':source.signalClass==='control'?'Parameter target · ':'')+
            (state.mapOutput&&typeof state.applied==='number'?number(state.applied)+' '+describeUnit(endpoint(edge.target).unit):valueLabel(state.applied,state.nodeOutput?endpoint(edge.target):destination)),
          'Runtime rule':runtime,'Existing operations':operations||'Direct cable',
          Classification:result.tags.filter(k=>k!=='saturation').map(k=>labels[k]).join(' · '),
          Range:(range?range+' · ':'')+(result.saturated?'Clamped now':
            result.potential?'Values may exceed the input range':range?'Within observed range':'No confirmed bound'),
          'Possible next step':transformed?'Adapter active · independently applied destination limits':nextStep(result)||'No adaptation suggested'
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
            const option=new Option(stockLabel(id)+' · '+p.name,String(opts.length));
            option.dataset.endpoint=id;option.dataset.port=p.key;
            select.add(option);
          }
        }
        const output=item('p');output.setAttribute('role','status');
        const reference=item('select');
        const referenceLabel=item('label','Magnitude reference unit');referenceLabel.append(reference);
        const extract=item('button','Connect with MagnitudeIn');extract.type='button';
        referenceLabel.hidden=extract.hidden=true;
        label.append(select);details.append(label,output,referenceLabel,extract);
        select.onchange=()=>{
          const selected=opts[Number(select.value)-1];
          referenceLabel.hidden=extract.hidden=true;
          if(!selected){output.textContent='';return;}
          const [id,key]=selected,from=endpoint(source),to=endpoint(id,key);
          const result=classify(from,to);
          const custom=studio.isCustom(source,id);
          const error=custom?(studio.nodes().has(id)?studio.portError(source,id,key):'Studio outputs cannot drive a WIRE19 inlet directly'):
            checkStock(source,id,key);
          const eligible=custom&&!studio.nodes().has(id)?[]:referenceUnits(from,to);
          if(eligible.length){
            reference.replaceChildren(new Option('Choose a reference unit',''),
              ...eligible.map(unit=>new Option(describeUnit(unit),unit)));
            referenceLabel.hidden=extract.hidden=false;
            extract.disabled=true;
            reference.onchange=()=>{extract.disabled=!reference.value;};
            extract.onclick=()=>{
              try{connectMagnitude(source,id,key,reference.value);}
              catch(error){output.textContent=error.message;}
            };
          }
          output.textContent=[title(from)+' → '+title(to),labels[result.compatibility],
            error?'Direct connection blocked · '+error:result.compatibility==='convertible'?'Connection uses an automatic unit adapter':
              'Direct connection permitted by '+(custom?'Studio':'WIRE19'),
            nextStep(result),custom?null:'Map Range is available for intentional remapping.'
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
