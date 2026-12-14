(()=>{
  "use strict";
  const byId=id=>document.getElementById(id);
  const addOptions=(select,options)=>{
    for(const value of options){const option=document.createElement("option");option.value=value;option.textContent=value;select.append(option);}
  };
  addOptions(byId("size"),ApexBenchmark.counts);
  addOptions(byId("shape"),ApexExecution.layouts);
  const data={userAgent:navigator.userAgent,logicalThreads:navigator.hardwareConcurrency,capturedAt:new Date().toISOString(),synthetic:[],modal:[]};
  function append(name,variant,metric,setup,error,notes){
    const row=byId("results").insertRow();
    for(const value of [name,variant,metric.median,metric.p95,metric.p99,metric.worst,setup,error,notes]){
      row.insertCell().textContent=typeof value==="number"?value.toPrecision(4):value;
    }
  }
  function busy(value){
    byId("modal").disabled=value;
    byId("synthetic").disabled=value;
    byId("download").disabled=value||!(data.synthetic.length||data.modal.length);
  }
  const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,8));
  async function run(kind){
    busy(true);
    try{
      byId("results").replaceChildren();
      data[kind]=[];
      if(kind==="synthetic"){
        const size=byId("size").value,shape=byId("shape").value;
        const sizes=size==="all"?ApexBenchmark.counts:[Number(size)];
        const shapes=shape==="all"?ApexExecution.layouts:[shape];
        for(const n of sizes)for(const layout of shapes){
          const label=layout+" / "+n;
          byId("status").value="Measuring "+label;
          await yieldFrame();
          const result=ApexExecution.synthetic(n,layout);
          data.synthetic.push(result);
          append(label,"Interpreted",result.interpreted,result.constructionUs.median,0,"JSON construction");
          append(label,"Prepared",result.prepared,result.preparationUs.median,result.maxError,result.preparedPlan.instructions+" instructions");
          append(label,"Optimized",result.optimized,result.optimizationUs.median,result.maxError,result.plan.instructions+" instructions / "+result.plan.storageBytes+" bytes");
        }
      }else{
        for(const variant of ["v6","v7"]){
          byId("status").value="Measuring Maqam "+variant.toUpperCase();
          await yieldFrame();
          const result=ApexBenchmark.runModal(variant,{calls:18,warm:250});
          data.modal.push(result);
          append(variant.toUpperCase(),"Source oracle",result.sourceOracle,"—","—","Instrumented original");
          append(variant.toUpperCase(),"Interpreted",result.interpreted,"—",0,"Modal DSL");
          append(variant.toUpperCase(),"Prepared",result.prepared,result.preparationUs,result.exactError,result.slots+" slots");
          append(variant.toUpperCase(),"Optimized",result.optimized,result.optimizationUs,result.exactError,result.constantsFolded+" folds");
        }
      }
      byId("status").value="Finished";
    }catch(error){byId("status").value=error.message;throw error;}
    finally{busy(false);}
  }
  byId("synthetic").onclick=()=>run("synthetic");
  byId("modal").onclick=()=>run("modal");
  byId("download").onclick=()=>{
    const href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=href;a.download="apex-execution-results.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(href),1000);
  };
})();
