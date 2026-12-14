'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {performance} = require('node:perf_hooks');
const path = require('node:path');
const dir = __dirname;
const read = p => fs.readFileSync(path.join(dir,p),'utf8');
const write = (p,v) => fs.writeFileSync(path.join(dir,p),JSON.stringify(v,null,2)+'\n');
const stage = read('../stage-07/index.html');
const lines = stage.split('\n');
const get = (name,next) => {
  const a = lines.findIndex(line => line.startsWith('function '+name+'('));
  const b = lines.findIndex((line,index) => index>a && line.startsWith(next));
  assert(a>=0 && b>a);
  return lines.slice(a,b).join('\n');
};
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const context = vm.createContext({clamp});
vm.runInContext(`
 const STATE={}, params={};
 let clutch=1,clutchTorque=0,longAccel=0,brakeHeld=false,brakeKeys=false,shift=false,request=0;
 const COAST={buffer:null,src:{},blend:0,scale:1,g:{gain:{setTargetAtTime(v){request=v}}}};
 const AC={currentTime:0}, peakTorque=()=>1, wireRead=()=>params.level;
 const $=id=>({checked:id==='coastOn'&&params.enabled,firstElementChild:{style:{}}});
 ${get('coastSmooth','async function coastLoad')}
 ${get('coastUpdate','const LIB=')}
 const legacy=(input,prev)=>{
   const {dt,speed,throttle,enabled,signedTorque,engagement,
     signedAcceleration,brake,shifting,level,sourceScale}=input;
   Object.assign(STATE,{speed,throttle,gear:engagement?1:0,shifting});
   COAST.blend=prev; COAST.scale=sourceScale;
   clutch=1-engagement; clutchTorque=signedTorque;
   longAccel=signedAcceleration*Math.sign(speed);
   brakeHeld=brake; shift=shifting; params.enabled=enabled; params.level=level;
   coastUpdate(dt);
   const target=coastTarget(speed,throttle,enabled,signedTorque,engagement,longAccel*Math.sign(speed),brake,shifting);
   return {target,blend:COAST.blend,gain:request};
 };
`,context);
const legacy=vm.runInContext('legacy',context);

