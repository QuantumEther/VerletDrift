import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
const rows=await p.evaluate(()=>{
 const old={g,plan},r=[];
 try{
 for(const [kind,source,sourceParams,params] of [
  ['constantHz',null,null,{hz:1000}],
  ['transpose','constantHz',{hz:1000},{interval:1200}],
  ['octave','constantHz',{hz:900},{pivot:1000}],
  ['absoluteSlip','slipTest',{slip:.5},{}],
  ['pressureCurve','constantRatio',{value:1},{minimum:.2,maximum:.8,exponent:1}]
 ]){
  const n=node(kind,'target',params),nodes=[n],links=[];
  if(source){nodes.unshift(node(source,'source',sourceParams));links.push(link('source','target',kind==='absoluteSlip'||kind==='pressureCurve'?'Input':'Pitch'))}
  const map=node('map','mapped');nodes.push(map);links.push(link('target','mapped','Value'));
  const gain=node('gain','gain');nodes.push(gain);links.push(link('mapped','gain','Level'));
  g=graph('range',nodes,links);plan=compile(g);fitMapInput(map,n);compile(g);compute(100);
  r.push({kind,suggested:rangeOf(n),map:{min:map.p.min,max:map.p.max,lo:map.p.lo,hi:map.p.hi},sourceValue:values.get('target'),mapped:values.get('mapped')});
 }
 }finally{({g,plan}=old);compute()}
 return r;
});
write('evidence/range-family.json',JSON.stringify(rows,null,2));await browser.close();
