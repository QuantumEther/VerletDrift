// Offline delivery check. Does not start the measured instrument.
const path=require('node:path'),assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const repo=process.env.APEX_REPO||path.join(__dirname,'../VerletDrift');
const {chromium}=require(require.resolve('playwright',{paths:[repo]}));
(async()=>{
  const types={'.wav':'audio/wav','.html':'text/html','.js':'text/javascript'};
  const server=http.createServer((req,res)=>{
    const name=new URL(req.url,'http://localhost').pathname;
    if(!/^\/(?:index\.html|series\.js|viewer\.js|runs\/[\w-]+\/(?:final|engine_pre_fx)\.wav)$/.test(name)){res.writeHead(404).end();return;}
    const file=path.join(__dirname,name),data=fs.readFileSync(file);
    const headers={'Content-Type':types[path.extname(file)],'Accept-Ranges':'bytes'};
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    if(range){
      const start=+range[1],end=range[2]?Math.min(+range[2],data.length-1):data.length-1;
      res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${data.length}`,'Content-Length':end-start+1});res.end(data.subarray(start,end+1));
    }else{res.writeHead(200,{...headers,'Content-Length':data.length});res.end(data);}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||path.join(__dirname,'chromium.sh')});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
    assert.equal(await page.locator('#run option').count(),6);
    await page.locator('#focus').click();assert.match(await page.locator('#span').textContent(),/1280–1680/);
    for(const run of await page.locator('#run option').evaluateAll(options=>options.map(o=>o.value))){
      await page.locator('#run').selectOption(run);
      for(const tap of ['final','engine_pre_fx']){
        await page.locator('#tap').selectOption(tap);
        await page.waitForFunction(()=>document.querySelector('audio').duration>=2.9);
      }
    }
    await page.locator('#run').selectOption('stall-200-analytical-obs');
    await page.locator('#focus').click();
    await page.waitForFunction(()=>document.querySelector('audio').duration>=2.9);
    const c=page.locator('#plot');await c.click({position:{x:500,y:60}});
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>1.2,null,{timeout:3000});
    await page.locator('#traces input').first().uncheck();
    assert.deepEqual(errors,[]);console.log('Offline viewer passed: six recordings, both WAV taps, zoom, trace selection and audio seeking.');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
