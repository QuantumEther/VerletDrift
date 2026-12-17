import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const p=await fresh();
const results=await p.evaluate(()=>{
 const old={g,plan,selected,uid},rows=[];
 const test=(label,fn)=>{try{rows.push({label,...fn()})}catch(e){rows.push({label,error:e.message})}};
 try{
  test('multiple default Map Range fanout types',()=>{
   g=graph('fanout',[node('constantRatio','aa',{value:.5}),node('map','bb'),node('osc','cc'),node('gain','dd')],
    [link('aa','bb','Value'),link('bb','cc','Pitch'),link('bb','dd','Level')]);
   try{compile(g);return {accepted:true}}catch(e){return {accepted:false,message:e.message}}
  });
  test('failed replacement at capacity is atomic',()=>{
   g=graph('capacity',Array.from({length:96},(_,i)=>node(i<2?'rpm':'osc','n'+i)),[]);
   // Use one rpm source and 95 oscillators, respecting source singleton.
   g.nodes[1]=node('osc','n1');g.links=[link('n0','n1','Pitch')];
   // existing link is deliberately invalid without a map: replace with source having correct Hz.
   g.nodes[0]=node('constantHz','n0');plan=compile(g);
   const before=JSON.stringify(g), ref=g;
   g.nodes[2]=node('rpm','n2',{test:3000});plan=compile(g); const stable=JSON.stringify(g);
   const candidate=candidate42(()=>wireCandidate42('n2','n1','Pitch','out'));
   return {error:candidate.error,unchanged:g===ref&&JSON.stringify(g)===stable,prior:g.links[0]};
  });
  test('equivalent manual versus automatic adapter',()=>{
   const make=()=>{g=graph('adapt',[node('rpm','aa',{test:3000}),node('osc','bb')],[]);plan=compile(g);};
   make();let auto=candidate42(()=>wireCandidate42('aa','bb','Pitch','out'));if(auto.error)return {candidateError:auto.error};g=auto.g;plan=compile(g);compute(100);const automatic=values.get('bb');
   make();plan=compile(g);const m=node('map','cc',{min:930,max:6500,lo:90,hi:740});g.nodes.push(m);g.links.push(link('aa','cc','Value'),link('cc','bb','Pitch'));plan=compile(g);compute(100);
   return {automatic,manual:values.get('bb'),difference:automatic-values.get('bb')};
  });
  test('parameter edits reset rate temporal history even for unused metadata',()=>{
   g=graph('rate',[node('throttle','aa',{test:0}),node('rate','bb')],[link('aa','bb','Input')]);plan=compile(g);
   let temporal=plan.ops.get('bb');temporal.step(0,100);temporal.step(.2,200);
   const previous=g;g=copy(g);g.nodes[0].p.unused='decorative';const next=compile(g);installGraph(next,previous,false);
   return {sameState:plan.ops.get('bb')===temporal};
  });
 }finally{({g,plan,selected,uid}=old);render(true)}
 return rows;
});
writeFileSync('evidence/metamorphic.json',JSON.stringify(results,null,2));await browser.close();
