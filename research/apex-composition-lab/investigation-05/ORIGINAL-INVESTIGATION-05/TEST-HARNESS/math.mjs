import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
try {
const result=await p.evaluate(()=>{
 const original={g,plan}, rows=[];
 const check=(section,input,want,have)=>{
  const pass=want===undefined?have===undefined:Number.isFinite(have)&&Math.abs(want-have)<=1e-10*Math.max(1,Math.abs(want));
  rows.push({section,input,want:want??null,have:have??null,pass});
 };
 const evalCase=(target,entries,props={})=>{
  const n=node(target,'target',props);
  const links=Object.entries(entries).map(([port,[kind,parameters]],i)=>link('s'+i,'target',port));
  const sources=Object.values(entries).map(([kind,parameters],i)=>node(kind,'s'+i,parameters));
  g=graph('Math independent vectors',[...sources,n],links);plan=compile(g);compute(100);
  return values.get(n.id);
 };
 try{
 const endpoints=[
  [0,1,100,200,[-.5,0,.25,1,1.5],[100,100,125,200,200]],
  [1,0,100,200,[-.5,0,.25,1,1.5],[200,200,175,100,100]],
  [0,1,200,100,[-.5,0,.25,1,1.5],[200,200,175,100,100]],
  [-10,10,-10,10,[-99,-10,0,5,99],[-10,-10,0,5,10]]
 ];
 for(const [fromLow,fromHigh,toLow,toHigh,inputs,expected] of endpoints) inputs.forEach((value,i)=>{
  const spec={fromLow,fromHigh,toLow,toHigh};check('Range mapping',{...spec,value},expected[i],wireMapValue(spec,value));
 });
 for(const x of [0,.001,.04,.25,.5,.81,1]){
  check('Pressure sqrt',x,.24+.76*Math.sqrt(x),evalCase('pressureCurve',{Input:['constantRatio',{value:x}]}));
  check('Ratio trim',x,.25*x,evalCase('ratioProduct',{A:['constantRatio',{value:x}]},{b:.5,gain:.5}));
  check('Pressure bypass',x,1,evalCase('pressureCurve',{Input:['constantRatio',{value:x}]},{bypass:true}));
 }
 for(const [hz,folded] of [[49,196],[98,196],[195,390],[196,196],[391,391],[392,196],[784,196],[880,220]]){
  check('Octave fold boundaries',hz,folded,evalCase('octave',{Pitch:['constantHz',{hz}]}));
  check('Octave unfolded',hz,hz,values.get('target/unfolded'));
 }
 for(const [cents,frequency] of [[-1200,220],[-700,293.6647679174076],[0,440],[700,659.2551138257398],[1200,880],[2400,1760]]){
  check('Equal temperament from A4',cents,frequency,evalCase('transpose',{Pitch:['constantHz',{hz:440}]},{interval:cents}));
 }
 for(const rpm of [0,930,1800,3000,6000,6500]){
  check('Firing frequency, fixed 4 cylinders and harmonic 4',rpm,rpm?rpm/7.5:undefined,evalCase('firing',{RPM:['rpm',{test:rpm}]}));
  check('Firing frequency, vehicle stopped gate',rpm,undefined,evalCase('firing',{RPM:['rpm',{test:rpm}],Enable:['ignition',{}]}));
 }
 for(const x of [-1,-.5,0,.75,1]){
  check('Slip magnitude',x,Math.abs(x),evalCase('absoluteSlip',{Input:['slipTest',{slip:x}]}));
 }
 const rejections=[];
 for(const n of [node('map','test',{min:1,max:1}),node('constantHz','test',{hz:NaN}),node('pressureCurve','test',{exponent:4.01}),node('firing','test',{cylinders:4.5})]){
  try{compile(graph('Invalid parameter',[n],[]));rejections.push({kind:n.k,rejected:false})}
  catch(e){rejections.push({kind:n.k,rejected:true,message:e.message})}
 }
 return {rows,rejections};
 }finally{({g,plan}=original)}
});
write('EVIDENCE/math.json',JSON.stringify(result,null,2));
console.log(result.rows.length,result.rows.filter(r=>!r.pass));
}finally{await browser.close();}
