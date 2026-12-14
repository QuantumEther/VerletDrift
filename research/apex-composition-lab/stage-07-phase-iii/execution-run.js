((root)=>{
  "use strict";
  const counts=[10,50,100,250,500,1000];
  function modalFixtures(variant){
    return Array.from({length:64},(_,i)=>({
      ...root.ModalStudy.defaults,rpm:variant==="v7"&&i%7===0?930:930+83*i,
      dt:[.03125,.048,.083][i%3],throttle:(i%17)/16,clock:10+i/23,age:i/23,patternAge:i/23,
      play:["ensemble","rpm","scale","phrase","chord"][i%5],rootMode:["fixed","track","quant"][i%3],
      pattern:root.ModalGraph.patterns[i%root.ModalGraph.patterns.length][0],
      running:i%7!==0,expression:true,droneSolo:i%13===0,
      priorRoot:variant==="v6"?220+i/7:null,priorHolding:i%11===0,
      suspended:i%4===0,register:i%3-1,timbre:i%2===0?"reed":"sine",
      fold:i%4!==0,fixedHz:i%7===0?55:220
    }));
  }
  function maxDifference(wanted,actual){
    if(typeof wanted==="number"&&typeof actual==="number"){
      if(!Number.isFinite(wanted)||!Number.isFinite(actual))throw Error("Nonfinite fixture result");
      return Math.abs(wanted-actual);
    }
    if(wanted&&actual&&typeof wanted==="object"&&typeof actual==="object"){
      if(Object.keys(wanted).length!==Object.keys(actual).length)throw Error("Different result shape");
      return Math.max(0,...Object.keys(wanted).map(key=>maxDifference(wanted[key],actual[key])));
    }
    if(wanted!==actual)throw Error("Different output values");
    return 0;
  }
  function runModal(variant,settings={}){
    const graph=root.ModalGraph.graphs[variant],oracle=root.ModalLegacy.capture();
    const inputs=modalFixtures(variant);
    const keys=Object.keys(root.ModalStudy.defaults);
    let started=performance.now();
    const plan=root.ApexModalPlan.prepare(graph,keys,{fold:false});
    const preparationUs=(performance.now()-started)*1000;
    started=performance.now();
    const folded=root.ApexModalPlan.prepare(graph,keys,{fold:true});
    const optimizationUs=(performance.now()-started)*1000;
    const score=value=>value.rootHz+value.voices.reduce((sum,v)=>sum+v.frequency+v.gain,0);
    let exactError=0, sourceError=0;
    for(const input of inputs){
      const wanted=root.ModalStudy.evaluate(graph,input);
      const original=oracle[variant](input);
      const fields={...wanted};
      if(variant==="v7")delete fields.notes;
      sourceError=Math.max(sourceError,maxDifference(fields,original));
      exactError=Math.max(exactError,maxDifference(wanted,plan.evaluate(input)),maxDifference(wanted,folded.evaluate(input)));
    }
    if(sourceError>1e-8)throw Error("Fixture disagrees with the source oracle: "+sourceError);
    if(exactError!==0)throw Error("Modal compiler changed output");
    // The source oracle does not expose V7 note list in the same shape. Measure it independently.
    const run=method=>root.ApexExecution.measure(input=>score(method(input)),inputs,settings);
    return {
      variant, fixtures:inputs.length, syntaxNodes:folded.nodes, slots:folded.slots, constantsFolded:folded.folded,
      preparationUs,optimizationUs,exactError,sourceError,
      sourceOracle:run(input=>oracle[variant](input)),
      interpreted:run(input=>root.ModalStudy.evaluate(graph,input)),
      prepared:run(plan.evaluate),optimized:run(folded.evaluate),
      timerHarness:root.ApexExecution.measure(input=>input.rpm,inputs,settings)
    };
  }
  root.ApexBenchmark={counts,runModal};
})(globalThis);
