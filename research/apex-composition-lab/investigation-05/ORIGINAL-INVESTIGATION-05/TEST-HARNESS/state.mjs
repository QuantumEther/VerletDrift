import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
try{
const results=await p.evaluate(()=>{
 const original={g,plan,selected,uid}, report={seeds:[],isolatedChecks:[],installMilliseconds:[]};
 const data=(title,nodes,links=[])=>graph(title,nodes,links);
 try{
 for(const seed of [5,23,123,905,431,441,1024,2026]){
  let s=seed;
  const rng=n=>((s=(Math.imul(s,1664525)+1013904223)>>>0)>>>8)%n;
  const ids=['a','b','c','d','e','f','h','i'];
  g=data('Seed '+seed,ids.map((id,i)=>node(i<2?'osc':i<7?'gain':'out',id)));plan=compile(g);
  const counters={seed,accepted:0,rejected:0,replaced:0,permutations:0,reasons:{},violations:[]};
  for(let i=0;i<100;i++){
   const a=ids[rng(ids.length)],b=ids[rng(ids.length)],before=JSON.stringify(g), ref=g;
   const candidate=candidate42(()=>wireCandidate42(a,b,'In','out'));
   if(g!==ref||JSON.stringify(g)!==before)counters.violations.push({i,a,b,problem:'Candidate mutated original'});
   if(candidate.error){counters.rejected++;counters.reasons[candidate.error]=(counters.reasons[candidate.error]||0)+1;continue}
   counters.accepted++;
   if(g.links.some(l=>l.b===b&&l.i==='In'))counters.replaced++;
   g=candidate.g;plan=compile(g);
   if(plan.order.length!==g.nodes.length||new Set(plan.order.map(n=>n.id)).size!==g.nodes.length)
    counters.violations.push({i,a,b,problem:'Incorrect order size'});
   if(g.links.some(l=>plan.order.findIndex(n=>n.id===l.a)>=plan.order.findIndex(n=>n.id===l.b)))
    counters.violations.push({i,a,b,problem:'Order violates link dependency'});
   const permuted=copy(g);permuted.nodes.reverse();permuted.links.reverse();
   const p2=compile(permuted);counters.permutations++;
   if([...plan.paths].sort().join()!==[...p2.paths].sort().join())
    counters.violations.push({i,a,b,problem:'Node order changed reachability'});
  }
  report.seeds.push(counters);
 }
 const badPort=()=>{
  const a=copy(original.g);a.groups[0].portSerial='secret-invalid';
  const firstCompile=!!compile(a);
  const h=a.groups[0]; const port=addPublish42(h,'in',h.members[1],'Pitch','QA');
  let error;try{compile(a)}catch(e){error=e.message}
  return {firstCompile,port,error};
 };
 report.isolatedChecks.push({name:'Invalid portSerial accepted by compiler',...badPort()});
 for(const layers of [2,4,6,8,9]){
  const nodes=[node('addCents','base')];const links=[];
  for(let i=0;i<layers;i++){
   nodes.push(node('addCents','n'+i));
   for(const port of ['A','B'])links.push(link(i?'n'+(i-1):'base','n'+i,port));
  }
  nodes.push(node('transpose','tp'),node('noteMode','nt'));
  links.push(link('n'+(layers-1),'tp','Interval'),link('tp','nt','Pitch'));
  g=data('Shared upstream',nodes,links);plan=compile(g);
  const old=copy(g),durations=[];
  for(let i=0;i<4;i++){const next=compile(g),t=performance.now();installGraph(next,old,false);durations.push(performance.now()-t);}
  report.installMilliseconds.push({layers,nodes:nodes.length,links:links.length,durations});
 }
 }finally{({g,plan,selected,uid}=original);render(true);}
 return report;
});
write('EVIDENCE/state.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
