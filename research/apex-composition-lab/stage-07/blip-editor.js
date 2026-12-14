(() => {
 'use strict';
 const api=window.ApexBlip,temporal=window.ApexTemporal;
 const key='apex.phase4.blipGraph.v1';
 const width=640,height=108,maxHistory=256;
 const clip=(value,low,high)=>Math.max(low,Math.min(high,value));
 const node=(tag,text,attrs={})=>Object.assign(document.createElement(tag),attrs,text===undefined?{}:{textContent:text});
 const select=(choices)=>{const el=node('select');for(const [value,text] of choices)el.add(new Option(text,value));return el;};
 const human=key=>({seconds:'Minimum interval (s)',pitch:'Pitch (semitones)',interval:'Derivative window (ms)',
  blend:'Engine loop replacement blend',threshold:'Threshold',gain:'Playback gain'}[key]??key);
 const label=(text,control)=>{const el=node('label',text+' ');el.append(control);return el;};
 function mount(host){
  let active=false,generated=false,bankMemo,plan,scope,selected='slope',message='',lastRender=0;
  let previousReport,watch;
  const started=new Map(),rows=[];
  const graphStore=()=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
  try{plan=api.compile(graphStore()??api.factory(),temporal);}catch{plan=api.compile(api.factory(),temporal);}
  const launcher=node('button','Blip instrument',{type:'button',id:'phase4Blip'});
  host.mount.after(launcher);
  const modal=node('dialog',undefined,{className:'apex-blip',id:'phase4BlipDialog'});
  modal.setAttribute('aria-label','Recorded blip instrument');
  document.body.append(modal);
  function remember(){
   try{localStorage.setItem(key,JSON.stringify(plan.data));}
   catch{message='Local storage is unavailable. Export to keep your graph.';}
  }
  function append(event){
   if(rows.length>=maxHistory){const removed=rows.shift();if(removed.id)started.delete(removed.id);}
   rows.push(event);
  }
  const player=api.createPlayer(host.audio,ended=>{
   const row=started.get(ended.id);if(row)row.endedAt=ended.endedAt;
  });
  function audioBank(){
   if(!generated)return host.bank();
   if(!bankMemo){
    const context=host.audio()?.context;
    if(context)bankMemo=api.fixture(context);
   }
   return bankMemo??[];
  }
  function eventState(e){
   const s=host.snapshot();
   const raw=e.state??{};
   return {...s,...raw,clutch:raw.clutch??s.clutch,rpm:raw.rpm??s.rpm,
    running:raw.running??s.running,stopping:raw.stopping??raw.stopPending??s.stopping};
  }
  function rawInput(e){
   if(e.type!=='throttle'||!active)return;
   const state=eventState(e);
   const frame={type:'Input',time:e.timeMs,sequence:e.sequence,raw:e.value,smooth:state.throttle};
   const report=plan.step({...e,state},audioBank(),request=>{
    let info;
    if(state.r4)info={why:'R4 playback remains on its existing path'};
    else if(!state.running||state.stopping)info={why:'Engine stopped or stopping'};
    else info=player.play(request,modal.open);
    const record={type:'Trigger',sequence:e.sequence,raw:e.value,smooth:state.throttle,
     selected:request.sample?.label,...info,timeAudio:info.time,time:e.timeMs};
    Object.assign(frame,record);
   });
   frame.rate=report.derivative;frame.threshold=report.threshold;
   previousReport=report;append(frame);if(frame.id)started.set(frame.id,frame);
  }
  function on(enabled){
   if(enabled===active)return;
   if(enabled){
    host.stopLegacy();plan.reset();active=true;
    watch=host.events().on(rawInput);
    const s=host.snapshot();
    plan.step({timeMs:performance.now(),value:s.demand,state:s},[]);
   }else{
    active=false;watch?.();watch=null;player.stop();plan.reset();
   }
  }
  function apply(next){
   const prepared=api.compile(next,temporal);
   player.stop();plan=prepared;previousReport=undefined;remember();
   if(active){
    const s=host.snapshot();plan.step({timeMs:performance.now(),value:s.demand,state:s},[]);
   }
  }
  function download(){
   const url=URL.createObjectURL(new Blob([JSON.stringify(plan.data,null,2)],{type:'application/json'}));
   const a=node('a',undefined,{href:url,download:'recorded-blip-graph.json'});a.click();setTimeout(()=>URL.revokeObjectURL(url),300);
  }
  function editGraph(wrapper){
   const name=node('input',undefined,{value:plan.data.name,maxLength:80});
   const graphRows=node('div',undefined,{className:'blip-node-grid'});
   const detail=node('section',undefined,{className:'blip-node-editor'});
   const actions=node('div',undefined,{className:'blip-actions'});
   let draft=structuredClone(plan.data);
   function selectedNode(){return draft.nodes.find(n=>n.id===selected);}
   const addPicker=select(Object.entries(api.definitions).map(([id,v])=>[id,v.label]));
   function save(){
    try{draft.name=name.value;apply(draft);message='Graph applied';draw();}
    catch(error){message=error.message;}
    render();
   }
   function draw(){
    graphRows.replaceChildren();
    for(const n of draft.nodes){
     const definition=api.definitions[n.kind],connections=Object.values(n.links).join(' + ');
     const button=node('button',definition.label,{type:'button'});
     button.append(node('small',n.id+(connections?' ← '+connections:'')));
     button.setAttribute('aria-pressed',String(n.id===selected));
     button.onclick=()=>{selected=n.id;draw();};
     graphRows.append(button);
    }
    detail.replaceChildren();
    const n=selectedNode();if(!n){detail.textContent='Select or add a node.';return;}
    detail.append(node('strong',n.id+' · '+api.definitions[n.kind].label));
    const sockets=node('div',undefined,{className:'blip-sockets'});
    for(const [port,type] of Object.entries(api.definitions[n.kind].ports)){
     const choices=[['','Disconnected']];
     for(const peer of draft.nodes){
      const p=api.definitions[peer.kind],out=typeof p.out==='function'?p.out(peer.params):p.out;
      if(peer.id!==n.id&&[type].flat().includes(out))choices.push([peer.id,peer.id+' · '+out]);
     }
     const picker=select(choices);picker.value=n.links[port]??'';
     picker.onchange=()=>{if(picker.value)n.links[port]=picker.value;else delete n.links[port];};
     sockets.append(label(port+' · '+[type].flat().join('/'),picker));
    }
    for(const [key,domain] of Object.entries(api.config[n.kind]??{})){
     const numeric=typeof domain[0]==='number';
     const input=numeric?node('input',undefined,{type:'number',min:domain[0],max:domain[1],step:'any'}):
      select(domain.map((v,i)=>[v,key==='selection'?(i===0?'Nearest RPM':'Slot '+i):v]));
     input.value=n.params[key]??domain[numeric?2:0];
     input.oninput=()=>{n.params[key]=numeric?input.valueAsNumber:input.value;};
     sockets.append(label(human(key),input));
    }
    const remove=node('button','Remove node',{type:'button'});
    remove.onclick=()=>{draft.nodes=draft.nodes.filter(row=>row.id!==n.id);for(const row of draft.nodes)for(const [p,s] of Object.entries(row.links))if(s===n.id)delete row.links[p];selected='';draw();};
    detail.append(sockets,remove);
   }
   const saveButton=node('button','Apply graph',{type:'button'});saveButton.onclick=save;
   const add=node('button','Add node',{type:'button'});
   add.onclick=()=>{
    if(draft.nodes.length>=64){message='Graph limit is 64 nodes';render();return;}
    const kind=addPicker.value;
    let i=1;while(draft.nodes.some(n=>n.id===kind+'-'+i))i++;
    const params=Object.fromEntries(Object.entries(api.config[kind]??{}).map(([key,domain])=>[key,domain[typeof domain[0]==='number'?2:0]]));
    selected=kind+'-'+i;draft.nodes.push({id:selected,kind,params,links:{}});draw();
   };
   const reset=node('button','Restore factory draft',{type:'button'});
   reset.onclick=()=>{draft=api.factory();name.value=draft.name;selected='slope';draw();message='Factory draft ready. Apply graph to use it.';render();};
   actions.append(label('Graph name',name),label('Operation',addPicker),add,saveButton,reset);
   wrapper.replaceChildren(actions,graphRows,detail);draw();
  }
  const arm=node('input',undefined,{type:'checkbox'});
  arm.onchange=()=>{try{on(arm.checked);}catch(e){active=false;arm.checked=false;message=e.message;}render();};
  const library=select([['original','Historical cuts from loaded engine WAV'],['fixture','Generated fixture bank']]);
  library.onchange=()=>{generated=library.value==='fixture';player.stop();render();};
  const loadFixture=node('button','Start generated engine fixture',{type:'button'});
  loadFixture.onclick=async()=>{
   loadFixture.disabled=true;
   try{generated=true;library.value='fixture';await host.fixtureEngine();message='Generated fixture selected.';}
   catch(error){message=error.message;}
   finally{loadFixture.disabled=false;render();}
  };
  const exportButton=node('button','Export graph',{type:'button',onclick:download});
  const importButton=node('input',undefined,{type:'file',accept:'.json,application/json'});
  importButton.onchange=async()=>{
   const f=importButton.files?.[0];if(!f)return;
   try{if(f.size>64000)throw Error('Graph file exceeds 64 kB');apply(JSON.parse(await f.text()));editGraph(graph);message='Imported version-1 graph';}
   catch(error){message=error.message;}finally{importButton.value='';render();}
  };
  const status=node('p',undefined,{className:'blip-status',role:'status'});
  const controls=node('div',undefined,{className:'blip-actions'});
  controls.append(label('Enable graph instead of legacy blip',arm),label('Recording source',library),loadFixture,exportButton,label('Import graph',importButton));
  const graph=node('div',undefined,{className:'blip-editor'});
  const details=node('details');details.append(node('summary','Edit graph'),graph);editGraph(graph);
  const close=node('button','Close',{type:'button',onclick:()=>modal.close()});
  const header=node('div',undefined,{className:'blip-actions'});header.append(node('h2','Recorded blip'),close);
  scope=node('canvas',undefined,{width,height});scope.setAttribute('aria-label','Raw pedal, smoothed pedal and signed rate timeline');
  const timeline=node('div',undefined,{className:'blip-tail'});
  modal.append(header,controls,status,details,node('small','Raw demand · cyan / simulated throttle · amber / signed rate · green / trigger · vertical'),scope,timeline);
  function render(){
   if(!modal.open)return;
   const bank=audioBank();
   const origin=generated?'Generated fixture':host.origin();
   status.textContent=(active?'Graph active':'Legacy path active')+' · '+origin+' · '+bank.length+' available slices'+(message?' · '+message:'');
   const ctx=scope.getContext('2d');ctx.clearRect(0,0,width,height);
   const tail=(rows.at(-1)?.time??0),head=tail-5500;
   const visible=rows.filter(r=>r.time>=head);
   const x=t=>width*(t-head)/5500;
   for(const [key,color,map] of [
    ['raw','#7de5ed',v=>height-(height-12)*v],
    ['smooth','#f0bd79',v=>height-(height-12)*v],
    ['rate','#94dea1',v=>height*.5-height*.44*clip(v/25,-1,1)]
   ]){
    ctx.beginPath();ctx.strokeStyle=color;let first=true;
    for(const row of visible)if(Number.isFinite(row[key])){
     if(first)ctx.moveTo(x(row.time),map(row[key]));else ctx.lineTo(x(row.time),map(row[key]));
     first=false;
    }
    ctx.stroke();
   }
   ctx.strokeStyle='#f5f7ff';
   for(const row of visible)if(row.type==='Trigger'){ctx.beginPath();ctx.moveTo(x(row.time),0);ctx.lineTo(x(row.time),height);ctx.stroke();}
   const fmt=(value,n=2)=>Number.isFinite(value)?value.toFixed(n):'–';
   const latest=rows.filter(r=>r.type!=='Frame').slice(-6).reverse();
   timeline.replaceChildren(...latest.map(r=>node('div',
    fmt(r.time,1)+' ms · demand '+fmt(r.raw)+' · throttle '+fmt(r.smooth)+' · '+fmt(r.rate)+' ratio/s · gate '+(r.threshold?'on':'off')+
    (r.type==='Trigger'?' · '+(r.selected??'No slice')+(r.why?' · '+r.why:' · scheduled '+fmt(r.timeAudio,3)+' s'+
     (r.observed?' · observed '+fmt(r.observed.time,3)+' s pre-FX peak '+fmt(r.observed.peak,3):' · onset unobserved')+
     (Number.isFinite(r.endedAt)?' · ended '+fmt(r.endedAt,3)+' s':'')):'')
   )));
  }
  launcher.onclick=()=>{if(!modal.open)modal.show();render();};
  return {
   enabled:()=>active&&audioBank().length>0,open:()=>launcher.click(),
   tick(time){
    if(!active&&!modal.open)return;
    const state=host.snapshot();
    if((!state.running||state.stopping)&&player.active())player.stop();
    if(modal.open&&time-lastRender>=50){
     lastRender=time;
     const observed=player.sample();
     if(observed&&started.has(observed.id)){
      const row=started.get(observed.id);row.observed??=observed;
     }
     if(active)append({type:'Frame',time,raw:state.demand,smooth:state.throttle,rate:previousReport?.derivative});
     render();
    }
   },
   dispose(){on(false);modal.close();}
  };
 }
 window.ApexBlipEditor={mount};
})();
