'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const repository = path.resolve(__dirname,'../../..');
const stageUrl = '/research/apex-composition-lab/stage-07/';
const hostFile = path.join(repository,stageUrl,'index.html');
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = `
window.ownershipTest = {
  wireApply,wirePrepareGraph,wireRead,wireManual,presetSnapshot,presetApply,presetTranslate,eb7Mode,
  ensureAudio,
  suspend:()=>AC.suspend(),
  resume:()=>AC.resume(),
  state:()=>AC.state,
  gain:()=>MASTER.gain.value,
  watch:()=>{
    const original=MASTER.gain.setTargetAtTime.bind(MASTER.gain);
    window.scheduledActual=[];
    MASTER.gain.setTargetAtTime=(value,at,smoothing)=>{
      original(value,at,smoothing);
      window.scheduledActual.push({value,at,smoothing});
    };
  }
};
window.editOwnershipControl=(id,value,event='input')=>{
  const control=document.getElementById(id);
  control.value=String(value);
  control.dispatchEvent(new Event(event,{bubbles:true}));
};
window.setOwnershipGraph=(nodes,links)=>ownershipTest.wireApply(ownershipTest.wirePrepareGraph({version:2,nodes,links}));`;
const mime = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.wav':'audio/wav' };
const server = http.createServer((request,response) => {
  const url = new URL(request.url,'http://localhost');
  const file = path.resolve(repository,'.'+url.pathname,url.pathname.endsWith('/')?'index.html':'');
  if (!file.startsWith(repository+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {
    return response.writeHead(404).end();
  }
  response.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  if (file===hostFile) {
    const source=fs.readFileSync(process.env.APEX_RUNTIME_HTML||hostFile,'utf8');
    assert.equal(source.split(anchor).length,2);
    return response.end(source.replace(anchor,anchor+hook));
  }
  const reference=process.env.APEX_RUNTIME_REFERENCE;
  const fallback=reference&&path.join(reference,path.relative(repository,file));
  response.end(fs.readFileSync(fallback&&fs.existsSync(fallback)?fallback:file));
});

function near(actual,expected,tolerance=1e-10) {
  assert(Math.abs(actual-expected)<=tolerance,'Expected '+expected+', received '+actual);
}
async function main() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page=await browser.newPage({viewport:{width:1420,height:920}});
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
    const url='http://127.0.0.1:'+server.address().port+stageUrl;
    await page.goto(url);
    await page.click('#exploreApex');
    const baseline = process.argv.includes('--baseline');
    await page.evaluate(()=>{ownershipTest.ensureAudio().catch(error=>{window.initializationError=error.message;});});
    await page.waitForFunction(()=>ownershipTest.state()==='running');
    const traces=await page.evaluate(async()=>{
      const h=ownershipTest;
      const bounded=promise=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio context transition did not settle')),3000))]);
      h.watch();
      function graph(mode){
        const from={source:'vol',target:'ebLevel'};
        const to={source:'node-level',target:'vol'};
        const constant={id:'node-level',kind:'constant',unit:'ratio',value:.65};
        setOwnershipGraph(mode==='both'||mode==='target'?[constant]:[],
          mode==='both'?[to,from]:mode==='target'?[to]:mode==='source'?[from]:[]);
      }
      const snap=()=>({
        base:h.wireManual('vol'),effective:h.wireRead('vol'),gain:h.gain(),context:h.state(),last:scheduledActual.at(-1),
        bayan:h.wireRead('ebLevel'),writes:scheduledActual.length
      });
      editOwnershipControl('vol',.8);
      const standalone=snap();
      graph('source');
      editOwnershipControl('vol',.4);
      const source=snap();
      editOwnershipControl('vol',.3);
      const sourceSecond=snap();
      graph('target');
      editOwnershipControl('vol',.45);
      const destination=snap();
      graph('both');
      const simultaneous=snap();
      graph('source');
      const disconnect=snap();
      await bounded(h.suspend());
      editOwnershipControl('vol',.9);
      editOwnershipControl('vol',.6);
      editOwnershipControl('vol',.31);
      const suspended=snap();
      await bounded(h.resume());
      const resumed=snap();
      const saved=h.presetSnapshot();
      saved.settings.vol='0.75';
      h.presetApply(saved);
      const restored=snap();
      return {standalone,source,sourceSecond,destination,simultaneous,disconnect,suspended,resumed,restored};
    });

    near(traces.standalone.last.value,.52);
    near(traces.source.effective,.4);
    near(traces.sourceSecond.effective,.3);
    near(traces.source.last.value,baseline?.52:.26);
    near(traces.sourceSecond.last.value,baseline?.26:.195);
    near(traces.destination.last.value,.65*.65);
    near(traces.simultaneous.bayan,.65);
    near(traces.disconnect.last.value,.45*.65);
    assert.equal(traces.suspended.context,'suspended');
    assert.equal(traces.resumed.context,'running');
    if(!baseline) {
      near(traces.suspended.last.value,.31*.65);
      near(traces.resumed.last.value,.31*.65);
      near(traces.restored.last.value,.75*.65);
      near(traces.sourceSecond.last.smoothing,.025);
      await page.waitForTimeout(400);
      near(await page.evaluate(()=>ownershipTest.gain()),.75*.65,1e-4);
    }

    await page.reload();
    await page.click('#exploreApex');
    const historical=await page.evaluate(()=>{
      const h=ownershipTest;
      const select=id=>document.getElementById(id);
      editOwnershipControl('eb7Scale','rast','change');
      editOwnershipControl('eb7Degrees','0,117,471,690');
      select('eb7Apply').click();
      const v7=h.presetSnapshot();
      delete v7.tuning;
      editOwnershipControl('eb7Scale','rast','change');
      h.presetApply(h.presetTranslate(v7).p);
      const v7Active=h.eb7Mode()[0];
      const ratios=[];
      for(const cents of [173.64,-179.625,-2400,2400,0.15625]){
        editOwnershipControl('eb6VoiceCents0',cents,'change');
        const saved=h.presetSnapshot();
        delete saved.tuning;
        if(select('eb2VoiceRatio0').selectedOptions[0]?.dataset.eb6==='custom'){
          select('eb2VoiceRatio0').selectedOptions[0].remove();
        }
        h.presetApply(h.presetTranslate(saved).p);
        ratios.push({
          desired:cents,display:Number(select('eb6VoiceCents0').value),
          effective:1200*Math.log2(Number(select('eb2VoiceRatio0').value))
        });
      }
      return {v7Active,ratios};
    });
    assert.equal(historical.v7Active,baseline?'rast':'custom');
    if(baseline) {
      assert.notEqual(historical.ratios[0].effective,historical.ratios[0].desired);
      console.log(JSON.stringify({baseline,chromium:browser.version(),traces,historical},null,2));
      return;
    }
    for(const sample of historical.ratios) {
      near(sample.effective,sample.desired);
      near(sample.display,sample.desired,.005001);
    }
    await page.click('#v12Tabs [data-tab="sound"]');
    await page.click('#eb9LegacyModes summary');
    await page.click('#eb7Audition');
    await page.waitForFunction(()=>document.querySelector('#eb7VoiceHz1').textContent.includes('117¢'));
    await page.fill('#eb7Degrees','0,120,500,700'); // Visible draft must not replace the applied 117-cent offset.
    await page.fill('#eb7Cents2','487.25'); // Committed custom table and independently adjusted offset both persist.
    const before=await page.evaluate(()=>({
      selection:ownershipTest.eb7Mode()[0],degrees:ownershipTest.eb7Mode()[2],text:document.querySelector('#eb7Degrees').value,
      intervals:[...Array(5)].map((_,i)=>document.querySelector('#eb7Cents'+i).value)
    }));
    page.once('dialog',dialog=>dialog.accept('ownership V7 round trip'));
    const downloading=page.waitForEvent('download');
    await page.click('#presetSave');
    const preset=fs.readFileSync(await (await downloading).path());
    await page.reload();
    await page.click('#exploreApex');
    await page.locator('#presetFile').setInputFiles({name:'ownership-round-trip.json',mimeType:'application/json',buffer:preset});
    await page.waitForFunction(()=>document.querySelector('#historyStatus').textContent.startsWith('Loaded ownership-round-trip.json'));
    const after=await page.evaluate(()=>({
      selection:ownershipTest.eb7Mode()[0],degrees:ownershipTest.eb7Mode()[2],text:document.querySelector('#eb7Degrees').value,
      intervals:[...Array(5)].map((_,i)=>document.querySelector('#eb7Cents'+i).value)
    }));
    assert.deepEqual(after,before);
    assert.deepEqual(after.degrees,[0,117,471,690]);
    await page.click('#v12Tabs [data-tab="sound"]');
    await page.click('#eb9LegacyModes summary');
    await page.click('#eb7Audition');
    await page.waitForFunction(()=>document.querySelector('#eb7VoiceHz1').textContent.includes('117¢')&&
      document.querySelector('#eb7VoiceHz2').textContent.includes('487.25¢'));
    const output=await Promise.all(['1','2'].map(i=>page.locator('#eb7VoiceHz'+i).innerText()));
    near(parseFloat(output[0]),220*2**(117/1200),.005);
    near(parseFloat(output[1]),220*2**(487.25/1200),.005);

    await page.evaluate(()=>{
      editOwnershipControl('vol',.8);
      setOwnershipGraph([{id:'node-level',kind:'multiplyAdd',a:.5,b:1,c:.6}],
        [{source:'node-level',target:'vol'},{source:'vol',target:'ebLevel'}]);
    });
    await page.click('#runtimeOwnership');
    const dialog=page.getByRole('dialog',{name:'Parameter ownership'});
    await dialog.getByRole('combobox',{name:'Compare parameter'}).selectOption('ebLevel');
    const row=key=>dialog.locator('[data-ownership-field="'+key+'"]').first().textContent();
    assert.equal(await row('base'),'0.8 ratio');
    assert.equal(await row('effective'),'1 ratio');
    assert.equal(await row('scheduled'),'0.65 gain');
    assert.equal(await row('clamp'),'Clamped at destination');
    assert.match(await row('routing'),/node-level>vol:in/);
    await dialog.getByRole('button',{name:'Freeze'}).click();
    await page.evaluate(()=>editOwnershipControl('vol',.3));
    await page.waitForTimeout(200);
    assert.equal(await row('base'),'0.8 ratio');
    await dialog.getByRole('button',{name:'Resume'}).click();
    assert.equal(await row('base'),'0.3 ratio');
    await dialog.getByRole('button',{name:'Close'}).click();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({chromium:browser.version(),traces,historical,v7:{before,after,output},inspector:{comparison:true,freeze:true}},null,2));
  } finally {
    await browser.close();
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
