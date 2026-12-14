import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {studioModel,studioRuntime,studioEditor} from './runtime-build.mjs';
import {addWireBindings} from './wire-build.mjs';
import {soundLibraryBuild} from './sound-library-build.mjs';
import {runtimeIntegrityBuild} from './runtime-integrity-build.mjs';
import {foundationStudioModel,foundationStudioRuntime,foundationStudioEditor} from './foundation-studio-build.mjs';
import {foundationWireBuild} from './foundation-wire-build.mjs';
import {temporalBuild} from './temporal-build.mjs';
import {blipBuild} from './blip-build.mjs';
import {collectionHostBuild,collectionStudioModel,collectionStudioRuntime,collectionStudioEditor} from './collection-studio-build.mjs';
import {groupsModel,groupsRuntime,groupsEditor,groupsHost} from './groups-build.mjs';
import {applicationBuild,applicationStudioRuntime} from './application-build.mjs';
import {preparedStudioRuntime} from './prepared-build.mjs';
import {workflowBuild} from './workflow-build.mjs';
import {phase4IntegrityBuild} from './phase4-integrity-build.mjs';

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
edit('<title>APEX · Spectral &amp; Musical Studio</title>','<title>APEX · Stage 07 Phase IV</title>');
edit('<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>',
  '<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>\n'+
  ['quantities','quantity-inspector'].map(name=>'<script src="'+assets+name+'.js?v='+(name==='quantities'?'7.3':'7.6')+'"></script>').join('\n')+
  '\n<link rel="stylesheet" href="'+assets+'quantity-inspector.css?v=7.3">\n'+
  '<script src="'+assets+'graph-overview.js?v=7.5"></script>\n'+
  '<link rel="stylesheet" href="'+assets+'graph-overview.css?v=7.5">');
html=html.replaceAll('APEX_STAGE_VI_','APEX_STAGE_VII_').replaceAll('apex-stage-vi-acoustic-field','apex-stage-vii-acoustic-field');
edit('let studio,scoreRevision=0;','let studio,quantityInspector,scoreRevision=0;');
edit(' wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();',
  ' quantityInspector?.render(id,selected);\n wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();');
