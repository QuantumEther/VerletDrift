'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const origin=(process.env.PHASE4_HOST||'http://127.0.0.1:3994')+'/research/apex-composition-lab/';
const deployedStage=origin+'stage-07/';
const project=origin+'stage-07-phase-iv/';
const sizes=[[1280,800],[1440,960],[1920,1080],[2560,1440]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
 const results=[];
 try{
  for(const [width,height] of sizes){
   const page=await browser.newPage({viewport:{width,height}}),errors=[],radio=[];
   page.setDefaultTimeout(14000);
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',response=>{
    const url=new URL(response.url());
    if(url.pathname.endsWith('/apex-radio.js'))radio.push({path:url.pathname,status:response.status()});
   });
   await page.goto(deployedStage,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>window.ApexApplication&&window.ApexTemporal);
   await page.locator('#exploreApex').click();
   assert.equal(radio.length,1);
   assert.equal(radio[0].status,200);
   assert.match(radio[0].path,/scientific-rebuild\/fast-vehicle-poc\/variable-terrain\/apex-radio\.js$/);
   const before=await page.evaluate(()=>({
    level:ApexApplication.parameters.inspect('rbImprint').base,
    instrument:ApexApplication.session.getActiveInstrument(),
    snapshot:ApexApplication.session.snapshot(),
    context:ApexApplication.navigation.current()
   }));
   await page.keyboard.press('Control+k');
   const finder=page.locator('#apexFinder');
   assert(await finder.isVisible());
   await page.fill('#apexFinderQuery','rbImprint');
   await finder.locator('.apex4-result-list button').first().click();
   await finder.getByRole('button',{name:'Locate',exact:true}).click();
   assert(!await finder.isVisible());
   const reveal=await page.evaluate(()=>{
    const active=document.activeElement;
    return {tag:active.tagName,marked:active.classList.contains('apex4-located'),
     visible:active.checkVisibility(),context:ApexApplication.navigation.current(),
     value:ApexApplication.parameters.inspect('rbImprint').base,
     instrument:ApexApplication.session.getActiveInstrument(),
     targetRect:active.getBoundingClientRect().toJSON()};
   });
   assert(reveal.marked&&reveal.visible);
   assert.equal(reveal.value,before.level);
   assert.equal(reveal.instrument,before.instrument);
   assert(reveal.targetRect.top>=-1&&reveal.targetRect.bottom<=height+1);
   await page.keyboard.press('Control+k');
   await page.fill('#apexFinderQuery','engine power');
   await finder.locator('.apex4-result-list button').first().click();
   assert.equal(await page.evaluate(()=>ApexApplication.session.snapshot().mode),before.snapshot.mode);
   await finder.getByRole('button',{name:'Locate',exact:true}).click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'powerBtn');
   const noAction=await page.evaluate(()=>ApexApplication.session.snapshot());
   assert.equal(noAction.mode,before.snapshot.mode);
   assert.equal(noAction.historyIndex,before.snapshot.historyIndex);
   const found=await page.evaluate(()=>ApexApplication.search.query('type:operation map range',8));
   assert(found.some(x=>x.id==='operation:mapRange'));
   await page.keyboard.press('Control+k');
   await page.fill('#apexFinderQuery','type:operation map range');
   await finder.locator('.apex4-result-list button').first().click();
   await finder.getByRole('button',{name:'Locate',exact:true}).click();
   assert(await page.locator('#wireQuickSearch').isVisible());
   assert.equal(await page.locator('#wireQuickSearch').inputValue(),'Map Range');
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'studio');
   assert.equal(await page.evaluate(()=>ApexApplication.session.getActiveInstrument()),before.instrument);
   assert.deepEqual(errors,[]);
   results.push({viewport:[width,height],radio:radio[0],foundImprint:reveal.context,
    focusedVisibleControl:true,powerLocatedWithoutExecution:true,mapRangeNavigatedToEditor:true,
    sessionIdentityPreserved:true,errors});
   console.log('Verified independent native checks at',width,height);
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const failed=[],errors=[],labs=[];
  page.on('response',res=>{
   if(res.status()>=400&&!res.url().endsWith('/favicon.ico'))failed.push([res.status(),res.url()]);
  });
  page.on('pageerror',error=>errors.push(error.message));
  for(const name of ['blip','feedback','bridge','performance']){
   const response=await page.goto(project+name+'.html',{waitUntil:'domcontentloaded',timeout:30000});
   assert(response.ok(),name+' HTTP');
   assert(await page.locator('h1').first().isVisible(),name+' heading');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
   labs.push(name);
  }
  assert.deepEqual(failed,[]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'independent-review-results.json'),
    JSON.stringify({browser:browser.version(),results,labSmoke:labs},null,2)+'\n');
  console.log('Independent review passed for',sizes.length,'native viewports and',labs.length,'research routes.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
