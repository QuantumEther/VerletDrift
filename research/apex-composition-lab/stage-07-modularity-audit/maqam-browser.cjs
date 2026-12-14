const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--mute-audio']});
  try{
    const page=await b.newPage({viewport:{width:1440,height:960}});
    page.setDefaultTimeout(6500);
    const repo=process.env.APEX_HTTP||'http://127.0.0.1:3972/research/apex-composition-lab/';
    const results={browser:b.version()};
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(repo+'stage-07/');
    await page.click('#exploreApex');
    await page.click('#v12Tabs [data-tab="sound"]');
    await page.click('#eb9LegacyModes summary');
    const tone=page.locator('#eb7VoiceHz1');
    await page.click('#eb7Audition');
    await page.waitForFunction(()=>!document.querySelector('#eb7VoiceHz1').textContent.includes('—'));
    assert.match(await tone.innerText(),/269.29 Hz · 350¢ · SINE/);
    const rast=await tone.innerText();
    await page.selectOption('#eb7Scale','hijaz');
    await page.waitForFunction(()=>document.querySelector('#eb7VoiceHz1').textContent.includes('100¢'));
    const hijaz=await tone.innerText();
    await page.fill('#eb7Degrees','0,177.25,350,700,999');
    await page.click('#eb7Apply');
    await page.waitForFunction(()=>document.querySelector('#eb7VoiceHz1').textContent.includes('177.25¢'));
    const custom=await tone.innerText();
    await page.selectOption('#eb2Preset','modal-rast');
    await page.fill('#eb6VoiceCents1','284.125');
    await page.locator('#eb6VoiceCents1').press('Tab');
    const v6=await page.inputValue('#eb2VoiceRatio1');
    page.once('dialog',d=>d.accept('Maqam audit fixture'));
    const saved=page.waitForEvent('download');
    await page.click('#presetSave');
    const preset=fs.readFileSync(await (await saved).path());
    await page.screenshot({path:'maqam-original.jpg',quality:84});
    await page.reload();await page.click('#exploreApex');
    await page.click('#v12Tabs [data-tab="sound"]');
    await page.click('#eb9LegacyModes summary');
    await page.locator('#presetFile').setInputFiles({name:'maqam-audit.json',mimeType:'application/json',buffer:preset});
    await page.waitForFunction(()=>document.querySelector('#historyStatus').textContent.startsWith('Loaded maqam-audit.json'));
    const restored=await page.evaluate(()=>({
      v7Text:document.querySelector('#eb7Degrees').value,
      v7ActiveInfo:document.querySelector('#eb7Info').textContent,
      v7Interval:document.querySelector('#eb7Cents1').value,
      v6Text:document.querySelector('#eb6VoiceCents1').value,
      v6Ratio:document.querySelector('#eb2VoiceRatio1').value
    }));
    await page.click('#eb9LegacyModes summary');
    await page.waitForFunction(()=>!document.querySelector('#eb7On').checked);
    results.production={rast,hijaz,custom,v6,restored,closeDisables:true};
    await page.goto(repo+'stage-07-modularity-audit/maqam.html');
    await page.waitForSelector('#voiceRows tr');
    await page.click('#hear');
    assert.equal(await page.innerText('#hear'),'Stop sound');
    await page.locator('[data-side=graph]').click();
    assert.equal(await page.locator('[data-side=graph]').getAttribute('aria-pressed'),'true');
    await page.locator('#graphFile').setInputFiles('maqam-graph.json');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('loaded'));
    await page.fill('#degrees','0,177.25,350,700,999');await page.click('#apply');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('applied'));
    await page.selectOption('#play','chord');
    await page.selectOption('#rootMode','fixed');
    await page.waitForFunction(()=>document.querySelectorAll('#voiceRows tr')[1]?.textContent.includes('243.718'));
    await page.click('#hear');
    await page.locator('#graphFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('retained'));
    await page.click('#reset');
    await page.screenshot({path:'maqam-experiment.jpg',quality:86});
    assert.deepEqual(errors,[]);
    results.lab={voiceCount:await page.locator('#voiceRows tr').count(),audition:true,switch:true,validImport:true,invalidRetains:true,custom:true};
    fs.writeFileSync('maqam-browser.json',JSON.stringify(results,null,2)+'\n');console.log(results);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
