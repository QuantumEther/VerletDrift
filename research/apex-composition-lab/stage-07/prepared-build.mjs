// A session-only Studio trial. Cache pure scalar reads within one synchronous control pass.
export function preparedStudioRuntime(source, edit) {
  const replace = (before, after) => { source = edit(source, before, after); };
  replace("    function numeric(source,snap){", `    const pureControls=new Set(['rpm','torque','load','throttle','speed','foundation','map','curve','magnitude','editableTable','collection','collectionValue']);
    let preparedEnabled=false,capturePerformance=false,activeControlPass=null;
    const controlMemo=new Map();
    function prepareControlReads(candidate){
      const safe=new Map(),sources=new Map();
      for(const edge of candidate.links){
        if(edge.muted||!['control','collection'].includes(edge.type))continue;
        if(!sources.has(edge.target))sources.set(edge.target,[]);
        sources.get(edge.target).push(edge.source);
      }
      function pure(id){
        if(safe.has(id))return safe.get(id);
        const node=candidate.nodes.get(id);
        if(!node||!pureControls.has(node.kind)){safe.set(id,false);return false;}
        const result=(sources.get(id)??[]).every(pure);
        safe.set(id,result);
        return result;
      }
      for(const id of candidate.nodes.keys())pure(id);
      return safe;
    }
    let pureReads=prepareControlReads(graph);
    const controlStats={passes:0,reads:0,hits:0,totalMs:0,maxMs:0,prepareMs:0};
    const controlCost=new Map();
    function controlPass(usePlan,profile,run){
      if(activeControlPass||(!usePlan&&!profile))return run();
      activeControlPass={usePlan,profile};
      const start=profile?performance.now():0;
      try{return run();}
      finally{
        if(profile){
          const elapsed=performance.now()-start;
          controlStats.passes++;
          controlStats.totalMs+=elapsed;
          controlStats.maxMs=Math.max(controlStats.maxMs,elapsed);
        }
        activeControlPass=null;
        controlMemo.clear();
      }
    }
    function numeric(source,snap){
      const pass=activeControlPass;
      if(!pass)return numericUncached(source,snap);
      if(pass.profile)controlStats.reads++;
      const cache=pass.usePlan&&pureReads.get(source);
      if(cache&&controlMemo.has(source)){
        if(pass.profile)controlStats.hits++;
        return controlMemo.get(source);
      }
      // Aggregate optional profiler costs; recursive reads make parent timings inclusive.
      const start=pass.profile?performance.now():0;
      const value=numericUncached(source,snap);
      if(cache)controlMemo.set(source,value);
      if(pass.profile&&graph.nodes.has(source)){
        let row=controlCost.get(source);
        if(!row){row={id:source,calls:0,inclusiveMs:0};controlCost.set(source,row);}
        row.calls++;
        row.inclusiveMs+=performance.now()-start;
      }
      return value;
    }
    function numericUncached(source,snap){`);
  replace("      audio?.update(graph,(n,key)=>param(n,key,state));",
    "      if(audio)controlPass(preparedEnabled,capturePerformance,()=>audio.update(graph,(n,key)=>param(n,key,state)));");
  replace("      const previous=graph;\n      graph=prepared;", `      const previous=graph;
      const start=capturePerformance?performance.now():0;
      const nextPure=prepareControlReads(prepared);
      if(capturePerformance)controlStats.prepareMs=performance.now()-start;
      pureReads=nextPure;
      for(const id of controlCost.keys())if(!prepared.nodes.has(id))controlCost.delete(id);
      graph=prepared;`);
  replace("      const top=row();\n      ui.name=", `      const top=row();
      const trial=element('details',undefined,{id:'phase4Prepared'});
      const memo=element('input',undefined,{type:'checkbox',onchange:()=>{preparedEnabled=memo.checked;}});
      const profile=element('input',undefined,{type:'checkbox',onchange:()=>{capturePerformance=trial.open&&profile.checked;}});
      const result=element('pre','No measurements yet',{id:'phase4PreparedResult'});
      const reset=button('Reset measurements',()=>{
        for(const key of Object.keys(controlStats))controlStats[key]=0;
        controlCost.clear();
        result.textContent='No measurements yet';
      });
      const refresh=button('Read sampled totals',()=>{
        const rows=[...controlCost.values()].sort((a,b)=>b.inclusiveMs-a.inclusiveMs).slice(0,5);
        result.textContent=JSON.stringify({domain:'Studio control · synchronous pass',pureSources:[...pureReads.values()].filter(Boolean).length,
          ...controlStats,inputJournal:window.apexInputEvents?.diagnostics?.(),slowestInclusive:rows},null,2);
      });
      trial.ontoggle=()=>{capturePerformance=trial.open&&profile.checked;};
      trial.append(element('summary','Prepared reads trial'),labeled('Reuse pure reads within an audio-control pass',memo),
        labeled('Profile control passes',profile),refresh,reset,result);
      tools.append(trial);
      ui.name=`);
  replace("      motionAudio:()=>audio,", `      motionAudio:()=>audio,
      compareControlReads(ids,repeats=100){
        const length=Math.min(120,ids.length);
        const iterations=Math.max(1,Math.min(500,Math.trunc(repeats)));
        if(!Number.isFinite(iterations))throw Error('Choose a finite repetition count');
        const state=host.snapshot();
        const passesPerBatch=4;
        const measure=(planned)=>{
          const times=[],values=[];
          for(let step=0;step<iterations;step++){
            const start=performance.now();
            for(let pass=0;pass<passesPerBatch;pass++)controlPass(planned,false,()=>{
              for(let index=0;index<length;index++)values[index]=numeric(ids[index],state);
            });
            times.push((performance.now()-start)*1000/passesPerBatch);
          }
          times.sort((a,b)=>a-b);
          const p=q=>times[Math.min(times.length-1,Math.floor(times.length*q))];
          return {values,median:p(.5),p95:p(.95),p99:p(.99),max:times.at(-1)};
        };
        return {evaluations:iterations*passesPerBatch,passesPerBatch,reads:length,baseline:measure(false),prepared:measure(true)};
      },`);
  return source;
}
