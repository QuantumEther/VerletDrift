const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'../../..');
const route='/VerletDrift/research/apex-composition-lab/stage-05/';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice('/VerletDrift/'.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');fs.createReadStream(file).pipe(res);
});
const n=(id,kind,params={})=>({id:'e3-'+id,kind,params});
const e=(source,target,port,level=1)=>({source:'e3-'+source,target:'e3-'+target,port,level});
const patch={
  version:4,name:'Motion measurements',
  nodes:[n('fire','manual'),n('offset','map',{max:1,low:-3,high:-3}),n('silent','map',{max:1,low:0,high:0}),
    n('over','map',{max:1,low:100,high:100}),n('voice','resonator',{decay:8,intensity:.95}),
    n('sum','mixer'),n('alternate','gain',{gain:.8}),n('main','output')],
  links:[e('fire','voice','trigger'),e('offset','voice','bend'),e('over','alternate','gain'),
    e('voice','sum','audio'),e('voice','alternate','audio',.25),e('sum','main','audio'),e('alternate','main','audio')]
};
patch.nodes.push(n('pan','panner'));patch.links.push(e('silent','pan','pan'));

async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    page.setDefaultTimeout(6500);
    await page.addInitScript(()=>{
      Object.defineProperty(window,'ApexFlow',{set(Base){this.FlowImpl=class extends Base{constructor(...args){super(...args);window.testFlow=this;}};},
        get(){return this.FlowImpl;}});
    });
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    await page.locator('#studioWelcome').click();
    const tab=page.locator('button[data-view=patch]');
    if(await tab.count())await tab.click();
    const importPatch=data=>page.locator('#studioImportFile').setInputFiles({name:'motion.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    await importPatch(patch);
    const edge=id=>page.locator('[data-motion-edge="'+id+'"]');
    const hit=id=>page.locator('.wire-canvas-hit[data-route="'+id+'"]');
    await page.locator('#wireFit').click();
    await page.waitForFunction(()=>document.querySelector('[data-motion-edge="e3-offset>e3-voice:bend"]')?.dataset.signalState==='negative');
    assert.equal(await edge('e3-over>e3-alternate:gain').getAttribute('data-signal-state'),'outside');
    assert.equal(await edge('e3-silent>e3-pan:pan').getAttribute('data-signal-state'),'zero');
    const event=edge('e3-fire>e3-voice:trigger');
    assert.equal(await event.locator('.apex-flow-arrows path').count()>0,true);
    await page.evaluate(()=>{
      document.querySelector('#wire19Panel').addEventListener('apex-signal-event',({detail})=>{
        window.testDispatch={accepted:detail.accepted,highlighted:document.querySelector('article[data-endpoint=e3-voice]').classList.contains('apex-event-accepted')};
      },{once:true});
    });
    await page.locator('[data-endpoint=e3-fire]').getByRole('button',{name:'Fire event',exact:true}).click();
    const packet=page.locator('[data-motion-packet="e3-fire>e3-voice:trigger"]').first();
    await packet.waitFor({state:'visible'});
    const start=await packet.getAttribute('transform');
    assert.deepEqual(await page.evaluate(()=>window.testDispatch),{accepted:true,highlighted:true});
    await page.waitForFunction(old=>document.querySelector('[data-motion-packet="e3-fire>e3-voice:trigger"]').getAttribute('transform')!==old,start);
    const reading=await page.waitForFunction(()=>{
      const a=testFlow.meter.readings.get('e3-voice>e3-sum:audio'),b=testFlow.meter.readings.get('e3-voice>e3-alternate:audio');
      return a?.rms>.0002&&b?.rms>0?{loud:a.rms,quiet:b.rms}:false;
    });
    const {loud,quiet}=await reading.jsonValue();
    assert(Math.abs(quiet/loud-.25)<.015,'Level follows actual post-gain branch');
    console.log('Same source, two post-gain branches. RMS ratio:',(quiet/loud).toFixed(3));
    await hit('e3-voice>e3-alternate:audio').dispatchEvent('click');
    await page.waitForFunction(()=>document.querySelector('[data-motion-inspector]')?.textContent.includes('dBFS'));
    assert.match(await page.locator('[data-motion-inspector]').textContent(),/gain 0\.25/);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-motion-edge="e3-offset>e3-voice:bend"] .apex-flow-signal')).display==='none');
    assert.equal(await event.locator('.apex-flow-arrows path').count()>0,true);
    await page.emulateMedia({reducedMotion:'no-preference'});
    const dense={...patch,name:'Meter budget patch',nodes:[n('fire','manual'),n('voice','resonator',{decay:9,intensity:.95}),n('main','output')],
      links:[e('fire','voice','trigger')]};
    for(let i=0;i<16;i++){dense.nodes.push(n('send'+i,'gain'));dense.links.push(e('voice','send'+i,'audio'),e('send'+i,'main','audio'));}
    await page.locator('#studioSilence').click();
    await importPatch(dense);
    await page.locator('#wireFit').click();
    const budget=await page.waitForFunction(()=>[...document.querySelectorAll('[data-motion-edge][data-type=audio]')].length===32&&testFlow.meter.slots.length,
      undefined,{timeout:14000});
    assert.equal(await budget.jsonValue(),6);
    await page.locator('#acHear').click();
    const active=await page.evaluate(async()=>{
      const flow=testFlow,began=performance.now();
      let writes=0;const frameCosts=[];
      const monitor=new MutationObserver(rows=>{writes+=rows.length;});
      monitor.observe(document.querySelector('#wireCanvasSvg'),{subtree:true,attributeFilter:['d']});
      const render=flow.render.bind(flow);
      flow.render=now=>{const start=performance.now();render(now);frameCosts.push(performance.now()-start);};
      await new Promise(r=>setTimeout(r,500));
      monitor.disconnect();flow.render=render;
      frameCosts.sort((a,b)=>a-b);
      return {ms:Math.round(performance.now()-began),geometryWrites:writes,frames:frameCosts.length,
        renderP95ms:Number((frameCosts[Math.floor(frameCosts.length*.95)]??0).toFixed(2))};
    });
    assert.equal(active.geometryWrites,0);
    assert(active.frames>0,'The dense graph draws real branch activity');
    console.log('Dense active observation:',active);
    await page.locator('#studioSilence').click();
    await page.waitForTimeout(550);
    const idle=await page.evaluate(async()=>{
      let writes=0;
      const m=new MutationObserver(rows=>{writes+=rows.length;});
      m.observe(document.querySelector('#wireCanvasSvg'),{subtree:true,attributeFilter:['d']});
      let frames=0;const tick=testFlow.render.bind(testFlow);testFlow.render=t=>{frames++;tick(t);};
      await new Promise(r=>setTimeout(r,450));m.disconnect();testFlow.render=tick;
      return {geometryWrites:writes,meterSlots:testFlow.meter.slots.length,animationFrames:frames};
    });
    assert.equal(idle.geometryWrites,0);assert.equal(idle.meterSlots,6);assert.equal(idle.animationFrames,0);
    console.log('Dense 32-audio-cable graph, 450 ms silent observation:',idle);
    await page.locator('button[data-view=performance]').click();
    await page.waitForFunction(()=>!testFlow.timer&&!testFlow.meter.slots.length);
    assert.deepEqual(errors,[]);
    console.log('PASS directional arrows, actual event and acceptance, signed and range states, bounded post-gain branch levels, reduced motion, hidden view cleanup');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
