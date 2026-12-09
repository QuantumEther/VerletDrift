const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), crypto=require('node:crypto');
const {execFileSync:exec}=require('node:child_process'), assert=require('node:assert/strict');
const lab=__dirname, repo=path.resolve(process.env.APEX_REPO||path.join(lab,'../VerletDrift'));
const dir=path.join(repo,'research/scientific-rebuild/fast-vehicle-poc/variable-terrain');
const entry='engine-sim-recorded-v9-electrobayan-z1-unified-library.html';
const files=[entry,'apex-radio.js','apex-acoustic-worker.mjs','apex-acoustic-analysis.mjs'];
const head='01b6bd620c78da735ec48677fe248c6ba5d5f83a', git=(...args)=>exec('git',['-C',repo,...args]);
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const save=(dest,value)=>fs.writeFileSync(dest,JSON.stringify(value,null,2));
const pw=require(require.resolve('playwright',{paths:[repo]}));
const recipe=require('./corpus.json'), bridge=require('./bridge.cjs');
function verify() {
  assert.equal(git('rev-parse','HEAD').toString().trim(),head);
  assert.equal(git('branch','--show-current').toString().trim(),'feature/electrobayan-v15-dg-r4');
  assert.match(git('remote','get-url','origin').toString(),/QuantumEther\/VerletDrift(?:\.git)?\s*$/);
  const ids={};
  for(const f of files){
    const buf=fs.readFileSync(path.join(dir,f));
    const rel=path.relative(repo,path.join(dir,f));
    assert(buf.equals(git('show',head+':'+rel)));
    ids[f]=sha(buf);
  }
  assert.equal(ids[entry],'941de0b432c07abd46eccf63d16c84b6803d914ec09c7f3d227cc2f7d78005fd');
  assert.equal(sha(fs.readFileSync(path.join(lab,'fixture/base.wav'))),require('./fixture-id.json').sha256);
  return ids;
}
async function trial(id,mode,stratum,stall) {
  const ids=verify(), out=path.join(lab,'runs',id);
  fs.mkdirSync(out,{recursive:false});
  const src=fs.readFileSync(path.join(dir,entry),'utf8');
  const body=mode==='OBS'?require('./observe.cjs').transform(src):src;
  const misses=new Set(),errors=[];
  const server=http.createServer((req,res)=>{
    const file=new URL(req.url,'http://localhost').pathname.slice(1);
    if(!files.includes(file)){misses.add(file);res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',file===entry?'text/html':'text/javascript');
    res.end(file===entry?body:fs.readFileSync(path.join(dir,file)));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/'+entry;
  let browser,context,page;
  try{
    browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||path.join(lab,'chromium.sh'),args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
    context=await browser.newContext({viewport:{width:1280,height:800}});page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    const cdp=await context.newCDPSession(page);
    await cdp.send('Debugger.enable');
    const line=body.split('\n').findIndex(l=>l.startsWith('let RADIO=null;'));
    assert(line>0);
    const point=await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:line});
    const ready=new Promise((resolve,reject)=>cdp.once('Debugger.paused',async d=>{
      try{
        const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:d.callFrames[0].callFrameId,expression:'window.probe=('+bridge.toString()+')()'});
        if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
        await cdp.send('Debugger.removeBreakpoint',point);await cdp.send('Debugger.resume');resolve();
      }catch(e){reject(e);}
    }));
    await Promise.all([page.goto(url),ready]);await cdp.detach();
    await page.evaluate(()=>probe.configure());
    await page.locator('#libraryFolder').setInputFiles(path.join(lab,'fixture'));
    await page.waitForFunction(()=>document.querySelector('#v17_eb')?.dataset.state==='ready',null,{timeout:20000});
    const before=await page.evaluate(()=>probe.state()), settings=await page.evaluate(()=>probe.settings()), anchors=await page.evaluate(()=>probe.anchors());
    assert.equal(before.vehicle.mode,'off');assert.equal(before.backend,'worklet');assert.equal(before.node,'AudioWorkletNode');
    assert.equal(before.count,31);assert(before.phaseEnabled&&!before.r4&&before.gate>.99);
    save(path.join(out,'prepared.json'),anchors);save(path.join(out,'settings.json'),settings);
    if(stratum==='vehicle'){
      await page.locator('#startBtn').evaluate(e=>e.click());
      await page.waitForFunction(()=>probe.state().vehicle.mode==='running',null,{timeout:15000});
    }
    await page.waitForTimeout(recipe.warmup_after_catch_ms);
    const active=await page.evaluate(()=>probe.state());
    if(stratum==='vehicle')assert(active.phaseWasOn&&active.liveRPM>0&&active.independent===0);
    console.log(id,active.backend,active.slots.join(' '),'omitted',active.omitted);
    const preClock=await page.evaluate(()=>probe.calibrate());
    if(mode==='OBS')await page.evaluate(limit=>window.observer.start(limit),id==='loss-check'?8:4096);
    const run=await page.evaluate(x=>probe.play(x),{stratum,stall,recipe});
    if(mode==='OBS')save(path.join(out,'observation.json'),await page.evaluate(()=>window.observer.finish()));
    run.preClock=preClock;run.postClock=await page.evaluate(()=>probe.calibrate());
    save(path.join(out,'replay.json'),run);
    const a=Math.round(run.begin*run.rate),b=Math.round(run.finish*run.rate);
    const capture=await page.evaluate(([a,b])=>probe.capture(a,b),[a,b]);
    for(const [name,track] of Object.entries(capture.tracks)){
      const bytes=Buffer.from(track.wav,'base64');fs.writeFileSync(path.join(out,name+'.wav'),bytes);delete track.wav;track.sha256=sha(bytes);
    }
    save(path.join(out,'capture.json'),capture);
    if(stratum==='vehicle'){
      await page.locator('#powerBtn').evaluate(e=>e.click());
      await page.waitForFunction(()=>probe.state().vehicle.mode==='off',null,{timeout:30000});
    }
    if(id.startsWith('g1-')){
      const end=await page.evaluate(()=>Math.floor(probe.state().rate*window.probe.audioTime()));
      const life=await page.evaluate(end=>probe.capture(null,end),end);
      for(const [name,t] of Object.entries(life.tracks)){
        const bytes=Buffer.from(t.wav,'base64');fs.writeFileSync(path.join(out,'lifecycle-'+name+'.wav'),bytes);delete t.wav;t.sha256=sha(bytes);
      }
      save(path.join(out,'lifecycle.json'),life);
    }
    if(id==='coverage')save(path.join(out,'coverage.json'),await require('./coverage.cjs')(page));
    const after=await page.evaluate(()=>probe.state()), cleanup=await page.evaluate(()=>probe.close());
    const manifest={id,mode,stratum,stall,head,source:ids,response:sha(body),settings:sha(JSON.stringify(settings)),prepared:sha(JSON.stringify(anchors)),
      fixture:require('./fixture-id.json').sha256,recipe:sha(fs.readFileSync(path.join(lab,'corpus.json'))),
      node:process.version,playwright:require(require.resolve('playwright/package.json',{paths:[repo]})).version,
      browser:browser.version(),os:require('node:os').release(),cpu:require('node:os').arch(),before,active,after,cleanup,errors,missing:[...misses]};
    await context.close();context=null;await browser.close();browser=null;manifest.cleanup.browserClosed=true;
    save(path.join(out,'manifest.json'),manifest);verify();
  }catch(e){
    const state=await page?.evaluate(()=>({status:document.getElementById('v17Summary')?.textContent,err:document.getElementById('v17Errors')?.textContent,state:window.probe?.state()})).catch(()=>null);
    save(path.join(out,'failure.json'),{error:e.stack,errors,state});throw e;
  }finally{await browser?.close();server.close();}
}
const [id,mode='REF',stratum='vehicle',fault='0']=process.argv.slice(2);
if(!id||!/^[-\w]+$/.test(id)||!['REF','OBS'].includes(mode)||!['vehicle','analytical'].includes(stratum)||!recipe.stall_ms.includes(+fault))throw Error('Usage: node run.cjs unique-id REF|OBS vehicle|analytical 0|20|50|100|200');
if(mode==='OBS' && !require('./g1.json').passed)throw Error('G1 required');
trial(id,mode,stratum,+fault).catch(e=>{console.error(e);process.exitCode=1;});
