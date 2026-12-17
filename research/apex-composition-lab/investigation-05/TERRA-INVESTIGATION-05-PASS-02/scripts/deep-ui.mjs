import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.setDefaultTimeout(25000);p.on('pageerror',e=>out.errors.push(e.message));
try{
 const project=await p.evaluate(()=>{
  const project=pack(), nodes=[node('addCents','base')],links=[];
  for(let i=0;i<11;i++){
   nodes.push(node('addCents','n'+i));
   for(const port of ['A','B'])links.push(link(i?'n'+(i-1):'base','n'+i,port));
  }
  nodes.push(node('transpose','tp'),node('noteMode','nt'));
  links.push(link('n10','tp','Interval'),link('tp','nt','Pitch'));
  project.graph=graph('Reconvergent control fixture',nodes,links);compile(project.graph);return project;
 });
 write('projects/reconvergent-11.json',JSON.stringify(project));
 await p.locator('#file').setInputFiles('projects/reconvergent-11.json');await p.locator('#replace').click();
 out.steps.push({label:'loaded',state:await p.evaluate(()=>({nodes:g.nodes.length,links:g.links.length}))});
 const t=Date.now();await p.locator('#add').click();
 out.steps.push({label:'open palette',ms:Date.now()-t});
 const s=Date.now();await p.locator('[data-choice="constantRatio-"]').click();
 out.steps.push({label:'add unrelated control',ms:Date.now()-s,state:await p.evaluate(()=>({nodes:g.nodes.length,history:history9.length}))});
 const u=Date.now();await p.locator('#undo').click();
 out.steps.push({label:'undo addition',ms:Date.now()-u,state:await p.evaluate(()=>({nodes:g.nodes.length,history:history9.length}))});
}catch(e){out.error=e.message}
finally{write('evidence/deep-ui.json',JSON.stringify(out,null,2));await browser.close()}
