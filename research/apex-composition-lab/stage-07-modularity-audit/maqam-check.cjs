/* Run against maqam-graph.json and the extracted source oracle. */
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const ctx = vm.createContext({console});
for(const name of ['maqam-engine','maqam-oracle']) {
  vm.runInContext(fs.readFileSync(name+'.js','utf8'),ctx,{filename:name+'.js'});
}
const {evaluate,defaults} = ctx.ModalStudy;
const oracle = ctx.ModalLegacy.capture();
const payload = JSON.parse(fs.readFileSync('maqam-graph.json','utf8'));
const graphs = JSON.parse(JSON.stringify(payload.graphs));
const stages = {
  v6:{frames:0,maxHz:0,maxCents:0,maxGain:0},
  v7:{frames:0,maxHz:0,maxCents:0,maxGain:0}
};
function compare(stage, expected, actual) {
  const stats = stages[stage];
  stats.frames++;
  function difference(a,b) {
    assert(Number.isFinite(a)&&Number.isFinite(b),JSON.stringify([a,b,stage]));
    stats.maxHz=Math.max(stats.maxHz,Math.abs(a-b));
    stats.maxCents=Math.max(stats.maxCents,Math.abs(1200*Math.log2(a/b)));
  }
  difference(expected.rootHz,actual.rootHz);
  if(stage==='v6') {
    assert.equal(expected.holding,actual.holding);
    stats.maxGain=Math.max(stats.maxGain,Math.abs(expected.bus-actual.bus));
  } else assert(Math.abs(expected.glideTau-actual.glideTau)<1e-12);
  for(const [i,e] of expected.voices.entries()) {
    const a = actual.voices[i];
    if(stage==='v7') difference(e.target,a.target);
    difference(e.frequency,a.frequency);
    stats.maxGain=Math.max(stats.maxGain,Math.abs(e.gain-a.gain));
  }
}
let trial=0;
const plays=['chord','scale','phrase','ensemble','rpm'];
const roots=['fixed','track','quant'];
const customScale = [0,90.5,249,510,717,880,1030,1122];
const modes=[...payload.modes,['custom','Custom',customScale,[0,customScale[1],customScale[4],customScale.at(-1)],[...customScale,1200,...customScale.slice(1).reverse(),0]]];
for (const [,label,scale,chord,phrase] of modes) {
  for (const [pattern] of payload.patterns) for (const play of plays) for (const rootMode of roots) {
    const rpmCases = [0,700,930,930+5570/scale.length-.00001,930+5570/scale.length,4401,6499.9,6500,10000];
    for(const [i,rpm] of rpmCases.entries()) {
      const x={
        ...defaults,scale,phrase,pattern,play,rootMode,rpm:rpm||930,running:rpm>0,
        cents:[...chord,i===6?2400:-1200],gains:[1,.37,1,.2,.8],glideMs:i%2?15:500,
        clock:20.25,age:[0,.125,.49,.5,1.75,2.5,3.25,21,120][i],dt:.03125,
        patternAge:[0,.125,.5,.75,1,2.5,3,78,253][i],patternSpeed:i%2?3:.25,patternDepth:i%2?0:1,
        throttle:i/8,expression:i%2===0,droneSolo:i===4,enabled:[true,i%2===0,true,i!==5,i!==1],
        sampleRate:i===6?8000:48000,register:i===6?2:i%2-1,timbre:trial++%2?'sine':'reed',
        ratio:i===6?8:4,fixedHz:i===0?55:220
      };
      try {compare('v7',oracle.v7(x),evaluate(graphs.v7,x));}
      catch(error){error.message+='\n'+[label,pattern,play,rootMode,i].join(', ');throw error;}
    }
  }
}
for(const [,label,,legacyCents] of payload.offsets) {
  let priorRoot=null,priorHolding=false;
  for(let i=0;i<144;i++) {
    const x = {
      ...defaults,legacyCents,priorRoot,priorHolding,dt:i%3===0?.1:i%3===1?.03125:.02,
      isModal:i%4!==3,preserveModal:i%2===0,expression:true,
      suspended:i>=23&&i<=72,rpm:930+i*37,throttle:(i%20)/19,dynamic:i%15!==0,fold:i%11<5,
      resolveMs:i%14===0?80:350,detune:12.7,sharedHz:i===63?273:null,quantizedMidi:i===109?71:null
    };
    const actual = evaluate(graphs.v6,x);
    try {compare('v6',oracle.v6(x),actual);}
    catch(error){error.message+='\n'+[label,i].join(', ');throw error;}
    priorRoot=actual.rootHz;priorHolding=actual.holding;
  }
}
for(const p of Object.values(stages)){
  assert(p.maxCents<1e-7,JSON.stringify(stages));
  assert(p.maxGain<1e-12,JSON.stringify(stages));
}

function timing(fn) {
  const times=[];
  for(let batch=0;batch<18;batch++) {
    const start=performance.now();
    for(let i=0;i<100;i++) fn(i);
    if(batch>=3)times.push((performance.now()-start)*10);
  }
  times.sort((a,b)=>a-b);
  return {medianUs:times[7],p93Us:times[13],samples:1500};
}
const v7Trial=i=>({...defaults,dt:.03125,play:'ensemble',rootMode:'quant',rpm:930+43*i,clock:10+i/23,age:i/23,patternAge:i/23,pattern:'evolve',running:true});
const bench={
  method:'Node in-process, instrumented original updates and interpreted research graph. 18 batches of 100 calls. Discard first three batches. Timings include fixture and tracing overhead.',
  v7Original:timing(i=>oracle.v7(v7Trial(i))),
  v7Graph:timing(i=>evaluate(graphs.v7,v7Trial(i))),
  v6Original:timing(i=>oracle.v6({...defaults,rpm:930+43*i})),
  v6Graph:timing(i=>evaluate(graphs.v6,{...defaults,rpm:930+43*i}))
};
const fields = {
  v7:{modes:modes.length,patterns:payload.patterns.length,plays:plays.length,rootModes:roots.length,rpmCases:9},
  v6:{modes:payload.offsets.length,framesPerMode:144}
};
fs.writeFileSync('maqam-results.json',JSON.stringify({
  boundary:'Original source functions with audio endpoint stubs. JSON graph evaluator uses separate generic math and list operations. Audio fixture is rendered separately.',
  node:process.version, observations:stages, coverage:fields, bench
},null,2)+'\n');
console.log({stages,bench});
