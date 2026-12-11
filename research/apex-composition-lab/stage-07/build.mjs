import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const path=name=>new URL(name,import.meta.url);
let html=readFileSync(path('../stage-06/index.html'),'utf8');
assert.equal(createHash('sha256').update(html).digest('hex'),
  '13458fc05e9dd62d844ba41eb05e0dbbc3aebef62b3667e0b2c49028e508d2ef');
function edit(from,to){
  assert.equal(html.split(from).length,2,from);
  html=html.replace(from,()=>to);
}

const assets='../../../apex-composition-lab/stage-07/';
edit('<title>APEX · Spectral &amp; Musical Studio</title>','<title>APEX · Stage 07 Quantity Inspector</title>');
edit('<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>',
  '<script src="../../../apex-composition-lab/stage-06/editor.js?v=6.3"></script>\n'+
  ['quantities','quantity-inspector'].map(name=>'<script src="'+assets+name+'.js?v=7.1"></script>').join('\n')+
  '\n<link rel="stylesheet" href="'+assets+'quantity-inspector.css?v=7.1">');
html=html.replaceAll('APEX_STAGE_VI_','APEX_STAGE_VII_').replaceAll('apex-stage-vi-acoustic-field','apex-stage-vii-acoustic-field');
edit('let studio,scoreRevision=0;','let studio,quantityInspector,scoreRevision=0;');
edit(' wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();',
  ' quantityInspector?.render(id,selected);\n wireDependencies(custom?null:id,custom?null:selected,ui);wireReadouts();');
edit('histCommit();apexSessionSetup();apexWelcome();',`
quantityInspector=window.ApexQuantityInspector.install({
 panel:WIRE19.panel.dialog,inspector:WIRE19.panel.inspector,list:WIRE19.panel.list,
 model:window.ApexStudioModel,studio,stock:WIRE19,signals:wireSignals,
 stockPorts:wirePorts,stockUnit:wireUnit,stockRead:wireRead,stockLabel:wireLabel,
 checkStock:(source,target,port)=>{
  const patch=wireExportGraph();
  patch.links.push({source,target,port});
  try{wirePrepareGraph(patch);return '';}catch(error){return error.message;}
 }
});
histCommit();apexSessionSetup();apexWelcome();`.trimStart());
if(process.argv.includes('--check'))assert.equal(readFileSync(path('index.html'),'utf8'),html,'Stage 07 index is out of date');
else writeFileSync(path('index.html'),html);
