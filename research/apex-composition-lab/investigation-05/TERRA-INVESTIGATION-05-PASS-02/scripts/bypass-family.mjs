import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const p=await fresh();
const rows=await p.evaluate(()=>{
 const old={g,plan},result=[];
 try{
 for(const [kind,inlet] of [['osc','Pitch'],['voice','Pitch'],['reedSample','Pitch'],['transpose','Pitch'],['octave','Pitch'],['noteMode','Pitch'],['filter','Cutoff'],['gain','Level'],['pan','Pan'],['engine','RPM'],['firing','RPM']]){
  for(const bypass of [false,true]){
   try{
    const source=node('constantRatio','aa',{value:.5}),map=node('map','bb',{min:0,max:1,lo:220,hi:440,bypass}),destination=node(kind,'cc');
    g=graph('Bypass study',[source,map,destination],[link('aa','bb','Value'),link('bb','cc',inlet)]);
    plan=compile(g);compute(100);result.push({kind,inlet,bypass,map:values.get('bb')??null,effective:values.get('cc')??null,local:destination.p});
   }catch(e){result.push({kind,inlet,bypass,error:e.message})}
  }
 }
 }finally{({g,plan}=old);compute()}
 return result;
});
writeFileSync('evidence/bypass-family.json',JSON.stringify(rows,null,2));await browser.close();
