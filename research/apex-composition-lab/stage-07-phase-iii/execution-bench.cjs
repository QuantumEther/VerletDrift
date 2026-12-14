"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const cp=require("node:child_process");
const path=require("node:path");
const http=require("node:http");

const repo=path.resolve(__dirname,"../../..");
const baseline=process.env.BASELINE_REPO||"/tmp/apex-ref";
const stage="research/apex-composition-lab/stage-07";
const research="research/apex-composition-lab/stage-07-phase-iii";
const entry="histCommit();apexSessionSetup();apexWelcome();";
const mime={".html":"text/html;charset=utf-8",".js":"text/javascript;charset=utf-8",".css":"text/css;charset=utf-8",".json":"application/json"};
const server=http.createServer((request,response)=>{
  const url=new URL(request.url,"http://localhost");
  const isReference=url.pathname.startsWith("/reference/");
  const base=isReference?baseline:repo;
  const full=path.resolve(base,"."+url.pathname.replace(/^\/reference\//,"/"));
  if(!full.startsWith(base+path.sep)){response.writeHead(400).end();return;}
  const filename=fs.existsSync(full)&&fs.statSync(full).isDirectory()?path.join(full,"index.html"):full;
  if(!fs.existsSync(filename)){response.writeHead(404).end();return;}
  response.setHeader("Content-Type",mime[path.extname(filename)]||"application/octet-stream");
  if(isReference&&filename===path.join(baseline,stage,"index.html")){
    const source=fs.readFileSync(filename,"utf8");
    if(!source.includes(entry)){response.writeHead(422).end();return;}
    response.end(source.replace(entry,entry+";window.apexExecutionProbe={wirePrepareGraph,wireEvaluate,WIRE19,studio};"));return;
  }
  fs.createReadStream(filename).pipe(response);
});
function cpuSelection(){
  try{return fs.readFileSync("/proc/self/status","utf8").match(/^Cpus_allowed_list:\s*(.*)$/m)?.[1];}
  catch{return undefined;}
}
async function nativeBench(page,base){
  await page.goto(base+"/reference/"+stage+"/");
  await page.waitForFunction(()=>window.apexExecutionProbe?.studio);
  await page.addScriptTag({url:base+"/"+research+"/execution.js"});
  return page.evaluate(()=>{
    const {WIRE19,wirePrepareGraph,wireEvaluate,studio}=apexExecutionProbe;
    const values=Array.from({length:64},(_,i)=>i/63);
    const measure=apply=>ApexExecution.measure(apply,values,{calls:70,warm:400});
    const wire=[0,10,50,100,160].map(size=>{
      const nodes=[],links=[];
      for(let i=0;i<size;i++){
        const id="node-exec-"+i;
        nodes.push({id,kind:"multiplyAdd",a:.25,b:.995,c:.0005});
        if(i)links.push({source:nodes[i-1].id,target:id,port:"a"});
      }
      const target=nodes.at(-1)?.id;
      if(target)links.push({source:target,target:"ebLevel",port:"in"});
      const start=performance.now();
      Object.assign(WIRE19,wirePrepareGraph({version:3,nodes,links}));
      const preparationUs=(performance.now()-start)*1000;
      const metric=measure(()=>{wireEvaluate(.016,.016);return target?WIRE19.values.get(target):0;});
      let expected = .25;
      for(let i=0;i<size;i++)expected=expected*.995+.0005;
      const maxError=target?Math.abs(WIRE19.values.get(target)-expected):0;
      if(maxError>1e-12)throw Error("WIRE19 result changed");
      return {size,preparationUs,maxError,metric};
    });
    Object.assign(WIRE19,wirePrepareGraph({version:3,nodes:[],links:[]}));
    const m=window.ApexStudioModel;
    // Studio's public motion diagnostic recursively reads a control output and reports the target.
    const studioMotion=[1,10,46].map(size=>{
      const blank=m.empty(),nodes=[],links=[];
      for(let i=0;i<size;i++){
        const id="e3-exec-map-"+i;
        nodes.push(m.make(id,"map",{min:0,max:1,low:.25,high:.75}));
        if(i)links.push(m.link(nodes[i-1].id,id,"value"));
      }
      const target=m.make("e3-exec-voice","resonator");
      nodes.push(target);
      const source=nodes[size-1].id;
      links.push(m.link(source,target.id,"intensity"));
      const start=performance.now();
      studio.restore(studio.prepare({...blank,nodes,links}));
      const preparationUs=(performance.now()-start)*1000;
      const link=studio.links().find(row=>row.source===source&&row.target===target.id);
      if(!link)throw Error("Studio fixture link missing");
      const metric=measure(()=>studio.signalMotion(link).applied);
      const actual=studio.signalMotion(link).applied;
      let expected=0;
      for(let i=0;i<size;i++)expected=.25+.5*expected;
      const maxError=Math.abs(expected-actual);
      if(maxError>1e-12) throw Error("Studio diagnostic result changed: "+maxError);
      return {mapNodes:size,preparationUs,maxError,metric};
    });
    return {wire,studioMotion,context:"Dedicated baseline browser tab. WIRE evaluator and Studio control-route motion diagnostic only. No audio, GPU, event, or paint costs."};
  });
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",args:["--no-sandbox"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/"+research+"/benchmark.html");
    const run=await page.evaluate(async()=>{
      const results={userAgent:navigator.userAgent,logicalThreads:navigator.hardwareConcurrency,synthetic:[],modal:[],memory:{}};
      results.memory.heapBefore=performance.memory?.usedJSHeapSize;
      for(const size of ApexBenchmark.counts)for(const layout of ApexExecution.layouts){
        results.synthetic.push(ApexExecution.synthetic(size,layout,{batches:101,calls:50,warm:400}));
        await new Promise(resolve=>setTimeout(resolve,2));
      }
      for(const variant of ["v6","v7"])results.modal.push(ApexBenchmark.runModal(variant,{batches:101,calls:18,warm:400}));
      results.memory.heapAfter=performance.memory?.usedJSHeapSize;
      results.memory.qualifier="Chromium process/page heap snapshot approximation across the full suite. Includes retained results and JIT and is not an allocation or leak estimate.";
      return results;
    });
    await page.selectOption("#size","10");
    await page.selectOption("#shape","chain");
    await page.click("#synthetic");
    await page.waitForFunction(()=>document.querySelector("#status").value==="Finished");
    assert.equal(await page.locator("#results tr").count(),3);
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#download")]);
    assert.equal(JSON.parse(fs.readFileSync(await download.path(),"utf8")).synthetic[0].size,10);
    assert.deepEqual(errors,[]);
    await page.goto(base+"/"+research+"/iteration.html");
    assert.equal(await page.locator("#tuningRows tr").count(),5);
    await page.click("#compare");
    assert.match(await page.locator("#tuningStatus").textContent(),/Exact match/);
    await page.fill("#degrees","0, 350, 700");
    await page.selectOption("#method","prepared");
    await page.click("#calculate");
    assert.equal(await page.locator("#tuningRows tr").count(),3);
    await page.click("#step");
    assert.equal(await page.locator("#rodRows tr").count(),5);
    await page.click("#reset");
    assert.equal(await page.locator("#rodRows tr").count(),0);
    assert.deepEqual(errors,[]);
    run.iterationSmoke={defaultRows:5,editedRows:3,methodsMatch:true,stateReset:true};
    await page.addScriptTag({url:base+"/"+research+"/execution.js"});
    run.nearest=await page.evaluate(()=>{
      const samples=Array.from({length:128},(_,i)=>({id:"sample-"+i,hz:110*2**(i/48)}));
      const match=ApexIteration.prepareNearest(samples);
      const values=Array.from({length:64},(_,i)=>127*2**(i/32));
      for(const pitch of values){
        if(JSON.stringify(match(pitch))!==JSON.stringify(ApexIteration.nearestLinear(samples,pitch)))throw Error("Nearest paths differ");
      }
      const clock=performance.now();
      for(let i=0;i<64;i++)ApexIteration.prepareNearest(samples);
      const setupUs=(performance.now()-clock)*1000/64;
      return {
        rows:samples.length,queries:values.length,setupUs,equal:true,
        scan:ApexExecution.measure(pitch=>ApexIteration.nearestLinear(samples,pitch).index,values),
        prepared:ApexExecution.measure(pitch=>match(pitch).index,values)
      };
    });
    run.native=await nativeBench(page,base);
    run.timestamp=new Date().toISOString();
    run.host={
      platform:os.platform(),arch:os.arch(),kernel:os.release(),memoryBytes:os.totalmem(),cpu:os.cpus()[0]?.model,
      osVisibleLogicalCpus:os.cpus().length,cpuAffinity:cpuSelection(),containerCpuQuota:fs.existsSync("/sys/fs/cgroup/cpu.max")?fs.readFileSync("/sys/fs/cgroup/cpu.max","utf8").trim():null,
      chromium:browser.version(),node:process.version
    };
    run.native.commit=cp.execFileSync("git",["-C",baseline,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
    run.setup="Headless Chromium at 1280×800. Array fixtures are created outside timed loops. Evaluation latency is per-call normalized from batches. Warm-up is excluded.";
    fs.writeFileSync(path.join(__dirname,"execution-results.json"),JSON.stringify(run,null,2)+"\n");
    console.log(JSON.stringify({host:run.host,scalarWorkloads:run.synthetic.length,modal:run.modal,native:run.native},null,2));
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
