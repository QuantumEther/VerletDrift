"use strict";
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const assert=require("node:assert/strict");

const context=vm.createContext({});
for(const name of ["execution-fixtures.js","modal-plan.js"]){
  vm.runInContext(fs.readFileSync(path.join(__dirname,name),"utf8"),context,{filename:name});
}
const {ModalStudy,ModalGraph,ApexModalPlan}=context;
const optimized=Object.fromEntries(Object.entries(ModalGraph.graphs).map(([variant,graph])=>[variant,ApexModalPlan.prepare(graph,Object.keys(ModalStudy.defaults))]));
function check(variant,inputs){
  const expected=ModalStudy.evaluate(ModalGraph.graphs[variant],inputs);
  const actual=optimized[variant].evaluate(inputs);
  assert.deepEqual(actual,expected);
  return expected;
}
const defaults=ModalStudy.defaults;
const custom=[0,90.5,249,510,717,880,1030,1122];
const modes=[...ModalGraph.modes,
  ["custom","Custom",custom,[0,custom[1],custom[4],custom.at(-1)],[...custom,1200,...custom.slice(1).reverse(),0]]];
let v7=0,v6=0;
for(const [, ,scale,chord,phrase] of modes){
  for(const [pattern] of ModalGraph.patterns)
    for(const play of ["chord","scale","phrase","ensemble","rpm"])
      for(const rootMode of ["fixed","track","quant"]){
        const boundary=930+5570/scale.length;
        const rpms=[0,700,930,boundary-.00001,boundary,4401,6499.9,6500,10000];
        rpms.forEach((rpm,i)=>{
          check("v7",{
            ...defaults,scale,phrase,pattern,play,rootMode,rpm:rpm||930,running:rpm>0,
            cents:[...chord,i===6?2400:-1200],gains:[1,.37,1,.2,.8],glideMs:i%2?15:500,
            clock:20.25,age:[0,.125,.49,.5,1.75,2.5,3.25,21,120][i],dt:.03125,
            patternAge:[0,.125,.5,.75,1,2.5,3,78,253][i],patternSpeed:i%2?3:.25,patternDepth:i%2?0:1,
            throttle:i/8,expression:i%2===0,droneSolo:i===4,enabled:[true,i%2===0,true,i!==5,i!==1],
            sampleRate:i===6?8000:48000,register:i===6?2:i%2-1,timbre:v7++%2?"sine":"reed",
            ratio:i===6?8:4,fixedHz:i===0?55:220
          });
        });
      }
}
for(const [, , ,legacyCents] of ModalGraph.offsets){
  let priorRoot=null,priorHolding=false;
  for(let i=0;i<144;i++){
    const output=check("v6",{
      ...defaults,legacyCents,priorRoot,priorHolding,dt:i%3===0?.1:i%3===1?.03125:.02,
      isModal:i%4!==3,preserveModal:i%2===0,expression:true,suspended:i>=23&&i<=72,rpm:930+i*37,
      throttle:(i%20)/19,dynamic:i%15!==0,fold:i%11<5,resolveMs:i%14===0?80:350,
      detune:12.7,sharedHz:i===63?273:null,quantizedMidi:i===109?71:null
    });
    priorRoot=output.rootHz;priorHolding=output.holding;v6++;
  }
}
assert.equal(v7,29700);
assert.equal(v6,2448);
assert.throws(()=>ApexModalPlan.prepare({schema:"modal-study/1",output:{op:"unknown",args:[]}},[]),/unsupported/i);
const result={node:process.version,frames:{v6,v7},exact:true,boundary:"Compared the full previous 32,148 input grid against the pinned interpreter. This is numerical fixture equivalence, independent of audio scheduling."};
fs.writeFileSync(path.join(__dirname,"modal-plan-results.json"),JSON.stringify(result,null,2)+"\n");
console.log(result);
