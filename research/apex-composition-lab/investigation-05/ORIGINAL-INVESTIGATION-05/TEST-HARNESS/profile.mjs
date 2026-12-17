import {browser,origin} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const result=[];
for(let pass=0;pass<2;pass++){
 const p=await browser.newPage({viewport:{width:1440,height:1000}});
 await p.route(origin,async route=>{
  const response=await route.fetch();
  let body=await response.text();
  function add(marker,replacement){
   if(!body.includes(marker))throw Error('Profiling marker missing: '+marker);
   body=body.replace(marker,replacement);
  }
  add('function installGraph(next, old, fit) {','function installGraph(next, old, fit) {\n  const qaStart = performance.now();');
  add('  endTrace44();\n  const prior = plan;', '  window.qaReconcileMs = performance.now() - qaStart;\n  endTrace44();\n  const prior = plan;');
  await route.fulfill({response,body});
 });
 await p.goto(origin);
 const values=await p.evaluate(()=>{
  const result=[];
  for(const size of [4,6,8,9]){
   const nodes=[node('addCents','a')], links=[];
   for(let i=0;i<size;i++){
    nodes.push(node('addCents','n'+i));
    for(const port of ['A','B'])links.push(link(i?'n'+(i-1):'a','n'+i,port));
   }
   nodes.push(node('transpose','tp'),node('noteMode','nt'));
   links.push(link('n'+(size-1),'tp','Interval'),link('tp','nt','Pitch'));
   g=graph('Shared graph',nodes,links);plan=compile(g);
   const elapsed=[],old=copy(g);
   for(let i=0;i<6;i++){
    const compiled=compile(g),t=performance.now();
    installGraph(compiled,old,false);
    elapsed.push({install:performance.now()-t,reconcile:window.qaReconcileMs});
   }
   result.push({layers:size,nodes:nodes.length,links:links.length,elapsed});
  }
  return result;
 });
 result.push(values);await p.close();
}
write('EVIDENCE/profile.json',JSON.stringify(result,null,2));
await browser.close();
