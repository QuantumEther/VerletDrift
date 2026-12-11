'use strict';
const assert=require('node:assert/strict');
require('./quantities.js');
const q=globalThis.ApexQuantities;
const {sampleDerivative:sample}=q;
const state={};
assert.equal(sample(state,.5,0),undefined);
assert.equal(sample(state,.2,.01),0);
assert.equal(sample(state,.3,0),0);
assert.equal(sample(state,.3,-1),0);
assert.equal(sample(state,.3,Infinity),0);
assert(Math.abs(sample(state,.1,.02)+5)<1e-12);
assert.equal(sample(state,.8,.25),(.8-.1)/.25);
assert.equal(sample(state,.2,.25001),0);
for(const missing of [undefined,NaN,Infinity]){
  assert.equal(sample(state,missing,.02),undefined);
  assert.equal(sample(state,.8,.02),0);
}
assert.equal(sample(state,-.8,Number.MIN_VALUE),undefined);
assert.equal(sample(state,-.8,.03),0);
assert.equal(q.perSecond(q.dimensions.time),'1');
assert.equal(q.perSecond(q.dimensions.speed),q.dimensions.acceleration);
const throttle=q.derivativePort('throttle-ratio'),pp=q.derivativePort('throttle-percent');
assert.equal(q.classify(throttle,pp).scale,100);
assert.equal(q.classify(throttle,q.port({unit:'Hz'})).compatibility,'unknown');
assert.equal(q.classify(throttle,q.port({unit:'rpm'})).compatibility,'semantic');
assert.equal(q.classify(throttle,q.derivativePort('rpm')).compatibility,'dimension');

// Pulse is a unit step held for duration; control input is read as the
// current demand at a frame boundary, exactly as in the host.
function gesture(duration,hz,phase,gradual=false){
  let throttle=0,max=-Infinity,min=Infinity,bridgeMax=0,bridgeMin=0,lastRead=-Infinity,raw=0;
  const state={};
  const elapsed=1/hz,dt=Math.min(.05,elapsed);
  for(let frame=-1;frame*elapsed<duration+.8;frame++){
    const ts=frame*elapsed-phase;
    const inPulse=ts>=0&&ts<duration;
    const demand=inPulse?(gradual?Math.max(0,1-Math.abs(2*ts/duration-1)):1):0;
    if(demand>0)raw++;
    throttle+=(demand-throttle)*(1-Math.exp(-dt/(demand>throttle?.045:.025)));
    const rate=sample(state,throttle,elapsed);
    max=Math.max(max,rate);min=Math.min(min,rate);
    if(frame*elapsed-lastRead+1e-12>=.032){
      lastRead=frame*elapsed;
      bridgeMax=Math.max(bridgeMax,rate);bridgeMin=Math.min(bridgeMin,rate);
    }
  }
  return {raw,max,min,bridgeMax,bridgeMin};
}
const range=(values,key)=>{
  const sorted=values.map(v=>v[key]).sort((a,b)=>a-b);
  return [sorted[0],sorted[Math.floor(sorted.length/2)],sorted.at(-1)].map(x=>Number(x.toFixed(4)));
};
const measurements=[];
const phases=100;
for(const shape of ['pulse','triangle']){
  for(const hz of [30,60,120]){
    for(const milliseconds of [20,50,100,200,500]){
      const results=Array.from({length:phases},(_,i)=>gesture(milliseconds/1000,hz,(i+.5)/phases/hz,shape==='triangle'));
      const detected=results.filter(v=>v.raw>0&&v.max>0&&v.min<0).length;
      assert.equal(detected,milliseconds===20&&hz===30?60:phases);
      measurements.push({shape,hz,milliseconds,detected,positive:range(results,'max'),negative:range(results,'min'),
        studioPositive:range(results,'bridgeMax'),studioNegative:range(results,'bridgeMin')});
    }
  }
}
console.log(JSON.stringify({phases,units:'ratio/s',peakStatistics:['min','median','max'],measurements},null,2));
