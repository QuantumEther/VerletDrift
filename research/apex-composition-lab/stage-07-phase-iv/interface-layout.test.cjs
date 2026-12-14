'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.PHASE4_HOST||'http://127.0.0.1:3994';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/research/apex-composition-lab/stage-07/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.ApexApplication);
  await page.click('#exploreApex');
  const results=[];
  for(const [width,height] of [[1280,800],[1440,960],[1920,1080],[2560,1440]]){
   await page.setViewportSize({width,height});
   const sample=await page.evaluate(()=>{
    ApexApplication.search.open('engine power');
    const dialog=document.querySelector('#apexFinder'),box=dialog.getBoundingClientRect();
    return {width:innerWidth,height:innerHeight,rect:[box.width,box.height],
     focused:document.activeElement.id,visible:dialog.open,mode:ApexApplication.session.snapshot().mode};
   });
   assert(sample.visible&&sample.rect[0]<=width&&sample.rect[1]<=height);
   assert.equal(sample.focused,'apexFinderQuery');
   assert.equal(sample.mode,'off');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#apexFinder').evaluate(el=>el.open),false);
   results.push(sample);
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'interface-layout-results.json'),JSON.stringify({chromium:browser.version(),results},null,2)+'\n');
  console.log('PASS Finder layout, focus and no activation at all four requested sizes');
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