const preset={
  format:'apex-research-scalar-dag-v1',
  comment:'Research evaluator only. Contains proposed composable operations. Not a WIRE19 or Studio preset.',
  units:{speed:'m/s (signed)',throttle:'ratio',signedTorque:'clutch torque / peak torque',
    engagement:'ratio',signedAcceleration:'m/s² along direction of motion',dt:'seconds'},
  state:{blend:0},
  nodes:[
    ['absSpeed','abs','speed'],['kmh','multiply','absSpeed',3.6],['roll','smoothstep',.2,24,'kmh'],
    ['open','smoothstep',.025,.65,'throttle'],['closed','subtract',1,'open'],
    ['backTorque','multiply',-1,'signedTorque'],['backResponse','smoothstep',0,1,'backTorque'],
    ['engagedBack','multiply','engagement','backResponse'],
    ['pull','smoothstep',.05,2.5,'signedAcceleration'],['reverseAccel','multiply',-1,'signedAcceleration'],
    ['slowing','smoothstep',.1,3,'reverseAccel'],
    ['weightedClosed','multiply',.43,'closed'],['weightedBack','multiply',.13,'engagedBack'],
    ['weightedSlowing','multiply',.07,'slowing'],['weightedBrake','multiply',.05,'brake'],
    ['weightedPull','multiply',-.14,'pull'],['weightedShift','multiply',.04,'shifting'],
    ['weighted','sum',.32,'weightedClosed','weightedBack','weightedSlowing','weightedBrake','weightedPull','weightedShift'],
    ['shape','clamp','weighted',0,1],['activeTarget','multiply','roll','shape'],
    ['target','select','enabled','activeTarget',0],
    ['rising','greater','target','blend'],
    ['stationary','less','absSpeed',.5],['release','select','stationary',.16,.48],
    ['tau','select','rising',.38,'release'],
    ['pending','onePole','blend','target','dt','tau'],
    ['shouldZero','and',['equal','target',0],['less','pending',.0001]],
    ['nextBlend','select','shouldZero',0,'pending'],
    ['control','multiply','nextBlend','level'],['gain','multiply','control','sourceScale']
  ],
  outputs:{target:'target',blend:'nextBlend',gain:'gain'}
};
const ops={
  abs:Math.abs, multiply:(a,b)=>a*b, subtract:(a,b)=>a-b, clamp,
  smoothstep:(low,high,x)=>{const u=clamp((x-low)/(high-low),0,1);return u*u*(3-2*u)},
  sum:(...values)=>values.reduce((a,b)=>a+b,0), select:(on,a,b)=>on?a:b,
  greater:(a,b)=>a>b, less:(a,b)=>a<b, and:(a,b)=>a&&b, equal:(a,b)=>a===b,
  onePole:(previous,target,dt,tau)=>previous+(target-previous)*(1-Math.exp(-dt/tau))
};
function compile(patch) {
  if (patch.format !== 'apex-research-scalar-dag-v1') throw Error('Unknown research preset');
  const references=new Set([...Object.keys(patch.units),'enabled','level','sourceScale','brake','shifting','blend']);
  function resolve(arg) {
    if (typeof arg==='number' && Number.isFinite(arg)) return ()=>arg;
    if (Array.isArray(arg)) return operation(arg[0],arg.slice(1));
    if (references.has(arg)) return signal=>signal[arg];
    throw Error('Unknown operator argument '+arg);
  }
  function operation(name,args) {
    if (!Object.hasOwn(ops,name)) throw Error('Unknown operator '+name);
    const input=args.map(resolve);
    return signal=>ops[name](...input.map(readValue=>readValue(signal)));
  }
  const steps=patch.nodes.map(([id,name,...args])=>{
    if(references.has(id)) throw Error('Duplicate operator id '+id);
    const run=operation(name,args); references.add(id);
    return signal=>{signal[id]=run(signal)};
  });
  return (input,blend=patch.state.blend)=>{
    const signal={...input,signedAcceleration:input.speed===0?0:input.signedAcceleration,blend};
    for(const step of steps)step(signal);
    return Object.fromEntries(Object.entries(patch.outputs).map(([key,id])=>[key,signal[id]]));
  };
}
const proposed=compile(preset), restored=compile(JSON.parse(JSON.stringify(preset)));
function inputs(t,i){
  const forward=12*Math.max(0,Math.sin(Math.min(1,t/17)*Math.PI));
  const speed=t<20 ? forward : -Math.max(0,0.5+(t-20)*.14);
  const throttle=t<6?.75:t<10?.01:t<13?.65:t<18?.05:.33;
  const enabled=t<15||t>19;
  return {dt:[.005,.012,.03,.05][i%4],speed,throttle,enabled,
    signedTorque:t<10?-.88:.52,engagement:t<2?0:t<12?.9:.28,
    signedAcceleration:t<6?1.61:t<9?-.79:t<17?-3.81:.15,
    brake:t>11&&t<13,shifting:t>7&&t<8,level:t<8?.65:t<22?.24:.9,sourceScale:.75};
}
const samples=[];
let refState=0,testState=0,importState=0,t=0;
for (let i=0;i<1600;i++){
  const frame=inputs(t,i);
  const a=legacy(frame,refState),b=proposed(frame,testState),c=restored(frame,importState);
  assert.deepEqual(b,c,'graph serialization round-trip');
  refState=a.blend;testState=b.blend;importState=c.blend;
  samples.push({...frame,t,original:a,reconstructed:b});t+=frame.dt;
}
const stats=key=>{
  const eps=samples.map(s=>s.original[key]-s.reconstructed[key]);
  return {peak:Math.max(...eps.map(Math.abs)),rms:Math.sqrt(eps.reduce((a,e)=>a+e*e,0)/eps.length)};
};
const accuracy=Object.fromEntries(['target','blend','gain'].map(key=>[key,stats(key)]));
const tolerance=1e-12;
assert(Object.values(accuracy).every(x=>x.peak<=tolerance));
const defaults=inputs(0,0);
const boundaries={stationary:{speed:0},off:{speed:15,enabled:false},
  reverse:{speed:-2.5},minimumRoll:{speed:.2/3.6},fullRoll:{speed:24/3.6},
  brakeShift:{speed:12,brake:true,shifting:true},stopTail:{speed:0,enabled:false,dt:.05}};
for(const [id,overrides] of Object.entries(boundaries)){
  const frame={...defaults,...overrides};
  const prior=id==='stopTail'?.000105:0;
  const a=legacy(frame,prior),b=proposed(frame,prior);
  assert(Object.keys(a).every(key=>Math.abs(a[key]-b[key])<=tolerance),id);
}
const bench=fn=>{
  const repeats=25,ms=[];
  for(let j=0;j<repeats+3;j++){
    let blend=0;const begin=performance.now();
    for (const sample of samples)blend=fn(sample,blend).blend;
    if(j>=3)ms.push((performance.now()-begin)*1000/samples.length);
    assert(Number.isFinite(blend));
  }
  ms.sort((a,b)=>a-b);
  return {medianUsPerFrame:ms[12],p95UsPerFrame:ms[23],passes:repeats};
};
write('coast-experimental-preset.json',preset);
const results={implementation:'legacy functions extracted into vm with playback/dependency stubs vs isolated generic DAG',
  scope:'Scalar blend and requested gain before AudioParam automation; no engine audio or coasting recordings used.',
  sampleCount:samples.length,simulatedDurationS:t,tolerance,accuracy,boundaries:Object.keys(boundaries),
  profile:{unit:'microseconds per frame',node:process.version,legacyControlWithStubs:bench(legacy),proposedDag:bench(proposed),
    caution:'Only local kernel workload, including wrapper overhead. No CPU/GC/audio-thread or production overhead inference.'},
  samples:samples.filter((_,i)=>i%4===0)};
write('coast-results.json',results);
fs.writeFileSync(path.join(dir,'coast-data.js'),'window.coastResults = '+JSON.stringify(results)+';\n');
console.log(JSON.stringify({...results,samples:undefined},null,2));
