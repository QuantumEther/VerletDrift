'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const repo=path.resolve(__dirname,'../../..');
const labPath='/research/apex-composition-lab/stage-07-phase-iv/';
const allowedSibling='/research/apex-composition-lab/stage-07/quantities.js';
const server=http.createServer((request,response)=>{
  try{
    const pathname=new URL(request.url,'http://localhost').pathname;
    const filename=path.resolve(repo,'.'+pathname);
    if(!(filename.startsWith(__dirname+path.sep)||pathname===allowedSibling))return response.writeHead(404).end();
    const data=fs.readFileSync(filename);
    response.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(filename)]||'application/octet-stream');
    response.end(data);
  }catch(error){response.writeHead(404).end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      const proto=AudioBufferSourceNode.prototype,start=proto.start;
      proto.start=function(...args){
        const signal=this.buffer?.getChannelData(0);
        window.scheduledFeedback={sampleRate:this.buffer?.sampleRate,frames:signal?.length,
          firstSample:signal?.[0],scheduledClock:args[0],context:this.context.state};
        return start.apply(this,args);
      };
    });
    const base='http://127.0.0.1:'+server.address().port+labPath;
    await page.goto(base+'feedback.html');
    await page.waitForFunction(()=>document.getElementById('status')?.textContent.includes('192,000'));
    assert.equal(await page.locator('canvas').count(),4);
    await page.click('#play');
    await page.waitForFunction(()=>window.scheduledFeedback?.frames===192000);
    const scheduled=await page.evaluate(()=>window.scheduledFeedback);
    assert.equal(scheduled.context,'running');
    assert.equal(scheduled.sampleRate,48000);
    assert(Math.abs(scheduled.firstSample-.10373817)<1e-6);
    await page.click('#stop');
    assert.match(await page.locator('#status').textContent(),/stopped/);
    const download=page.waitForEvent('download');await page.click('#download');
    const generated=await download;
    assert.equal(generated.suggestedFilename(),'apex-resonators-fixture.wav');
    const audio=fs.readFileSync(await generated.path());
    assert.equal(audio.subarray(0,4).toString(),'RIFF');
    assert.equal(audio.readUInt32LE(24),48000);
    assert.equal(audio.readUInt32LE(40),192000*2);
    fs.writeFileSync(path.join(__dirname,'feedback-reference.wav'),audio);
    await page.fill('#delay','0');await page.click('#render');
    assert.match(await page.locator('#status').textContent(),/Algebraic loop/);
    await page.fill('#delay','2');await page.fill('#coupling','0');await page.click('#render');
    assert.match(await page.locator('#peakModes').textContent(),/B peak 0\.0000.*C peak 0\.0000/);
    await page.setViewportSize({width:768,height:790});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.goto(base+'bridge.html');
    await page.waitForFunction(()=>document.querySelectorAll('#trace tr').length===2);
    assert.match(await page.locator('#trace tr').last().textContent(),/0\.500/);
    await page.click('#conflict');
    assert.match(await page.locator('#bridgeStatus').textContent(),/Writer conflict/);
    await page.click('#gap');await page.click('#next');
    assert.match(await page.locator('#trace tr').last().textContent(),/Manual base0\.800/);
    await page.fill('#baseGain','.72');await page.click('#applyBridge');await page.click('#next');
    assert.match(await page.locator('#trace tr').last().textContent(),/Manual base0\.720/);
    await page.click('#undoBridge');await page.click('#next');
    assert.match(await page.locator('#trace tr').last().textContent(),/Manual base0\.800/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(__dirname,'feedback-browser-results.json'),JSON.stringify({
      browser:browser.version(),scheduled,downloadBytes:audio.length,plots:4,digitalCheck:true,
      vector:['viewport 1280 × 800','viewport 768 × 790','algebraic loop rejection','uncoupled neighbour silence','conflict','missing publication fallback','draft apply','undo']
    },null,2)+'\n');
    console.log('PASS browser playback scheduling, plots, WAV download and publication interactions');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
