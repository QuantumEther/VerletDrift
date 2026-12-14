'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const url=(process.env.PHASE4_HOST||'http://127.0.0.1:3994')+'/research/apex-composition-lab/stage-07/index.html';
const output=path.join(__dirname,'interface-results.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const results=[];
 try{
  for (const [width,height] of [[1280,800],[1440,960],[1920,1080],[2560,1440]]) {
   const page=await browser.newPage({viewport:{width,height}}), errors=[];
   console.log('Testing production Finder at',width,height);
   page.setDefaultTimeout(7000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(url+'*',async route=>{
    const response=await route.fetch(), text=await response.text();
    const anchor='histCommit();apexSessionSetup();apexWelcome();';
    assert(text.includes(anchor));
    await route.fulfill({response,body:text.replace(anchor,anchor+
      'window.interfaceTest={STATE,studio,histMove,presetSnapshot,throttleDemand,wireRead,LIB,ACValue:()=>AC?.state};')});
   });
   await page.goto(url+'?phase4=workspace',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.ApexApplication?.version===1);
   const api=await page.evaluate(()=>({count:ApexApplication.parameters.list().length,
    master:ApexApplication.parameters.inspect('vol'),readiness:ApexApplication.library.getReadiness()}));
   assert(api.count>350);
   assert.equal(api.master.base,.7);
   assert.equal(api.master.effective,.7);
   assert.equal(api.master.applied,null);
   assert.equal(api.readiness.engineReady,false);
   await page.click('#exploreApex');
   await page.waitForSelector('#apexWorkspace[open]');
   assert.match(await page.locator('#apexWorkspace .apex4-values').innerText(),/ElectroBayan Titan.*Three manuals/);
   await page.click('#apexWorkspace [data-workspace=gallery]');
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'gallery');
   await page.click('#wire19Panel .ac-nav [data-view=patch]');
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'studio');
   await page.click('#wire19Panel .ac-nav [data-view=lab]');
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'analysis');
   await page.keyboard.press('Control+k');
   assert(await page.locator('#apexFinder').evaluate(el=>el.open));
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!document.getElementById('apexFinder').open);
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'analysis');
   await page.locator('#wire19Panel .ac-nav button').filter({hasText:'Cockpit'}).click();
   const before=await page.evaluate(()=>ApexApplication.session.snapshot());
   await page.evaluate(()=>{window.finderReader=apexInputEvents.subscribe();});
   await page.keyboard.down('a');
   await page.keyboard.down('s');
   await page.keyboard.down('w');
   assert.equal(await page.evaluate(()=>interfaceTest.throttleDemand()),1);
   await page.keyboard.press('Control+k');
   assert.equal(await page.evaluate(()=>interfaceTest.throttleDemand()),0);
   await page.keyboard.up('w');
   await page.keyboard.up('s');
   await page.keyboard.up('a');
   const captured=await page.evaluate(()=>apexInputEvents.read(window.finderReader));
   assert.equal(captured.lost,0);
   for(const kind of ['throttle','clutch','brake'])assert.deepEqual(captured.events.filter(e=>e.type===kind).map(e=>e.value),[1,0]);
   await page.fill('#apexFinderQuery','engine power');
   const found=page.locator('#apexFinder .apex4-result-list button').filter({hasText:'Engine power'}).first();
   await found.click();
   assert.equal(await page.evaluate(()=>ApexApplication.session.snapshot().mode),before.mode);
   assert(await page.getByRole('button',{name:'Execute · Engine power',exact:true}).isVisible());
   await page.locator('#apexFinder [data-finder-action=locate]').click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'powerBtn');
   assert.equal(await page.evaluate(()=>ApexApplication.session.snapshot().mode),before.mode);
   assert.equal(await page.evaluate(()=>ApexApplication.session.snapshot().historyIndex),before.historyIndex);
   await page.keyboard.press('Meta+k');
   await page.fill('#apexFinderQuery','type:parameter right hand');
   assert.equal(await page.evaluate(()=>Object.hasOwn(interfaceTest.presetSnapshot().settings,'apexFinderQuery')),false);
   assert(await page.locator('#apexFinder .apex4-result-list button').count()>0);
   assert(await page.locator('#apexFinder').evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!document.getElementById('apexFinder').open&&document.activeElement.id==='powerBtn');
   await page.evaluate(()=>ApexApplication.navigation.open('library'));
   assert(await page.locator('#soundLibrary').evaluate(el=>el.matches(':modal')));
   await page.keyboard.press('Control+k');
   assert.equal(await page.locator('#apexFinder[open]').count(),0);
   assert.equal(await page.evaluate(()=>ApexApplication.navigation.current()),'library');
   await page.click('#soundClose');
   if(width===1280){
    await page.evaluate(()=>{
     const m=ApexStudioModel;
     const nodes=[m.make('e3-idManual','manual'),m.make('e3-idVoice','resonator',{decay:10}),
      m.make('e3-idGain','gain',{gain:.72}),m.make('e3-idOutput','output')];
     const links=[m.link(nodes[0].id,nodes[1].id,'trigger'),m.link(nodes[1].id,nodes[2].id,'audio'),m.link(nodes[2].id,nodes[3].id,'audio')];
     interfaceTest.studio.restore(interfaceTest.studio.prepare({...m.empty(),name:'Phase IV fixture voice',nodes,links}));
     ApexApplication.navigation.open('studio');
    });
    await page.locator('#acHear').click({noWaitAfter:true});
    await page.waitForFunction(()=>interfaceTest.studio.motionAudio()?.active?.size>0);
    const fixtureVoiceCount=await page.evaluate(()=>interfaceTest.studio.motionAudio()?.active?.size);
    await page.evaluate(()=>ApexApplication.navigation.open('cockpit'));
    await page.click('#apex4Workspaces');
    await page.click('#apexWorkspace summary');
    const choose=page.getByLabel('Live field for draft');
    await choose.selectOption('e3-idGain\ngain');
    await page.getByLabel('Draft value').fill('.28');
    await page.getByRole('button',{name:'Audition',exact:true}).click();
    assert.match(await page.locator('.apex4-draft [role=status]').innerText(),/Transient preview/);
    const observed=()=>{
     const s=interfaceTest.studio;
     return {base:s.data().nodes.find(n=>n.id==='e3-idGain').params.gain,
       value:s.motionAudio()?.processors.get('e3-idGain')?.node.gain.value,
       scheduled:s.motionAudio()?.last.get(s.motionAudio()?.processors.get('e3-idGain')?.node.gain),
       voices:s.motionAudio()?.active?.size};
    };
    const audition=await page.evaluate(observed);
    assert.equal(audition.base,.72);
    assert.equal(audition.scheduled,.28);
    assert(fixtureVoiceCount>0);
    await page.getByRole('button',{name:'Discard',exact:true}).click();
    const discard=await page.evaluate(observed);
    assert.equal(discard.base,.72);
    assert.equal(discard.scheduled,.72);
    await page.getByLabel('Draft value').fill('.43');
    await page.getByRole('button',{name:'Apply',exact:true}).click();
    assert.equal((await page.evaluate(observed)).base,.43);
    await page.getByRole('button',{name:'Return to Classic'}).click();
    await page.evaluate(()=>interfaceTest.histMove(-1));
    assert.equal((await page.evaluate(observed)).base,.72);
    results.push({draft:{fixtureVoiceCount,audition,discard,applied:.43,undone:.72}});
    console.log('Verified draft scheduling and undo');
   }
   assert.deepEqual(errors,[]);
   results.push({viewport:[width,height],locatePowerDoesNotExecute:true,keyRelease:true,
    navigationSynchronized:true,existingModalProtected:true,actualExpectedParameterCount:api.count});
   fs.writeFileSync(output,JSON.stringify({chromium:browser.version(),results},null,2)+'\n');
   await page.close();
  }
  fs.writeFileSync(output,JSON.stringify({chromium:browser.version(),results},null,2)+'\n');
  console.log('PASS Phase IV native Finder, projection and live-field draft:',results.length,'groups of assertions');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
