'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.APEX_ROOT||'http://127.0.0.1:4514/research/apex-composition-lab/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(20000);
  const report={cases:[],errors:[]};
  page.on('pageerror',error=>{report.errors.push(error.message);console.error(error.stack)});
  page.on('console',e=>{if(e.type()==='error')console.error(e.text())});
  page.on('requestfailed',req=>console.error(req.url()));
  await page.goto(base+'stage-08/?view=instruments');
  const click=arg=>page.locator(arg).click();
  const press=(where,name)=>page.locator(where).getByRole('button',{name,exact:true}).click();
  const read=()=>page.evaluate(()=>window.stage08.studio.data());
  const selected=slug=>click('.inst-results [data-id="'+slug+'"]');
  const action=label=>press('.inst-detail',label);
  const modal=label=>press('.inst-dialog',label);
  await page.waitForSelector('.inst-detail h1');
  const first=await read();
  await action('▶ Preview');
  await page.waitForFunction(()=>window.stage08.studio.motionAudio()?.active.size>0);
  await modal('Close');
  await page.waitForFunction(name=>window.stage08.studio.data().name===name,first.name);
  assert.deepEqual(await read(),first);
  report.previewRestored=true;
  for(const slug of ['filter','pitch','rpm','condition','rast','hijaz','custom','group','rods','harmonics']){
    await click('[data-page="instruments"]#active');
    await page.selectOption('.inst-sidebar select','All');
    await selected(slug);
    await action('Open');
    await page.waitForSelector('#cockpit:visible');
    const graph=await read();
    await page.evaluate(()=>{
      const {context,bus}=window.stage08.studio.motionAudio();
      const tap=context.createAnalyser();
      tap.fftSize=32768;
      bus.connect(tap);
      window.measurementTap=tap;
    });
    await click('#hear');
    await page.waitForFunction(()=>window.stage08.studio.motionAudio()?.active.size>0);
    const measurement=await page.evaluate(async()=>{
      const {studio}=window.stage08;
      const {context,bus}=studio.motionAudio();
      const tap=window.measurementTap;
      const pcm=new Float32Array(tap.fftSize);
      let peak=0;
      for(let i=0;i<5;i++){
        await new Promise(r=>setTimeout(r,45));
        tap.getFloatTimeDomainData(pcm);
        peak=Math.max(peak,...pcm.map(Math.abs));
      }
      bus.disconnect(tap);
      const values={};
      for(const [id,node] of studio.nodes()){
        const x=studio.readFoundation(id)??studio.readCollection(id);
        if(x)values[id]=x.value;
      }
      return {peak,values,voices:studio.motionAudio().active.size};
    });
    console.log(slug,measurement.peak);
    assert.ok(measurement.peak>0);
    await click('#save');
    await modal('Save on this device');
    await press('#instruments','New instrument');
    await modal('Start empty');
    assert.equal((await read()).nodes.length,0);
    await click('#open');
    await press('.inst-files',graph.name+' · Instrument');
    await modal('Open file');
    await page.waitForSelector('[data-page="editor"][aria-current="page"]');
    assert.deepEqual(await read(),graph);
    report.cases.push({slug,name:graph.name,nodes:graph.nodes.length,links:graph.links.length,...measurement,roundTrip:true});
  }
  assert.deepEqual(report.errors,[]);
  fs.writeFileSync(__dirname+'/results.json',JSON.stringify(report,null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
