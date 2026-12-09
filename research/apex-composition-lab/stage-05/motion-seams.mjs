// Connect the pure visual overlay to the shared canvas and stock telemetry.
export function applyMotionSeams(edit){
  edit('function wireCanvasSetup(ui){', `function wireCanvasSetup(ui){
 function stockMotion(r){
  const unit=wirePorts(r.target).find(p=>p.key===r.port)?.unit??wireUnit(r.source);
  const [,unitMin,unitMax]=wireUnitSpec(unit),control=WIRE19.controls.get(r.target),node=WIRE19.nodes.get(r.target);
  const lo=control?.limits.low??(node?.kind==='map'?node.fromLow:unitMin);
  const hi=control?.limits.high??(node?.kind==='map'?node.fromHigh:unitMax);
  const value=WIRE19.values.get(r.source);
  return {value,lo,hi,muted:WIRE19.nodes.get(r.source)?.muted,
   applied:control&&Number.isFinite(value)?wireRead(r.target):undefined,format:v=>wireValue(v,unit)};
 }`);
  edit("const transient=document.createElementNS(svg,'g');", `const flow=new window.ApexFlow({board,overlay,panel:ui.dialog,selected:()=>ui.routeId,
  audio:()=>studio?.motionAudio(),read:r=>studio?.signalMotion(r)??stockMotion(r)});
 const transient=document.createElementNS(svg,'g');`);
  edit('scheduled=0;if(!ui.dialog.open)return;', 'scheduled=0;if(!ui.dialog.open)return;flow.begin();');
  edit("line.removeAttribute('marker-end');", `line.removeAttribute('marker-end');
   flow.geometry({route:r,line,focused:Boolean(focused),target:projection?.boxes.get(visible.target)??cards.get(r.target)?.card,d});`);
  edit("if(gesture?.moved&&gesture.mode==='box'){", "flow.end();\n  if(gesture?.moved&&gesture.mode==='box'){");
  edit('const custom=studio?.inspect(id,selected,ui.list);', `const custom=studio?.inspect(id,selected,ui.list);
 if(selected){const reading=wireElement('output','apex-signal-reading');reading.dataset.motionInspector=selected.id;ui.list.prepend(reading);}`);
}
