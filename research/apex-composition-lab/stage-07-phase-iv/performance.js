((root)=>{
  'use strict';
  const cadences=Object.freeze([60,120,144,240,'irregular']);
  const clockPlan=[4.17,16.67,8.33,38,5.4,6.94,15,27];
  function percentiles(times){
    const sorted=times.slice().sort((a,b)=>a-b);
    const at=f=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*f))];
    return {median:at(.5),p95:at(.95),p99:at(.99),max:sorted.at(-1)};
  }
  function nearestScan(rows,x){
    let best=0;
    for(let k=1;k<rows.length;k++)if(Math.abs(rows[k]-x)<Math.abs(rows[best]-x))best=k;
    return best;
  }
  function nearestSorted(rows,x){
    let lo=0, hi=rows.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(rows[mid]<x)lo=mid+1;else hi=mid;}
    if(lo===0)return 0;
    if(lo===rows.length)return lo-1;
    return Math.abs(rows[lo-1]-x)<=Math.abs(rows[lo]-x)?lo-1:lo;
  }
  function benchmark({ cadence=120, nodes=100, instruments=4, length=32, ticks=300, monitor=false, edits=false }={}){
    if(!cadences.includes(cadence)||![10,50,100,250,500,1000].includes(nodes)||
       ![1,2,4,8].includes(instruments)||![8,32,128].includes(length)||
       !Number.isInteger(ticks)||ticks<80||ticks>1000)throw Error('Choose a bounded benchmark configuration');
    const kernel=root.ApexExecution;
    const tables=Array.from({length:instruments},(_,i)=>Float64Array.from({length},(_,k)=>45+k*2.5+i*.1));
    const samples=new Float64Array(ticks+180),intervals=new Float64Array(samples.length);
    let elapsed=0;
    for(let i=0;i<samples.length;i++){
      const dt=cadence==='irregular'?clockPlan[i%clockPlan.length]:1000/cadence;
      intervals[i]=dt;
      elapsed+=dt;
      samples[i]=.5+.49*Math.sin(elapsed*.005);
    }
    const candidate=()=>Array.from({length:instruments},(_,i)=>kernel.makeGraph(nodes,
      ['repeated','conditional','fan','constants'][i%4]));
    const runs=[];
    let baseline=null;
    for(const strategy of ['interpreted','prepared','optimized']){
      let graph=candidate();
      const make=()=>strategy==='interpreted'?null:graph.map(g=>kernel.prepare(g,strategy==='optimized'));
      const startSetup=performance.now();
      let plans=make();
      const setupMs=performance.now()-startSetup;
      const memory=()=>performance.memory?.usedJSHeapSize??null;
      const heapStart=memory(),times=[],editTimes=[],values=new Float64Array(ticks);
      const ring=new Float64Array(256);
      let ringIndex=0,over=0,maxError=0;
      function update(k){
        let value=0;
        for(let i=0;i<instruments;i++){
          const input=samples[k];
          const target=input*300;
          const selected=strategy==='interpreted'?nearestScan(tables[i],target):nearestSorted(tables[i],target);
          value+=(plans?plans[i].evaluate(input):kernel.interpret(graph[i],input))*(1+selected/length);
        }
        if(monitor)ring[(ringIndex++)%ring.length]=value;
        return value;
      }
      for(let i=0;i<180;i++)update(i);
      for(let i=0;i<ticks;i++){
        const frame=i+180;
        const start=performance.now();
        if(edits&&i>0&&i%41===0){
          const editStart=performance.now();
          graph=candidate();
          graph[0].nodes[0].args[1]=.4+(i%7)*.02;
          plans=make();
          editTimes.push((performance.now()-editStart)*1000);
        }
        values[i]=update(frame);
        const cost=(performance.now()-start)*1000;
        times.push(cost);
        if(cost>intervals[frame]*1000)over++;
      }
      if(!baseline)baseline=values;
      else for(let i=0;i<ticks;i++)maxError=Math.max(maxError,Math.abs(values[i]-baseline[i]));
      if(maxError>1e-12)throw Error('A prepared plan diverged from its reference');
      const heapEnd=memory();
      runs.push({strategy,setupMs,...percentiles(times),edit:editTimes.length?percentiles(editTimes):null,
        budgetOverruns:over,maxError,retainedPlanArrays:plans?.reduce((total,plan)=>total+plan.stats.storageBytes,0)??0,
        monitoredSamples:monitor?Math.min(ringIndex,ring.length):0,
        observedHeapDelta:heapEnd===null||heapStart===null?null:heapEnd-heapStart});
    }
    return { cadence,nodes,instruments,length,ticks,monitor,edits,clock:'virtual input cadence; measured synchronous CPU work',
      userAgent:navigator.userAgent,threads:navigator.hardwareConcurrency,runs };
  }
  root.ApexPhase4Performance={cadences,benchmark};
})(globalThis);
