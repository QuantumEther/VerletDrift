(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  let results;
  document.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const submit=event.submitter;
    const cadence=get('cadence').value;
    const config={cadence:cadence==='irregular'?cadence:Number(cadence),nodes:Number(get('nodes').value),
      instruments:Number(get('instruments').value),length:Number(get('length').value),
      monitor:get('monitor').checked,edits:get('edits').checked};
    get('status').textContent='Measuring…';
    submit.disabled=true;
    setTimeout(()=>{
      try{
        results=window.ApexPhase4Performance.benchmark(config);
        const body=document.querySelector('tbody');
        body.replaceChildren();
        for(const row of results.runs){
          const line=body.insertRow();
          for(const value of [row.strategy,row.setupMs,row.median,row.p95,row.p99,row.max,row.budgetOverruns,row.maxError]){
            line.insertCell().textContent=typeof value==='number'?Number(value.toPrecision(5)):value;
          }
        }
        get('status').textContent=results.ticks+' synchronous control passes per method. JSON includes edit, memory and error measurements.';
        get('export').disabled=false;
      } catch(error){get('status').textContent=error.message;}
      finally{submit.disabled=false;}
    },30);
  };
  get('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(results,null,2)],{type:'application/json'}));
    const anchor=document.createElement('a');
    anchor.href=url;
    anchor.download='apex-cadence-benchmark.json';
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
})();
