import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {studioModel,studioRuntime,studioEditor} from './runtime-build.mjs';
import {addWireBindings} from './wire-build.mjs';

const path=name=>new URL(name,import.meta.url);
let html=readFileSync(path('../stage-06/index.html'),'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),
  '13458fc05e9dd62d844ba41eb05e0dbbc3aebef62b3667e0b2c49028e508d2ef');
function replace(source,from,to){
  assert.equal(source.split(from).length,2,from);
  return source.replace(from,()=>to);
}
function edit(from,to){html=replace(html,from,to);}

const assets='../../../apex-composition-lab/stage-07/';
edit('<title>APEX · Spectral &amp; Musical Studio</title>','<title>APEX · Stage 07 Quantity Inspector</title>');
edit('<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>',
  '<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>\n'+
  ['quantities','quantity-inspector'].map(name=>'<script src="'+assets+name+'.js?v=7.3"></script>').join('\n')+
  '\n<link rel="stylesheet" href="'+assets+'quantity-inspector.css?v=7.3">\n'+
  '<script src="'+assets+'graph-overview.js?v=7.4"></script>\n'+
  '<link rel="stylesheet" href="'+assets+'graph-overview.css?v=7.4">');
html=html.replaceAll('APEX_STAGE_VI_','APEX_STAGE_VII_').replaceAll('apex-stage-vi-acoustic-field','apex-stage-vii-acoustic-field');
edit('let studio,scoreRevision=0;','let studio,quantityInspector,scoreRevision=0;');
edit(' wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();',
  ' quantityInspector?.render(id,selected);\n wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();');
edit('histCommit();apexSessionSetup();apexWelcome();',`
quantityInspector=window.ApexQuantityInspector.install({
 panel:WIRE19.panel.dialog,inspector:WIRE19.panel.inspector,list:WIRE19.panel.list,
 model:window.ApexStudioModel,studio,stock:WIRE19,signals:wireSignals,
 stockPorts:wirePorts,stockRead:wireRead,stockLabel:wireLabel,describeStock:wireQuantity,
 checkStock:(source,target,port)=>{
  try{
   const patch=wireExportGraph();
   patch.links=patch.links.filter(l=>l.target!==target||l.port!==port||wirePorts(target).find(p=>p.key===port)?.many);
   patch.links.push(authoredWire(source,target,port));wirePrepareGraph(patch);return '';
  }catch(error){return error.message;}
 },
 connectMagnitude:(source,target,port,referenceUnit)=>{
  if(studio.nodes().has(target)){
   const previous=studio.links().find(l=>l.target===target&&l.port===port);
   const route=studio.connect(source,target,port,previous?.id,referenceUnit);
   WIRE19.panel.canvas.inspectCable(route);return;
  }
  const patch=wireExportGraph();
  patch.links=patch.links.filter(l=>l.target!==target||l.port!==port);
  patch.links.push(authoredWire(source,target,port,referenceUnit));
  if(!wireChange(patch))throw Error(WIRE19.panel.status.textContent);
  WIRE19.panel.canvas.inspectCable(WIRE19.routes.find(l=>l.source===source&&l.target===target&&l.port===port));
 }
});
window.ApexGraphOverview.install({
 panel:WIRE19.panel.dialog,
 snapshot:()=>({stockNodes:WIRE19.nodes,controls:WIRE19.controls,signals:wireSignals,
  studioNodes:studio.nodes(),groups:studio.data().groups,stockLinks:WIRE19.routes,studioLinks:studio.links(),
  label:wireLabel,ports:wirePorts}),
 reveal:entry=>{
  const route=studioRoutes().find(r=>r.id===entry.id&&Boolean(r.type)===(entry.owner==='studio'));
  if(!route){wireStatus('Cable changed. Reopen Graph overview for the current patch.');return;}
  const path=entry.target.path.length?entry.target.path:entry.source.path;
  const group=path.at(-1)?.id;
  studio.revealGroup(group&&studio.group(group)?group:null);
  WIRE19.panel.canvas.inspectCable(route);
 }
});
histCommit();apexSessionSetup();apexWelcome();`.trimStart());
const registry='<script src="'+assets+'quantities.js?v=7.3"></script>';
edit(registry,'');
const modelTag='<script src="../../../apex-composition-lab/stage-06/model.js?v=6.3"></script>';
edit(modelTag,registry+'\n'+modelTag);
html=addWireBindings(html,replace);
for(const name of ['model','studio','editor']){
  const original='../../../apex-composition-lab/stage-06/'+name+'.js?v=6.3';
  edit(original,assets+name+'.js?v=7.4');
}
function write(name,value){
  if(process.argv.includes('--check'))assert.equal(readFileSync(path(name),'utf8'),value,'Stage 07 '+name+' is out of date');
  else writeFileSync(path(name),value);
}
const generatedModel=studioModel(readFileSync(path('../stage-06/model.js'),'utf8'),replace);
const generatedStudio=studioRuntime(readFileSync(path('../stage-06/studio.js'),'utf8'),replace);
const generatedEditor=studioEditor(readFileSync(path('../stage-06/editor.js'),'utf8'),replace);
write('index.html',html);
write('model.js',generatedModel);
write('studio.js',generatedStudio);
write('editor.js',generatedEditor);
