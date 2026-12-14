'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.goto((process.env.APEX_PHASE4_RESEARCH||'http://127.0.0.1:3994/research/apex-composition-lab/stage-07-phase-iv/')+'graph-scale.html');
  const results=[];
  for(const nodes of [100,250,500])for(const zoom of [20,65,100]){
   await page.selectOption('#count',String(nodes));
   await page.selectOption('#scale',String(zoom));
   const sample=await page.evaluate(()=>apexScaleMeasure());
   assert.equal(sample.nodes,nodes);assert.equal(sample.level,zoom);
   results.push(sample);
  }
  await page.locator('#map').click({position:{x:16,y:13}});
  assert.match(await page.locator('#selected').innerText(),/Operation 0/);
  fs.writeFileSync('graph-scale-results.json',JSON.stringify({browser:browser.version(),results,boundary:'Canvas draw only; no DOM patch editor or browser frame deadline'},null,2)+'\n');
  console.log('Topology drawing and hit testing verified');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
