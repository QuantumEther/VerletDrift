import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const depth=Number(process.argv[2]), p=await fresh();
try{
const result=await p.evaluate(depth=>{
 const nodes=[node('addCents','base')],links=[];
 for(let i=0;i<depth;i++){
  nodes.push(node('addCents','n'+i));
  for(const port of ['A','B'])links.push(link(i?'n'+(i-1):'base','n'+i,port));
 }
 nodes.push(node('transpose','tp'),node('noteMode','nt'));
 links.push(link('n'+(depth-1),'tp','Interval'),link('tp','nt','Pitch'));
 g=graph('Shared graph',nodes,links);plan=compile(g);const old=copy(g);
 const next=compile(g),start=performance.now();installGraph(next,old,false);
 return {depth,nodes:nodes.length,links:links.length,milliseconds:performance.now()-start};
},depth);
write('evidence/deep-cost-'+depth+'.json',JSON.stringify(result,null,2));
}finally{await browser.close()}
