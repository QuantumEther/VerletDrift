'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const { chromium }=require('playwright');
const base=process.env.APEX_PHASE4_ROOT||'http://127.0.0.1:3994/research/apex-composition-lab/';
const report=base+'stage-07-phase-iv/';
const host=base+'stage-07/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--enable-precise-memory-info']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.stack));
    await page.goto(report+'performance.html');
    await page.waitForFunction(()=>window.ApexPhase4Performance);
    const benchmarks=await page.evaluate(()=>{
      const cases=[
        {cadence:60,nodes:10,instruments:1,length:8},
        {cadence:120,nodes:50,instruments:2,length:32,monitor:true},
        {cadence:144,nodes:100,instruments:4,length:32,edits:true},
        {cadence:240,nodes:250,instruments:4,length:128,monitor:true,edits:true},
        {cadence:'irregular',nodes:500,instruments:8,length:128,monitor:true,edits:true},
        {cadence:240,nodes:1000,instruments:8,length:128,monitor:true,edits:true}
      ];
      return cases.map(x=>ApexPhase4Performance.benchmark({...x,ticks:300}));
    });
    assert(benchmarks.every(row=>row.runs.every(m=>m.maxError<=1e-12)));
    await page.route(host,async route=>{
      const response=await route.fetch(), html=await response.text();
      const marker='histCommit();apexSessionSetup();apexWelcome();';
      assert(html.includes(marker));
      await route.fulfill({response,body:html.replace(marker,marker+'window.phase4Probe={studio,WIRE19};')});
    });
    await page.goto(host);
    await page.waitForFunction(()=>window.phase4Probe&&window.ApexApplication);
    await page.locator('#exploreApex').click();
    const prepared=await page.evaluate(()=>{
      const api=phase4Probe.studio, model=ApexStudioModel,q=ApexQuantities;
      const patch=model.empty(), gain={unit:'ratio',quantity:'Amplitude gain'};
      const node=(id,op,ports,defaults)=>model.make('e3-'+id,'foundation',{operation:{op,ports,defaults}});
      const a=node('source','add',{a:gain},{a:.115,b:.196});
      patch.nodes.push(a);
      let last=a;
      for(let i=0;i<40;i++){
        const next=node('amplify-'+i,'multiply',{a:gain},{b:1.01});
        const binding=q.author(q.studioPort(model,last),q.studioPort(model,next,'a'));
        patch.nodes.push(next);
        patch.links.push({...model.link(last.id,next.id,'a'),binding});
        last=next;
      }
      api.restore(api.prepare(patch));
      const ids=Array.from({length:70},(_,i)=>patch.nodes[20+i%21].id);
      api.compareControlReads(ids,100);
      const result=api.compareControlReads(ids,300);
      return {...result, graphNodes:patch.nodes.length, graphLinks:patch.links.length};
    });
    assert.deepEqual(prepared.baseline.values,prepared.prepared.values);
    await page.locator('#phase4Workflow').click();
    const dialog=page.getByRole('dialog',{name:'Local workflow and control preferences'});
    await dialog.getByRole('button',{name:'Start local tracking'}).click();
    await dialog.getByRole('searchbox',{name:'Find parameter'}).fill('vol');
    const placement=dialog.getByLabel('Placement for Master volume',{exact:true});
    if(await placement.count())await placement.selectOption('Mixer');
    else {
      const item=dialog.locator('select').nth(1);
      await item.selectOption('Mixer');
    }
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('apex.phase4.workflow.v1')));
    assert(Object.values(saved.decisions).includes('Mixer'));
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    const master=page.locator('#vol');
    await page.evaluate(()=>document.getElementById('vol').classList.remove('wire-original-range'));
    await master.press('ArrowRight');
    await page.locator('#phase4Workflow').click();
    await dialog.getByRole('button',{name:'Pause local tracking'}).click();
    const paused=await page.evaluate(()=>JSON.parse(localStorage.getItem('apex.phase4.workflow.v1')));
    assert(Object.values(paused.decisions).includes('Mixer'));
    assert.deepEqual(errors,[]);
    fs.writeFileSync('performance-results.json',JSON.stringify({
      browser:browser.version(),host:{cpu:os.cpus()[0].model,logical:os.cpus().length,node:process.version,arch:os.arch()},
      synthetic:benchmarks,native:prepared,workflow:{optIn:true,decisionPersistence:true,paused:true,counts:paused.usage.uses},
      qualification:'Synchronous scalar pass measurements with no DSP, JIT and browser timer resolution affect results. Other tests may share host CPU.'
    },null,2)+'\n');
    console.log('Cadence, prepared execution equivalence and local workflow passed');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
