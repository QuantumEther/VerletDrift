const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
 const results={};
 try{
   const p=await browser.newPage({viewport:{width:1280,height:800}});
   p.setDefaultTimeout(4000);
   const failures=[];
   p.on('pageerror',e=>failures.push(e.message));
   const click=sel=>p.click(sel);
   const path=(process.env.STUDY_URL||'http://127.0.0.1:42699/').replace(/\/?$/,'/')+'app.html?view=library&session=';
   await p.goto(path+'D');
   await p.waitForSelector('#libRepair');
   assert(await p.isDisabled('#libPower'));
   await click('#libRepair');
   assert.equal(await p.evaluate(()=>S.ready),true);
   await click('#libBad');
   assert.equal(await p.evaluate(()=>S.assets.loaded.engine),'base.wav');
   assert.match(await p.innerText('.libError'),/retained/i);
   await click('#libReplace');
   assert.equal(await p.evaluate(()=>S.assets.loaded.engine),'alternate/base.wav');
   results.safeguard=true;
   await click('#libTrim');assert(await p.isDisabled('#libPower'));
   await click('#libTrim');assert(await p.isEnabled('#libPower'));
   await click('#libPower');assert(await p.isDisabled('#libReplace'));
   await click('#libPower');
   results.readiness=true;
   await p.selectOption('#libCase',{index:3});await click('#libScan');
   assert(await p.isDisabled('#libPower'));await click('#libFallback');
   assert(await p.isEnabled('#libPower'));results.fallback=true;
   for(const i of [2,1,0]){
     await p.selectOption('#libCase',{index:i});await click('#libScan');
     assert(await p.isDisabled('#libPower'));await p.waitForSelector('#libScan:enabled');
     const state=await p.evaluate(()=>S.assets);
     if(i===2){assert(state.errors.manifest);assert(state.loaded.dg&&state.loaded.rail)}
     if(i===1)assert(state.errors.coasting);
     if(!i){assert.deepEqual(state.errors,{});assert(state.loaded.coasting&&state.loaded.right)}
   }
   results.bulk=true;
   await click('#libPreset');await click('#libSave');
   await p.selectOption('#libChoose',{index:1});await click('#libReplace');
   assert.equal(await p.evaluate(()=>S.bayan),74);
   await p.selectOption('#libChoose',{index:2});await click('#libReplace');
   assert.equal(await p.evaluate(()=>S.bayan),35);results.preset=true;
   await p.goto(path+'C');await p.fill('#libFind','coherent');
   await click('[data-asset="dg"]');
   results.dgFiles=await p.locator('.libFiles>div').count();
   assert.equal(results.dgFiles,124);
   await click('[data-group="Studio banks"]');
   const root='.libFiles input[data-index="2"]';
   await p.fill(root,'71');await p.press(root,'Tab');
   await click('#libUnload');assert(await p.isDisabled(root));
   await click('#libReplace');assert.equal(await p.inputValue(root),'71');
   await click('#libForget');await click('#libReplace');assert.equal(await p.inputValue(root),'50');
   results.bankRelink=true;
   await click('.libFiles [data-play="2"]');assert(await p.evaluate(()=>audioD instanceof AudioContext&&!enabledD));results.audition=true;
   await click('[data-asset="custom"]');await p.fill("#libName","Test bank");await click("#libReplace");assert(await p.evaluate(()=>bankReady("Test bank")));results.custom=true;
   await p.goto(path+"B");assert(await p.evaluate(()=>["left","right","Left-hand Bayan","Right-hand Bayan","Bayan Titan"].every(id=>bankReady(id))));results.manuals=true;
   assert.deepEqual(failures,[]);
   console.log(JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
