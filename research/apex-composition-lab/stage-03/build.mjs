import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sourcePath='../../scientific-rebuild/fast-vehicle-poc/variable-terrain/';
const stagePath='../../../apex-composition-lab/stage-03/';
const reference=new URL(sourcePath+'engine-sim-recorded-v9-electrobayan-z1-unified-library.html',import.meta.url);
let html=readFileSync(reference,'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),'941de0b432c07abd46eccf63d16c84b6803d914ec09c7f3d227cc2f7d78005fd');
function edit(anchor,replacement){
  assert.equal(html.split(anchor).length,2,'Missing or duplicate z1 seam: '+anchor);
  html=html.replace(anchor,()=>replacement);
}
function section(start,end,replacement){
  const a=html.indexOf(start),b=html.indexOf(end,a);
  assert(a>=0&&b>a);
  edit(html.slice(a,b),replacement);
}
edit('<head>','<head>\n<base href="'+sourcePath+'">\n<link rel="stylesheet" href="'+stagePath+'studio.css">');
const radio='<script src="apex-radio.js?v=z1-trace"></script>';
edit(radio,radio+'\n'+['model','audio','routing','studio'].map(s=>'<script src="'+stagePath+s+'.js"></script>').join('\n'));
edit("const apexSessionKey='APEX_V21_PATCH_SESSION';","const apexSessionKey='APEX_E04_STUDIO_SESSION';");
edit("indexedDB.open('apex-acoustic-field-1',1)","indexedDB.open('apex-e04-acoustic-field-1',1)");
html=html.replaceAll('APEX_V17_AUDIT_LEDGER_1','APEX_E04_AUDIT_LEDGER_1');
edit('function init(){','let studio;\nfunction init(){');
edit('if(z.to!==0&&z.old!==z.to)rbShift();','if(z.to!==0&&z.old!==z.to){rbShift();studio?.engaged(z.to);}');
edit('wireFrame(dt,ts,elapsed);RADIO?.tick();','wireFrame(dt,ts,elapsed);studio?.frame(ts);RADIO?.tick();');
edit('function wireLabel(id){','function wireLabel(id){\n const external=studio?.label(id);if(external)return external;');
edit('function wirePorts(id,nodes=WIRE19.nodes){','function wirePorts(id,nodes=WIRE19.nodes){\n const external=nodes===WIRE19.nodes&&studio?.ports(id);if(external)return external;');
edit('if(pins)WIRE19.panel.mixerVisible=pins;','if(pins)WIRE19.panel.mixerVisible=pins;\n  studio?.trim(next.nodes);');
edit('function wireRender(){','const studioRoutes=()=>studio?[...WIRE19.routes,...studio.links()]:WIRE19.routes;\nfunction wireRender(){');
edit('const selected=WIRE19.routes.find(r=>r.id===ui.routeId);','const selected=studioRoutes().find(r=>r.id===ui.routeId);');
edit('||wireSignals.has(ui.scope.id)))ui.scope=null;','||wireSignals.has(ui.scope.id)||studio?.nodes().has(ui.scope.id)))ui.scope=null;');
edit('const shown=WIRE19.routes.filter(r=>selected?r===selected:','const custom=studio?.inspect(id,selected,ui.list);\n const shown=custom?[]:WIRE19.routes.filter(r=>selected?r===selected:');
edit("if(!shown.length)ui.list.append(wireElement('p','wire-empty','No cables in this view.'));","if(!shown.length&&!custom)ui.list.append(wireElement('p','wire-empty','No cables in this view.'));");
edit('wireDependencies(id,selected,ui);','wireDependencies(custom?null:id,custom?null:selected,ui);');
edit('Patch Editor · z1','Patch Studio · z1');
edit('>Search and add</button>','>Add nodes &amp; controls</button>');
edit('function wireCanvasSetup(ui){','function wireCanvasSetup(ui){\n const router=new window.ApexCableRouter();');
edit('function editSelection(action){','function editSelection(action){\n  if(studio?.edit(action,operands,ui.routeId))return;');
edit("...\u005b...WIRE19.controls.keys(),...wireSignals.keys()\u005d.map(id=>({id,label:wireLabel(id),type:'Control'}))","...[...WIRE19.controls.keys(),...wireSignals.keys()].map(id=>({id,label:wireLabel(id),type:'Control'})),\n   ...(studio?.catalog()??[])");
edit("if(type==='Control'){\n   wirePinControl", "if(type!=='Node'&&type!=='Control'){\n   try{pickOperand(studio.add(id));}catch(error){wireStatus(error.message);}\n  }else if(type==='Control'){\n   wirePinControl");
edit('function mapping(source,id,key){','function mapping(source,id,key){\n  if(studio?.isCustom(source,id))return false;');
edit("function connectionError(id,key){","function connectionError(id,key){\n  if(studio?.isCustom(armed,id)){\n   const tag=id+':'+key;\n   if(!candidates.has(tag))candidates.set(tag,studio.portError(armed,id,key));\n   return candidates.get(tag);\n  }");
edit("const existing=WIRE19.routes.find(r=>r.source===armed&&r.target===id&&r.port===key);","if(studio?.isCustom(armed,id)){\n   try{selectRoute(studio.connect(armed,id,key));}catch(error){wireStatus(error.message);}\n   return;\n  }\n  const existing=WIRE19.routes.find(r=>r.source===armed&&r.target===id&&r.port===key);");
edit('const node=WIRE19.nodes.get(id),signal=wireSignals.get(id);\n  const card=', 'const node=WIRE19.nodes.get(id),signal=wireSignals.get(id),extra=studio?.nodes().get(id);\n  const card=');
edit("card.dataset.endpoint=id;card.dataset.kind=node?'math':signal?'signal':'control';","card.dataset.endpoint=id;card.dataset.kind=extra?'studio':node?'math':signal?'signal':'control';");
edit('card.append(title);\n  if(!node&&!signal)',`const actions=wireElement('div','studio-card-heading');
  actions.append(title,wireButton('−',()=>studio?.collapse(id),'studio-collapse'));
  actions.lastChild.title='Collapse or expand body';
  actions.lastChild.setAttribute('aria-label','Collapse or expand '+wireLabel(id));
  card.append(actions);
  if(extra){
   const action=studio.action(extra);if(action){action.classList.add('studio-audition');card.append(action);}
   output.hidden=!studio.output(id);
  }
  if(!node&&!signal&&!extra)`);
edit('if(node){\n    const portRow=', 'if(node||extra){\n    const portRow=');
edit('if(node&&ports.length)card.append(main);','if((node||extra)&&ports.length)card.append(main);');
edit('if(!ui.dialog.open)return;\n  paintTraces();','if(!ui.dialog.open)return;\n  paintTraces();');
edit('for(const [id,c] of cards){\n   const n=WIRE19.nodes.get(id),signal=',`for(const [id,c] of cards){
   if(studio?.nodes().has(id)){
    const text=studio.cardValue(id);if(c.result.textContent!==text)c.result.textContent=text;
    for(const [key,port] of c.inputs){
     const value=studio.socketValue(id,key);if(port.value.textContent!==value)port.value.textContent=value;
    }
    continue;
   }
   const n=WIRE19.nodes.get(id),signal=`);
edit('const key=JSON.stringify([[...WIRE19.nodes.values()].map(n=>[n.id,n.kind,n.unit,n.inputUnit]),WIRE19.routes.map(r=>r.id),[...ui.mixerVisible]]);',
  'const key=JSON.stringify([[...WIRE19.nodes.values()].map(n=>[n.id,n.kind,n.unit,n.inputUnit]),studioRoutes().map(r=>r.id),[...ui.mixerVisible], [...(studio?.nodes()??[])].map(([id,n])=>[id,n.kind]),studio?.data().positions,studio?.data().collapsed]);');
edit('const linked=new Set(WIRE19.routes.flatMap(r=>[r.source,r.target]));','const all=studioRoutes();\n  const linked=new Set(all.flatMap(r=>[r.source,r.target]));');
edit('ids.push(...WIRE19.nodes.keys());','ids.push(...WIRE19.nodes.keys(),...(studio?.nodes().keys()??[]));');
edit('const structure=JSON.stringify([WIRE19.nodes.get(id)?.kind,wireUnit(id),wirePorts(id)]);','const structure=JSON.stringify([WIRE19.nodes.get(id)?.kind,studio?.nodes().get(id)?.kind,wireUnit(id),wirePorts(id)]);');
section('  const lanes=[];\n  for(const id of WIRE19.order){','  graph.hidden=lanes.length===0;',`  const lanes=[],degree=new Map(),targets=new Map();
  for(const id of ids)degree.set(id,0);
  for(const r of all){
   if(!targets.has(r.source))targets.set(r.source,[]);
   targets.get(r.source).push(r.target);degree.set(r.target,(degree.get(r.target)??0)+1);
  }
  const sorted=[...degree].filter(([id,count])=>count===0&&(linked.has(id)||WIRE19.nodes.has(id)||studio?.nodes().has(id))).map(([id])=>id);
  for(const id of sorted)rank.set(id,0);
  for(let i=0;i<sorted.length;i++){
   const id=sorted[i],column=rank.get(id)??0;
   (lanes[column]??=[]).push(id);
   for(const child of targets.get(id)??[]){
    rank.set(child,Math.max(rank.get(child)??0,column+1));
    const pending=degree.get(child)-1;degree.set(child,pending);if(!pending)sorted.push(child);
   }
  }
  for(const [id,c] of cards){
   const [x,y]=studio?.position(id)??[0,0];
   c.card.style.translate=x+'px '+y+'px';
   c.card.classList.toggle('studio-collapsed',Boolean(studio?.collapsed(id)));
  }
`);
edit("graph.style.paddingTop=overpasses.size?16+overpasses.size*8+'px':'0';","graph.style.paddingTop='12px';");
edit("board.style.minWidth=lanes.length>1?192*lanes.length+48*(lanes.length-1)+30+'px':'';","board.style.minWidth=lanes.length>1?192*lanes.length+72*(lanes.length-1)+30+'px':'';");
section(' function routePath(a,b,route){',' function path(d,klass){','');
edit("overlay.setAttribute('viewBox','0 0 '+board.clientWidth+' '+board.clientHeight);\n  transient.replaceChildren();\n  const routes=new Set(WIRE19.routes.map(r=>r.id));",`const boxes=new Map();
  for(const [id,c] of cards){
   const r=c.card.getBoundingClientRect(),a=point(r.left,r.top),b=point(r.right,r.bottom);
   boxes.set(id,{left:Math.round(a.x),top:Math.round(a.y),right:Math.round(b.x),bottom:Math.round(b.y)});
  }
  const width=Math.ceil(Math.max(board.clientWidth,...[...boxes.values()].map(r=>r.right+30)));
  const height=Math.ceil(Math.max(board.clientHeight,...[...boxes.values()].map(r=>r.bottom+30)));
  overlay.setAttribute('viewBox','0 0 '+width+' '+height);
  overlay.style.width=width+'px';overlay.style.height=height+'px';
  const all=studioRoutes(), routes=new Set(all.map(r=>r.id));
  router.prepare(boxes,width,height,routes);
  transient.replaceChildren();
  const spread=new Map();`);
edit('WIRE19.routes.forEach((r,index)=>{\n   const a=anchor', 'all.forEach(r=>{\n   if(!cards.get(r.source)?.output||!cards.get(r.target)?.inputs.get(r.port))return;\n   const a=anchor');
edit('const d=routePath(a,{x:b.x-3,y:b.y},r),scope=ui.scope;',`const count=spread.get(r.source)??0;spread.set(r.source,count+1);
   const pos=p=>({x:Math.round(p.x),y:Math.round(p.y)});
   const type=r.type??'control';
   const d=router.find(pos(a),pos({x:b.x-1,y:b.y}),r,count%2?1:-1),scope=ui.scope;`);
edit("line.setAttribute('stroke',colors[index%colors.length]);line.setAttribute('stroke-width',focused?'4':'2.8');",`line.dataset.studioType=type;line.dataset.studioFocused=String(Boolean(focused));
   hit.dataset.studioType=type;
   line.setAttribute('stroke',type==='event'?'#ffb06e':type==='audio'?'#d2bbff':'#75d9e7');
   line.setAttribute('stroke-width',focused?'4':'2.5');
   if(type==='event')line.dataset.studioEvent=r.id;
   line.classList.toggle('studio-dim',Boolean(ui.routeId||scope)&&!focused);
   hit.onpointerenter=()=>line.classList.add('studio-hover');
   hit.onpointerleave=()=>line.classList.remove('studio-hover');`);
edit("line.setAttribute('opacity',(ui.routeId||scope)&&!focused?'.2':muted?'.5':'1');","line.setAttribute('opacity',muted?'.38':'1');");
edit("if(muted)line.setAttribute('stroke-dasharray','6 6');\n   else line.removeAttribute('stroke-dasharray');","if(muted||type==='event')line.setAttribute('stroke-dasharray','7 5');\n   else if(type==='control')line.setAttribute('stroke-dasharray','2 4');\n   else line.removeAttribute('stroke-dasharray');");
edit("line.setAttribute('marker-end','url(#wireCanvasArrow'+index%colors.length+')');","line.removeAttribute('marker-end');");
edit("const links=port?(WIRE19.incoming.get(id)??[]).filter(r=>r.port===port):WIRE19.routes.filter(r=>r.source===id);",
  "const links=studioRoutes().filter(r=>port?r.target===id&&r.port===port:r.source===id);");
edit("const unit=port?wirePorts(id).find(p=>p.key===port).unit:wireUnit(id);",`const unit=port?wirePorts(id).find(p=>p.key===port).unit:wireUnit(id);
  const type=port?(unit==='event'||unit==='audio'?unit:'control'):(studio?.output(id)??'control');
  button.dataset.studioType=type;
  if(type==='event'||type==='audio'||(studio?.nodes().has(id)&&!port)||unit==='control') {
   const state=!port&&armed===id?'armed':port&&armed?(candidate(id,port)?'compatible':'incompatible'):links.length?'connected':'unconnected';
   button.dataset.state=state;button.dataset.badge=state==='compatible'?'+':state==='incompatible'?'×':links.length||'';
   button.title=identity+' · '+type+' · '+(peers.join(', ')||'No cables')+(state==='incompatible'?' · '+connectionError(id,port):'');
   return;
  }`);
edit('if(armed&&!cards.has(armed)&&!WIRE19.controls.has(armed)&&!wireSignals.has(armed)){armed=null;endDrag()}\n  const route=WIRE19.routes.find(r=>r.id===ui.routeId);',
  'if(armed&&!cards.has(armed)&&!WIRE19.controls.has(armed)&&!wireSignals.has(armed)){armed=null;endDrag()}\n  const route=studioRoutes().find(r=>r.id===ui.routeId);');
edit('const route=WIRE19.routes.find(link=>link.id===ui.routeId);\n  const ids=route?', 'const route=studioRoutes().find(link=>link.id===ui.routeId);\n  const ids=route?');
edit("const launch=wireButton('Patch',()=>wireOpen(),'apex-primary');","const launch=wireButton('Patch Studio',()=>wireOpen(),'apex-primary');");
edit("welcome.showModal();$('libraryOverlay').focus();",`const launch=wireButton('Open Patch Studio',()=>{explore();wireOpen();},'apex-primary');
 launch.id='studioWelcome';
 $('exploreApex').after(launch);
 welcome.showModal();launch.focus();`);
edit("wireGraph:wireExportGraph(),analysis:specPreset(),settings:values","wireGraph:wireExportGraph(),studioPatch:studio?.data(),analysis:specPreset(),settings:values");
edit("const patch=p.wireGraph===undefined?wirePrepareLegacy(p.wires,p.wireInputs):wirePrepareGraph(p.wireGraph);",
  "const patch=p.wireGraph===undefined?wirePrepareLegacy(p.wires,p.wireInputs):wirePrepareGraph(p.wireGraph);\n const composition=studio?.prepare(p.studioPatch,id=>patch.nodes.has(id)||WIRE19.controls.has(id)||wireSignals.has(id));");
edit("if(p.analysis)specPresetRestore(p.analysis);wireApply(patch,false);","if(p.analysis)specPresetRestore(p.analysis);if(studio)studio.restore(composition);wireApply(patch,false);");
edit("const patch=wirePrepareGraph(next.wireGraph);\n   WIRE19.panel.mixerVisible=pins;",
  "const patch=wirePrepareGraph(next.wireGraph);\n   if(studio)studio.restore(studio.prepare(next.studioPatch,id=>patch.nodes.has(id)||WIRE19.controls.has(id)||wireSignals.has(id)));\n   WIRE19.panel.mixerVisible=pins;");
edit("wireSetup();histCommit();apexSessionSetup();apexWelcome();})();",`wireSetup();
studio=window.ApexStudio.install({
  panel:WIRE19.panel.dialog,
  render:wireRender,history:histCommit,preset:presetSnapshot, importPreset:presetImport,
  inspectCable:route=>WIRE19.panel.canvas.inspectCable(route),hasStockRoutes:()=>Boolean(WIRE19.routes.length),
  fit:()=>requestAnimationFrame(()=>$('wireFit').click()),
  stockExists:(id,nodes=WIRE19.nodes)=>nodes.has(id)||wireSignals.has(id)||WIRE19.controls.has(id),
  stockValue:id=>wireSignals.get(id)?.read()??WIRE19.values.get(id)??(WIRE19.controls.has(id)?wireManual(id):undefined),
  stockLabel:wireLabel,map:wireMapValue,parseMIDI:eb9Parse,
  audio:async()=>{await ensureAudio();return {context:AC,mixer:MASTER};},
  snapshot:()=>({rpm:wireSignals.get('rpmRaw').read(),torque:engineNetTorque,
    throttle:wireSignals.get('throttle').read(),load:wireSignals.get('engineLoad').read(),
    speed:wireSignals.get('speedPhysical').read()*3.6,gear:STATE.gear,clutch:1-clutch,
    running:STATE.mode==='running',mode:STATE.mode,redline:REDLINE,extended:$('extendedRev').checked,assist:$('assist').checked}),
  drive:async()=>{
    await ensureAudio();
    if(!raw){
      const response=await fetch('../../../apex-composition-lab/stage-01/fixture/base.wav');
      if(!response.ok)throw Error('Could not load the generated engine fixture');
      await loadFile(await response.blob());
    }
    if(STATE.mode==='off')await startEngine();
  },
  stop:stopEngine,gear:requestGear,shift:relativeGear,bindHeld,
  throttle:on=>{if(on)keys.add('E04Throttle');else keys.delete('E04Throttle');throttleState();},
  clutch:on=>{clutchHeld=on;},
  extended:on=>{$('extendedRev').checked=on;$('extendedRev').dispatchEvent(new Event('input',{bubbles:true}));},
  assist:on=>{$('assist').checked=on;$('assist').dispatchEvent(new Event('input',{bubbles:true}));}
});
addEventListener('pagehide',event=>studio.dispose(event.persisted));
histCommit();apexSessionSetup();apexWelcome();
})();`);
html=html.replace(/<title>[^<]+<\/title>/,'<title>APEX DYNO · Patch Studio</title>');
// Pointer movement is separate from the inherited title-to-cable insertion gesture.
edit("board.addEventListener('pointerdown',e=>{\n  const card=e.target.closest('.wire-canvas-card'),id=card?.dataset.endpoint;",
`let studioGesture=null;
 board.addEventListener('pointerdown',e=>{
  const card=e.target.closest('.wire-canvas-card'),id=card?.dataset.endpoint;
  if(studio&&(e.button===1||e.button===0&&e.altKey&&e.target.closest('.wire-canvas-name'))){
   e.preventDefault();
   const scroller=board.parentElement, start=point(e.clientX,e.clientY);
   studioGesture={id:e.pointerId,start,card:e.button===0?card:null,x:e.clientX,y:e.clientY,
    left:scroller.scrollLeft,top:scroller.scrollTop,offset:studio.position(id)};
   board.setPointerCapture(e.pointerId);return;
  }`);
edit("board.addEventListener('pointermove',e=>{\n  if(gesture?.pointer!==e.pointerId)return;",
`board.addEventListener('pointermove',e=>{
  const move=studioGesture;
  if(move?.id===e.pointerId){
   if(move.card){
    const p=point(e.clientX,e.clientY),r=move.card.getBoundingClientRect(),corner=point(r.left,r.top);
    const [ox,oy]=move.current??move.offset;
    const minimumX=ox-corner.x+9,minimumY=oy-corner.y+9;
    move.current=[Math.round(Math.max(minimumX,move.offset[0]+p.x-move.start.x)),Math.round(Math.max(minimumY,move.offset[1]+p.y-move.start.y))];
    move.card.style.translate=move.current[0]+'px '+move.current[1]+'px';
    schedule();
   }else board.parentElement.scrollTo(move.left+move.x-e.clientX,move.top+move.y-e.clientY);
   return;
  }
  if(gesture?.pointer!==e.pointerId)return;`);
edit("board.addEventListener('pointerup',e=>{\n  if(gesture?.pointer!==e.pointerId)return;",
`board.addEventListener('pointerup',e=>{
  const move=studioGesture;
  if(move?.id===e.pointerId){
   studioGesture=null;
   if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);
   if(move.card&&move.current)studio.move(move.card.dataset.endpoint,...move.current);
   return;
  }
  if(gesture?.pointer!==e.pointerId)return;`);
edit("board.addEventListener('pointercancel',()=>{finishGesture();cancel()});",
`board.addEventListener('pointercancel',()=>{
  if(studioGesture?.card)studioGesture.card.style.translate=studioGesture.offset.map(x=>x+'px').join(' ');
  studioGesture=null;finishGesture();cancel()
 });`);
edit("return hit&&WIRE19.routes.find(r=>r.id===hit.dataset.route);","return hit&&studioRoutes().find(r=>r.id===hit.dataset.route);");
edit('function insert(id,route){\n  const node=', 'function insert(id,route){\n  if(studio?.insert(id,route))return;\n  const node=');
edit("&&WIRE19.nodes.has(id)&&e.target.closest('.wire-canvas-name'))mode='insert';",
  "&&(WIRE19.nodes.has(id)||studio?.insertable(id))&&e.target.closest('.wire-canvas-name'))mode='insert';");
edit("const next=wireExportGraph();next.links=next.links.filter(r=>!g.cut.has(wireRouteId(r)));\n   if(g.cut.size&&wireChange(next))",
  "const next=wireExportGraph(),before=next.links.length;next.links=next.links.filter(r=>!g.cut.has(wireRouteId(r)));\n   const acousticCut=studio?.cut(g.cut);\n   if(g.cut.size&&(before!==next.links.length&&wireChange(next)||acousticCut))");
edit('ui.dialog.onkeydown=e=>{\n  // Keep cockpit bindings', `ui.dialog.onkeydown=e=>{
  if(studio&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.target.closest('input,select,textarea')&&
    (/^Digit[1-7]$/.test(e.code)||e.code==='KeyW'||e.code==='KeyN'))return;
  // Keep cockpit bindings`);
const out=new URL('./index.html',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),html);
else writeFileSync(out,html);
