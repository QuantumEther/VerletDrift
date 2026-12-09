import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {applyEditSeams} from './edit-seams.mjs';
import {applyMotionSeams} from './motion-seams.mjs';

const file=path=>new URL(path,import.meta.url);
let html=readFileSync(file('../stage-04/index.html'),'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),'d38d4a7fb1958c620f62c685da25ef0213c5268a8cdce956c2964e22dd3d3493');
function edit(anchor,replacement){
  assert.equal(html.split(anchor).length,2,'Stage IV integration seam: '+anchor);
  html=html.replace(anchor,()=>replacement);
}
edit('if(wireRegularKnobs.has(input))continue;',"if(input.classList.contains('v-native-range')||wireRegularKnobs.has(input))continue;");
edit("node.matches('input[type=range]:not(.wire-original-range),iframe')||node.querySelector('input[type=range]:not(.wire-original-range),iframe')",
  "node.matches('input[type=range]:not(.wire-original-range,.v-native-range),iframe')||node.querySelector('input[type=range]:not(.wire-original-range,.v-native-range),iframe')");
const asset='../../../apex-composition-lab/stage-05/';
for(const name of ['audio.js','model.js','routing.js','studio.js','editor.js','editor.css'])edit('stage-04/'+name,'stage-05/'+name);
edit('<title>APEX · Acoustic Construction Studio</title>','<title>APEX · Instrument Studio</title>');
const scripts=['instruments.js','workspace.js','motion.js'];
const styles=['workspace.css','motion.css'];
edit('<script src="'+asset+'studio.js"></script>',scripts.map(name=>'<script src="'+asset+name+'"></script>').join('\n')+'\n<script src="'+asset+'studio.js"></script>');
edit('<link rel="stylesheet" href="'+asset+'editor.css">','<link rel="stylesheet" href="'+asset+'editor.css">\n'+styles.map(name=>'<link rel="stylesheet" href="'+asset+name+'">').join('\n'));
html=html.replaceAll('APEX_STAGE_IV_','APEX_STAGE_V_').replaceAll('apex-stage-iv-acoustic-field','apex-stage-v-acoustic-field');
edit("return {selection:()=>operands.slice(),refresh,", "return {selection:()=>operands.slice(),invalidate:()=>{layoutKey=null;},refresh,");
edit('native:wireOpen,stockUnit:', 'native:wireOpen,invalidate:()=>WIRE19.panel.canvas.invalidate(),stockUnit:');
edit("item.label.toLowerCase().includes(query)","(item.label+' '+item.type).toLowerCase().includes(query)");
edit("addResults.replaceChildren(...choices.map(({id,label,type})=>new Option(label+' · '+type,type+':'+id)));",`const families=new Map();
  for(const {id,label,type} of choices){
    if(!families.has(type)){const group=document.createElement('optgroup');group.label=type.replace('Studio ','');families.set(type,group);}
    families.get(type).append(new Option(label,type+':'+id));
  }
  addResults.replaceChildren(...families.values());`);
edit("graph.style.paddingTop='12px';","graph.style.paddingTop='16px';");
edit("board.parentElement.addEventListener('scroll',schedule,{passive:true});","// Cable geometry is in board coordinates and does not move relative to the board on scroll.");
edit("  // Apply selector handlers first; they may modify related controls. Replay saved values afterwards.", `  // A composition exported from the current cockpit need not replay hundreds of unchanged controls.
  if(p.studioPatch!==undefined&&studio){
   const live=presetSnapshot();
   if(['settings','analysis','vehicle'].every(key=>JSON.stringify(p[key])===JSON.stringify(live[key]))){
    studio.restore(composition);wireApply(patch,false);return;
   }
  }
  // Apply selector handlers first; they may modify related controls. Replay saved values afterwards.`);
applyEditSeams(edit);
applyMotionSeams(edit);
edit("if(!cards.get(r.source)?.output||!cards.get(r.target)?.inputs.get(r.port))return;",
  "if(!(projection?.pin(r.source)||cards.get(r.source)?.output)||!(projection?.pin(r.target,r.port)||cards.get(r.target)?.inputs.get(r.port)))return;");
edit("projection?.owner(r.target)??r.target","projection?.owner(r.target,r.port)??r.target");
edit('visible,count%2?1:-1,points','visible,count===0?0:Math.ceil(count/2)*(count%2?1:-1),points');
edit('studio?.data().groups,studio?.location()', 'studio?.data().groups,studio?.data().nodes.map(n=>n.title),studio?.location()');
edit(" const traces=new Map(),tracePanel", ` const frameLayer=document.createElementNS(svg,'g');
 frameLayer.classList.add('stage5-frames');strokes.prepend(frameLayer);
 let frameStamp='';
 const traces=new Map(),tracePanel`);
edit("  studio?.minimap(boxes,width,height);", `  const frames=studio?.frames()??[];
  const nextFrameStamp=JSON.stringify([frames,[...boxes]]);
  if(frameStamp!==nextFrameStamp){
   frameStamp=nextFrameStamp;frameLayer.replaceChildren();
   for(const frame of frames){
    const members=frame.members.map(id=>boxes.get(id)).filter(Boolean);
    if(!members.length)continue;
    const x=Math.min(...members.map(r=>r.left))-9,y=Math.min(...members.map(r=>r.top))-23;
    const w=Math.max(...members.map(r=>r.right))+9-x,h=Math.max(...members.map(r=>r.bottom))+9-y;
    const area=document.createElementNS(svg,'rect'),caption=document.createElementNS(svg,'text');
    for(const [key,value] of Object.entries({x,y,width:w,height:h}))area.setAttribute(key,value);
    caption.setAttribute('x',x+6);caption.setAttribute('y',y+15);caption.textContent=frame.name;
    frameLayer.append(area,caption);
   }
  }
  studio?.minimap(boxes,width,height);`);
edit(" ui.canvas.refresh();wireDependencies", `  ui.canvas.refresh();
 if(selected)studio?.arrangeCableInspector(ui.list);
 wireDependencies`);
function output(path,content){
  if(process.argv.includes('--check'))assert(readFileSync(file(path),'utf8')===content,path+' is out of date');
  else writeFileSync(file(path),content);
}
output('index.html',html);
const sandbox={window:{},structuredClone};
for(const script of ['model','instruments'])runInNewContext(readFileSync(file(script+'.js'),'utf8'),sandbox);
if(!process.argv.includes('--check'))mkdirSync(file('instruments/'),{recursive:true});
for(const {id,patch} of sandbox.window.ApexShowcase.instruments){
  const prepared=sandbox.window.ApexStudioModel.compile(patch,()=>false);
  output('instruments/'+id+'.json',JSON.stringify(prepared.data,null,2)+'\n');
}