edit('histCommit();apexSessionSetup();apexWelcome();',`
function stockCableDraft(source,target,port,referenceUnit){
 const patch=wireExportGraph();
 const socket=wirePorts(target).find(p=>p.key===port);
 if(!socket)throw Error('Choose a valid input socket');
 if(referenceUnit===undefined&&patch.links.some(l=>l.source===source&&l.target===target&&l.port===port))return null;
 patch.links=patch.links.filter(l=>l.target!==target||l.port!==port||socket.many);
 patch.links.push(authoredWire(source,target,port,referenceUnit));
 return patch;
}
quantityInspector=window.ApexQuantityInspector.install({
 panel:WIRE19.panel.dialog,inspector:WIRE19.panel.inspector,list:WIRE19.panel.list,
 model:window.ApexStudioModel,studio,stock:WIRE19,signals:wireSignals,
 stockPorts:wirePorts,stockRead:wireRead,stockLabel:wireLabel,describeStock:wireQuantity,
 checkStock:(source,target,port)=>{
  try{
   const patch=stockCableDraft(source,target,port);
   if(patch)wirePrepareGraph(patch);
   return '';
  }catch(error){return error.message;}
 },
 connectMagnitude:(source,target,port,referenceUnit)=>{
  if(studio.nodes().has(target)){
   const previous=studio.links().find(l=>l.target===target&&l.port===port);
   const route=studio.connect(source,target,port,previous?.id,referenceUnit);
   WIRE19.panel.canvas.inspectCable(route);return;
  }
  const patch=stockCableDraft(source,target,port,referenceUnit);
  if(!wireChange(patch))throw Error(WIRE19.panel.status.textContent);
  WIRE19.panel.canvas.inspectCable(WIRE19.routes.find(l=>l.source===source&&l.target===target&&l.port===port));
 }
});
window.ApexGraphOverview.install({
 panel:WIRE19.panel.dialog,
 snapshot:()=>({stockNodes:WIRE19.nodes,controls:WIRE19.controls,signals:wireSignals,
  studioNodes:studio.nodes(),groups:studio.data().groups,stockLinks:WIRE19.routes,studioLinks:studio.links(),
  label:wireLabel,ports:wirePorts}),
 choices:()=>{
  const ids=[...WIRE19.nodes.keys(),...wireSignals.keys(),...WIRE19.controls.keys(),...studio.nodes().keys()];
  return ids.map(id=>({id,label:wireLabel(id),
   group:studio.nodes().has(id)?'Studio':WIRE19.nodes.has(id)?'WIRE19':wireSignals.has(id)?'Vehicle signals':'Cockpit',
   output:studio.nodes().has(id)?studio.output(id):'control',
   ports:wirePorts(id)}));
 },
 connect:(source,target,port,apply=false)=>{
  const custom=studio.nodes().has(target);
  if(!custom&&studio.nodes().has(source))throw Error('Studio outputs cannot drive WIRE19 directly');
  const routes=custom?studio.links():WIRE19.routes;
  if(routes.some(l=>l.source===source&&l.target===target&&l.port===port))
   return {existing:true};
  const socket=wirePorts(target).find(p=>p.key===port);
  if(!socket)throw Error('Choose a valid input socket');
  const replace=!socket.many&&routes.some(l=>l.target===target&&l.port===port);
  if(custom){
   if(apply)studio.connect(source,target,port);
   else {
    const error=studio.portError(source,target,port);
    if(error)throw Error(error);
   }
  }else{
   const patch=stockCableDraft(source,target,port);
   if(apply){
    if(!wireChange(patch))throw Error(WIRE19.panel.status.textContent);
   }else wirePrepareGraph(patch);
  }
  const describe=(id,key)=>{
   const node=studio.nodes().get(id);
   return node?window.ApexQuantities.studioPort(window.ApexStudioModel,node,key):wireQuantity(id,key);
  };
  const from=describe(source),to=describe(target,port);
  const conversion=window.ApexQuantities.classify(from,to).compatibility==='convertible'?from.unit+' → '+to.unit:null;
  return {replace,conversion};
 },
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
edit('<script src="'+assets+'quantities.js?v=7.3"></script>','');
const registry='<script src="'+assets+'quantities.js?v=7.6"></script>';
const modelTag='<script src="../../../apex-composition-lab/stage-06/model.js?v=6.3"></script>';
edit(modelTag,registry+'\n'+['operations','foundation-editor'].map(name=>'<script src="'+assets+name+'.js?v=7.6"></script>').join('\n')+
  '\n<link rel="stylesheet" href="'+assets+'foundation-editor.css?v=7.6">\n'+modelTag);
html=addWireBindings(html,replace);
html=foundationWireBuild(html,replace);
html=temporalBuild(html,replace);
for(const name of ['model','studio','editor']){
  const original='../../../apex-composition-lab/stage-06/'+name+'.js?v=6.3';
  edit(original,assets+name+'.js?v=7.6');
}
function write(name,value){
  if(process.argv.includes('--check'))assert.equal(readFileSync(path(name),'utf8'),value,'Stage 07 '+name+' is out of date');
  else writeFileSync(path(name),value);
}
html=soundLibraryBuild(html,replace);
html=runtimeIntegrityBuild(html,replace);
for(const build of [blipBuild,collectionHostBuild,groupsHost,applicationBuild,workflowBuild,phase4IntegrityBuild])html=build(html,replace);
const generate=(name,builds)=>builds.reduce((source,build)=>build(source,replace),readFileSync(path('../stage-06/'+name+'.js'),'utf8'));
const generatedModel=generate('model',[studioModel,foundationStudioModel,collectionStudioModel,groupsModel]);
const generatedStudio=generate('studio',[studioRuntime,foundationStudioRuntime,collectionStudioRuntime,groupsRuntime,applicationStudioRuntime,preparedStudioRuntime]);
const generatedEditor=generate('editor',[studioEditor,foundationStudioEditor,collectionStudioEditor,groupsEditor]);
for(const name of ['quantities','model','studio','editor'])html=html.replace(assets+name+'.js?v=7.6',assets+name+'.js?v=7.7');
for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)){
  if(match[1].trim())new Script(match[1],{filename:'Stage 07 inline script'});
}
write('index.html',html);
write('model.js',generatedModel);
write('studio.js',generatedStudio);
write('editor.js',generatedEditor);
