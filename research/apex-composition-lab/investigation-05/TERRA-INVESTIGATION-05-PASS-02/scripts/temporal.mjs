import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const p=await fresh();
const result=await p.evaluate(()=>{
 const saved={g,plan},res=[];
 try{
 for(const mutate of ['none','position','unrelated','upstream','upstream metadata','downstream','wiring']){
  g=graph('Temporal experiment',[node('throttle','aa',{test:0}),node('rate','bb'),node('constantRatio','cc',{value:.2}),node('map','dd',{min:0,max:10,lo:0,hi:1})],[link('aa','bb','Input'),link('bb','dd','Value')]);
  plan=compile(g);const state=plan.ops.get('bb');state.step(0,100);state.step(.2,200);
  const old=copy(g);g=copy(g);
  if(mutate==='position')g.nodes[0].x+=20;
  if(mutate==='unrelated')g.nodes[2].p.value=.5;
  if(mutate==='upstream')g.nodes[0].p.test=.4;
  if(mutate==='upstream metadata')g.nodes[0].p.unused='decorative';
  if(mutate==='downstream')g.nodes[3].p.hi=.8;
  if(mutate==='wiring')g.links=g.links.filter(l=>l.b!=='bb');
  const next=compile(g);installGraph(next,old,false);
  const kept=plan.ops.get('bb')===state;
  res.push({mutate,kept,nextStep:plan.ops.get('bb').step(.3,300)??null});
 }
 }finally{({g,plan}=saved);render(true)}
 return res;
});
writeFileSync('evidence/temporal.json',JSON.stringify(result,null,2));await browser.close();
