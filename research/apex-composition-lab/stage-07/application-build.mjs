// Install the read projection against the existing host and editors.
export function applicationBuild(html, edit) {
  const location='<link rel="stylesheet" href="../../../apex-composition-lab/stage-07/runtime-inspector.css?v=7.6">';
  html=edit(html,location,location+'\n<script src="../../../apex-composition-lab/stage-07/application-api.js?v=7.7"></script>\n'+
    '<link rel="stylesheet" href="../../../apex-composition-lab/stage-07/application-api.css?v=7.7">');
  const anchor='histCommit();apexSessionSetup();apexWelcome();';
  return edit(html,anchor,anchor+`
skipSettings.add('apexFinderQuery');
window.ApexApplication=window.ApexApplicationHost.install({
 mount:$('runtimeOwnership')??$('wire19Open'),
 controls:WIRE19.controls, signals:wireSignals, nodes:()=>WIRE19.nodes,
 settings:settingElements, analysisSettings:()=>Object.keys(specPreset()).map($),
 inputs:wireRegularKnobs, manual:wireManual, effective:wireRead, label:wireLabel, quantity:wireQuantity,
 reading:id=>WIRE19.readings.get(id), route:id=>WIRE19.incoming.get(id)?.[0],
 routes:studioRoutes, consumers:runtimeConsumers, studio,
 resources:()=>{
  let required;
  try{required=engineLibraryBlock();}catch(error){required=error.message;}
  const unavailable=v17Block();
  const available={engine:!!raw,'x1.5':shiftedReady.has(1.5),x2:shiftedReady.has(2),'x2.5':shiftedReady.has(2.5),
   shift:knobBuffers.length>0,left:EB.bank.length>0,right:RB.bank.size>0,coasting:!!COAST.buffer,midi:!!EB9.score};
  const rows=[...$('libList').querySelectorAll('[data-role]')].map(row=>{
   const id=row.dataset.role, status=row.lastElementChild.dataset.state;
   return {id,name:LIB.labels[LIB.roles.indexOf(id)],status,assignment:LIB.loaded[id]??null,
    evidence:row.lastElementChild.textContent,available:available[id]??null};
  });
  for(const id of ['dg','rail']){
   const e=$('v17_'+id);
   rows.push({id,name:id==='dg'?'DG R4 library':'Rail R2 library',status:e?.dataset.state??'unknown',evidence:e?.textContent??null,available:id==='dg'?Boolean(v15Link()?.ready()):Boolean(R16.ready)});
  }
  return {engineReady:!required,engineCondition:required||'Loaded and trim eligible',
   loadingBlocked:unavailable||null,rows};
 },
 snapshot:()=>({rpm:STATE.rpm,gear:STATE.gear,throttle:STATE.throttle,clutch,
  brake:brakeHeld||brakeKeys,mode:STATE.mode,running:STATE.mode==='running',
  rawThrottle:throttleDemand(),speedKmh:STATE.speed*3.6,
  master:{base:wireManual('vol'),effective:wireRead('vol'),observed:MASTER?.gain.value??null,scheduled:masterSchedule.target??null},
  bayan:{base:wireManual('ebLevel'),effective:wireRead('ebLevel')},
  listener:{x:acousticScene.x,z:acousticScene.z,y:acousticScene.height,active:acousticScene.enabled&&cabinMode()!=='original'},
  audioContext:AC?.state??'not initialized',historyIndex:HIST.pos}),
 spectrum:()=>{
  const last=SPEC.frames.at(-1);
  const bins=last?.db;
  const values=bins?Array.from({length:32},(_,i)=>bins[Math.min(bins.length-1,Math.floor((i/31)**2*(bins.length-1)))]):null;
  return {source:$('specSource').value,live:$('specOn').checked,frames:SPEC.frames.length,
   sampledAt:last?.t??null,peakDb:SH.lastGood?SH.peak:null,sampleRate:AC?.sampleRate??null,
   spectrum:values,frameClock:'AudioContext seconds'};
 },
 release:()=>{
   keys.clear();pointerHeld=false;pointerId=null;mouseThrottle=0;
   clutchKeys=false;brakeKeys=false;clutchHeld=false;brakeHeld=false;throttleState();
   if(typeof captureApexPedals==='function')captureApexPedals();
 },
 openLibrary:openSoundLibrary,
 openStudio:(view,id)=>{
   wireOpen();
   const panel=WIRE19.panel.dialog;
   const tab=panel.querySelector('.ac-nav [data-view="'+view+'"]');
   if(tab&&panel.dataset.view!==view)tab.click();
   if(id)studio.revealComponent?.(id)||WIRE19.panel.canvas.inspectNode(id);
   return panel;
 },
 inspectCable:edge=>{
  wireOpen();
  const panel=WIRE19.panel.dialog;
  if(panel.dataset.view!=='patch')panel.querySelector('.ac-nav [data-view="patch"]')?.click();
  WIRE19.panel.canvas.inspectCable(edge);
  return panel;
 },
 inspectControl:id=>{wireOpen('input',id);return WIRE19.panel.dialog;},
 inspectOwner:id=>runtimeInspector.open(id),
 quantities:window.ApexQuantities, operations:window.ApexOperations,
 instruments:()=>window.ApexShowcase?.instruments??[]
});`);
}

// A preview reuses Studio's existing macro read, never rewires the running graph.
export function applicationStudioRuntime(source,edit) {
  source=edit(source,"    const manual=(n,key)=>macroPreview?.id===n.id&&macroPreview.key===key?macroPreview.value:n.params[key];", `    let applicationPreview=null;
    const manual=(n,key)=>{
      const preview=applicationPreview??macroPreview;
      return preview?.id===n.id&&preview.key===key?preview.value:n.params[key];
    };`);
  source=edit(source,"graph=prepared;quality?.sync();lastToll.clear();macroPreview=null;", "graph=prepared;quality?.sync();lastToll.clear();macroPreview=applicationPreview=null;");
  return edit(source,'      motionAudio:()=>audio,',`      draftFields(){
        return [...graph.nodes.values()].flatMap(n=>(types[n.kind].numeric??[])
          .filter(key=>fields[key]?.live&&!n.muted&&!graph.modulation.get(n.id+':'+key))
          .map(key=>({id:n.id,key,name:label(n.id)+' · '+fields[key].label,
            base:n.params[key],min:fields[key].min,max:fields[key].max})));
      },
      draftLiveField(id,key){
        const original=graph,target=graph.nodes.get(id),previous=applicationPreview;
        if(!target||target.muted||!fields[key]?.live||!types[target.kind].numeric?.includes(key)||
          graph.modulation.get(id+':'+key))throw Error('Choose an unmodulated live field');
        function validate(value){
          if(original!==graph)throw Error('The patch changed. Start a new draft.');
          if(!Number.isFinite(value)||value<fields[key].min||value>fields[key].max)
            throw Error('Use a value within the field range');
        }
        function discard(){
          if(original===graph){applicationPreview=previous;updateAudio();}
        }
        return {
          audition(value){
            validate(value);
            if(audio?.context.state!=='running')throw Error('Activate audio in Studio before auditioning this field');
            applicationPreview={id,key,value};
            updateAudio();
          },
          apply(value){
            validate(value);
            discard();
            mutate(data=>{data.nodes.find(n=>n.id===id).params[key]=value;});
          },
          discard
        };
      },
      motionAudio:()=>audio,`);
}
