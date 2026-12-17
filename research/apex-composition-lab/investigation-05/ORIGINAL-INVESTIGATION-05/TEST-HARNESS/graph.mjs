import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
try {
const result=await p.evaluate(()=>{
 const original={g,plan,selected,uid};
 const catalog=kinds.map(k=>{
  const n=node(k,'probe');
  const categories={
    inputs:['constantHz','constantRatio','slipTest','ignition','roots','keys',...pedals],
    control:['firing','transpose','octave','noteMode','pressureCurve','ratioProduct','reedFill','absoluteSlip','map',...centsMath,'scale','rate','edge','coupling'],
    sound:sounds,
    processing:['cabin','filter','pan','gain','mix','out']
  };
  const category=Object.keys(categories).find(key=>categories[key].includes(k));
  const dependencies={
    motor:['vehicle','engine worklet','selected engine recording or generated fixture'],
    ignition:['vehicle mode'], coupling:['historical two-register control law'],
    foundation:['Reeds input','sustain bank'],extension:['Reeds input','sustain bank'],
    cabin:['audio rack','vehicle camera/state'],voice:['selected sample or generated voice'],
    roots:['local or generated sustain bank'],reedSample:['resolved sustain bank','Web Audio register player'],
    noteMode:['per-node retained note'],rate:['previous input and control timestamp'],
    edge:['previous threshold state and cooldown'],keys:['pad state']
  };
  return {kind:k,name:spec[k][0],description:nodeDescription(k),icon:spec[k][3],category,
   visiblePalette:Boolean(category),rootOnly:k==='out'||k==='motor'||pedals.includes(k),
   singleInstance:k==='out'||k==='motor'||pedals.includes(k),
   runtimeDependencies:dependencies[k] || (pedals.includes(k)?['vehicle telemetry or test override']:out(n)==='Audio'?['Web Audio rack']:[]),
   targetClass:out(n)==='Audio'?'audio':out(n)==='Master'?'master':out(n)==='Roots'?'resource':'control',
   vehicleSource:['motor','ignition',...pedals].includes(k),
   inputs:Object.entries(ins(n)).map(([port,unit])=>({port,unit,suggested:socketRange(n,port,'suggested'),permitted:socketRange(n,port,'permitted'), ...(prototypeSpecs[k]?{displayedDefault:inputPolicy42(n,port)}:{})})),
   outputs:outputs42(n).map(port=>({port,label:titlePort42(n,port),unit:out(n)})),
   defaults:n.p,parameterLimits:Object.fromEntries(Object.keys(n.p).filter(key=>limits[key]).map(key=>[key,limits[key]]))};
 });
 const rows=[], findings=[], benchmarks=[];
 const test=(label,fn)=>{try {findings.push({label,...fn()})}catch(e){findings.push({label,error:e.message})}};
 const make=(nodes,links=[])=>graph('I05 diagnostic',nodes,links);
 try {
 for(const source of catalog) for(const destination of catalog)
  for(const output of source.outputs) for(const input of destination.inputs){
   const a=node(source.kind,'aa'),b=node(destination.kind,'bb');
   g=make([a,b]); let start;
   try{plan=compile(g)}catch(e){start=e.message}
   let rule,execution,links;
   if(!start){
    try{rule=connectionRule42(a,b,output.port,input.port)}catch(e){rule=e.message}
    const result=candidate42(()=>wireCandidate42(a.id,b.id,input.port,output.port));
    execution=result.error||result.kind;
    links=result.g?.links.length;
   }
   rows.push({source:source.kind,output:output.port,sourceUnit:output.unit,destination:destination.kind,
    input:input.port,destinationUnit:input.unit,rule,execution,links,setupError:start});
  }
  const computeGraph=(nodes,links)=>{
   g=make(nodes,links); plan=compile(g); compute(100); return g.nodes.map(({id})=>[id,values.get(id)??null]);
  };
  test('Map bypass with valid input',()=>({result:computeGraph([node('constantRatio','aa',{value:.5}),
   node('map','bb',{min:0,max:1,lo:100,hi:200,bypass:true}),node('osc','cc')],
   [link('aa','bb','Value'),link('bb','cc','Pitch')])}));
  test('Firing Hz and octave dual output',()=>{
   const result=computeGraph([node('rpm','aa',{test:3000}),node('firing','bb'),
    node('octave','cc'),node('transpose','dd',{interval:1200})],
    [link('aa','bb','RPM'),link('bb','cc','Pitch'),link('cc','dd','Pitch','unfolded')]);
   return {result,unfolded:values.get('cc/unfolded')};
  });
  test('Muted control source still drives consumer',()=>{let muted=node('constantHz','aa',{hz:440});muted.mute=true;
   return {result:computeGraph([muted,node('osc','bb')],[link('aa','bb','Pitch')])};
  });
  test('Unfolded output of octave feeds Map auto-range',()=>{
   g=make([node('octave','aa'),node('map','bb')]); plan=compile(g);
   const v=candidate42(()=>wireCandidate42('aa','bb','Value','unfolded'));
   return {result:v.error||v.g.nodes[1].p};
  });
  for (const size of [10,25,50,96,97]){
   g=make(Array.from({length:size},(_,i)=>node('gain','t'+i)),Array.from({length:size-1},(_,i)=>link('t'+i,'t'+(i+1),'In')));
   const times=[];let error;
   for(let i=0;i<60;i++){let t=performance.now();try{compile(g)}catch(e){error=e.message;break}times.push(performance.now()-t)}
   benchmarks.push({size,links:size-1,error,times});
  }
 } finally {({g,plan,selected,uid}=original); compute();}
 return {catalog,rows,findings,benchmarks};
});
const col=Object.keys(result.rows[0]);
const csv=(r)=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',');
write('COMPATIBILITY-MATRIX.csv',[csv(col),...result.rows.map(r=>csv(col.map(k=>r[k])))].join('\n')+'\n');
write('NODE-CATALOG.json',JSON.stringify(result.catalog,null,2));
write('EVIDENCE/graph.json',JSON.stringify({findings:result.findings,benchmarks:result.benchmarks},null,2));
console.log(result.findings);
console.log(result.rows.reduce((a,r)=>{const k=r.setupError?'invalid fixture':r.execution==='direct'?'direct':r.execution==='adapter'?'adapter':'rejected';a[k]=(a[k]||0)+1;return a},{}));
} finally {await browser.close();}
