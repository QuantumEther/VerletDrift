import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const file=p=>new URL(p,import.meta.url);
let html=readFileSync(file('../stage-03/index.html'),'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),'e6c72d2c8db086671163a617cd5426f7ea38477fa9064615b979554a4fc884c3');
function edit(from,to){
  assert.equal(html.split(from).length,2,'Stage III integration seam: '+from);
  html=html.replace(from,()=>to);
}
for(const script of ['model','audio','routing','studio'])edit('stage-03/'+script+'.js','stage-04/'+script+'.js');
edit('stage-04/studio.js"></script>', 'stage-04/studio.js"></script>\n<script src="../../../apex-composition-lab/stage-04/editor.js"></script>\n<link rel="stylesheet" href="../../../apex-composition-lab/stage-04/editor.css">');
edit('APEX DYNO · Patch Studio</title>','APEX · Acoustic Construction Studio</title>');
html=html.replaceAll('APEX_E04_', 'APEX_STAGE_IV_').replaceAll('apex-e04-acoustic-field','apex-stage-iv-acoustic-field');
edit("const launch=wireButton('Open Patch Studio',()=>{explore();wireOpen();}", "const launch=wireButton('Open Acoustic Studio',()=>{explore();studio.open();}");
edit("const launch=wireButton('Patch Studio',()=>wireOpen()", "const launch=wireButton('Acoustic Studio',()=>studio.open()");
edit('let startupGate;', 'let startupGate, productionListen, studioReturn;');
edit('MASTER.connect(cabinHeadroom).connect(ANALYSER);', `productionListen=AC.createGain();
 MASTER.connect(productionListen).connect(cabinHeadroom).connect(ANALYSER);
 studioReturn=AC.createGain();studioReturn.gain.value=MASTER.gain.value;studioReturn.connect(cabinHeadroom);`);
edit('return {context:AC,mixer:MASTER}', 'return {context:AC,mixer:studioReturn}');
edit('stockLabel:wireLabel,map:wireMapValue',`native:wireOpen, undo:()=>histMove(-1),redo:()=>histMove(1),stockLabel:wireLabel,
  taps:()=>({recorded:LOOP_BUS,pre:FX_INPUT,post:EB7.b.Engine}),
  listen:(level)=>productionListen?.gain.setTargetAtTime(level,AC.currentTime,.016),
  volume:()=>{if(studioReturn)studioReturn.gain.value=MASTER.gain.value;},
  map:wireMapValue`);
edit('native:wireOpen, undo:', 'native:wireOpen,stockUnit:id=>wireUnit(id),selection:()=>WIRE19.panel.canvas.selection(), select:id=>WIRE19.panel.canvas.inspectNode(id),undo:');
edit('return {refresh,updateValues,bindOutput,inspectNode:', 'return {selection:()=>operands.slice(),refresh,updateValues,bindOutput,inspectNode:');
edit('studio?.nodes().has(ui.scope.id)))','studio?.nodes().has(ui.scope.id)||studio?.group(ui.scope.id)))');
edit('operands=operands.filter(id=>cards.has(id));','operands=operands.filter(id=>cards.has(id)||studio?.group(id));');
edit('studio?.data().collapsed]);','studio?.data().collapsed,studio?.data().groups,studio?.location()]);');
edit('  ui.byName();\n }\n function curve', `  projection=studio?.project({cards,graph,board,unused,all,ids,socket,pickOperand})??null;
  ui.byName();
 }
 function curve`);
edit('let operands=[],boxReady=false;', 'let operands=[],boxReady=false,projection=null;');
edit('  for(const [id,c] of cards){\n   const r=c.card.getBoundingClientRect(),a=point(r.left,r.top),b=point(r.right,r.bottom);',
  '  for(const [id,el] of projection?.boxes??[...cards].map(([id,c])=>[id,c.card])){\n   const r=el.getBoundingClientRect(),a=point(r.left,r.top),b=point(r.right,r.bottom);');
edit('const all=studioRoutes(), routes=new Set(all.map(r=>r.id));','const all=projection?.routes??studioRoutes(), routes=new Set(all.map(r=>r.id));');
edit("const a=anchor(cards.get(r.source).output,'out'),b=anchor(cards.get(r.target).inputs.get(r.port).button,'in');",
  "const a=anchor(projection?.pin(r.source)||cards.get(r.source).output,'out'),b=anchor(projection?.pin(r.target,r.port)||cards.get(r.target).inputs.get(r.port).button,'in');");
edit('const d=router.find(pos(a),pos({x:b.x-1,y:b.y}),r,count%2?1:-1),scope=ui.scope;',`const visible={...r,source:projection?.owner(r.source)??r.source,target:projection?.owner(r.target)??r.target};
   const points=studio?.points(r)??[];
   const d=studioGesture?.card?curve(a,b):router.through(pos(a),pos({x:b.x-1,y:b.y}),visible,count%2?1:-1,points);
   const scope=ui.scope;`);
edit("line.setAttribute('d',d);hit.setAttribute('d',d);","if(line.getAttribute('d')!==d){line.setAttribute('d',d);hit.setAttribute('d',d);}");
edit('hit.onclick=()=>selectRoute(r);',"hit.onclick=()=>selectRoute(r);hit.ondblclick=e=>{const p=point(e.clientX,e.clientY);studio?.waypoint(r,[p.x,p.y]);};");
edit("const line=path(curve(anchor(cards.get(armed).output,'out'),drag)", "const line=path(curve(anchor(projection?.pin(armed)||cards.get(armed).output,'out'),drag)");
edit('zoom=clamp(value,.35,1.5);board.style.zoom=zoom;', "zoom=clamp(value,.35,1.5);board.dataset.compact=String(zoom<.66);board.style.zoom=zoom;");

edit('router.prepare(boxes,width,height,routes);', 'studio?.minimap(boxes,width,height);if(!studioGesture?.card)router.prepare(boxes,width,height,routes);');
edit("const fit=Math.min(1,(scroll.clientWidth-4)/Math.max(1,board.scrollWidth),(scroll.clientHeight-4)/Math.max(1,board.scrollHeight));",
  `const visible=projection?.boxes??new Map([...cards].map(([id,c])=>[id,c.card]));
  const corners=[...visible.values()].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>point(r.right,r.bottom));
  const fit=Math.min(1,(scroll.clientWidth-12)/Math.max(1,...corners.map(p=>p.x+12)),(scroll.clientHeight-12)/Math.max(1,...corners.map(p=>p.y+12)));`);
edit("addEventListener('pagehide',event=>studio.dispose(event.persisted));","addEventListener('pagehide',event=>studio.dispose(event.persisted));addEventListener('pageshow',event=>{if(event.persisted)studio.resume();});");
edit('const scope=ui.scope;\n   const focused=',`const scope=ui.scope;
   if(ui.routeId===r.id)for(const [x,y] of points){
     const dot=document.createElementNS(svg,'circle');
     dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r',4);dot.setAttribute('fill','#ffb681');dot.style.pointerEvents='none';transient.append(dot);
   }
   const focused=`);
const output=file('index.html');
if(process.argv.includes('--check'))assert.equal(readFileSync(output,'utf8'),html);
else writeFileSync(output,html);

// Materialize the five instruments from the same definitions used by the picker.
const sandbox={window:{},structuredClone};
runInNewContext(readFileSync(file('model.js'),'utf8'),sandbox);
const {demos,compile}=sandbox.window.ApexStudioModel;
if(!process.argv.includes('--check'))mkdirSync(file('instruments/'),{recursive:true});
for(const i of [5,8,9,10,11]){
  const {patch}=demos[i],name=patch.name.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-');
  const json=JSON.stringify(compile(patch,()=>false).data,null,2)+'\n',destination=file('instruments/'+name+'.json');
  if(process.argv.includes('--check'))assert.equal(readFileSync(destination,'utf8'),json);
  else writeFileSync(destination,json);
}
