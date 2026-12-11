'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..'),mount='/VerletDrift/';
const htmlProbe=`
window.inspectorProbe={WIRE19,STATE,studio,wirePrepareGraph,wireApply,wireEvaluate,wireFrame,wireRender,wireRead,
 presetSnapshot,presetApply,select:r=>WIRE19.panel.canvas.inspectCable(r)};
`;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  const source=fs.readFileSync(file);
  if(/stage-0[67]\/index\.html$/.test(file)){
    const anchor='histCommit();apexSessionSetup();apexWelcome();';
    assert.equal(source.toString().split(anchor).length,2);
    return res.end(source.toString().replace(anchor,anchor+htmlProbe));
  }
  res.end(source);
});

async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  const media=process.env.APEX_STAGE07_SCREENSHOTS;
  const series=[];
  try{
    for(const stage of [6,7]){
      const page=await browser.newPage({viewport:{width:1500,height:880}}),errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.goto('http://127.0.0.1:'+server.address().port+mount+'research/apex-composition-lab/stage-0'+stage+'/');
      await page.locator('#studioWelcome').click();
      await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
      const evidence=await page.evaluate(()=>{
        const host=window.inspectorProbe,{make,empty,link}=ApexStudioModel;
        const w={version:1,nodes:[
          {id:'node-duration',kind:'constant',unit:'s',value:.25},
          {id:'node-constant-2',kind:'constant',unit:'rpm',value:1200},
          {id:'node-old',kind:'map',inputUnit:'rpm',unit:'ratio',fromHigh:5000},
          {id:'node-clock',kind:'map',inputUnit:'ms',unit:'ms',fromHigh:2000,toHigh:1000}
        ],links:[{source:'gearFall',target:'node-old'}]};
        host.wireApply(host.wirePrepareGraph(w));
        const patch={...empty(),name:'Quantity inspection fixture',nodes:[
          make('e3-volume','gain',{gain:.3}),
          make('e3-constant','map',{min:0,max:1,low:.72,high:.9}),make('e3-out','output'),
          make('e3-pulse','midi'),make('e3-body','sample',{sound:'air'})],
          links:[{...link('node-constant-2','e3-volume','gain'),level:0},
            link('e3-volume','e3-out','audio'),link('e3-constant','e3-out','gain'),
            link('e3-pulse','e3-body','trigger'),link('e3-body','e3-out','audio')]};
        host.studio.restore(host.studio.prepare(patch));
        const initial=JSON.parse(JSON.stringify(host.presetSnapshot()));
        host.presetApply(initial);
        const loaded=JSON.parse(JSON.stringify(host.presetSnapshot()));
        const observed=[];
        const constant=host.WIRE19.nodes.get('node-constant-2');
        for(const rpm of [0,.5,1200,4200]){
          constant.value=rpm;
          host.wireEvaluate(0);
          observed.push(host.studio.signalMotion(host.studio.links()[0]).applied);
        }
        constant.value=1200;host.wireEvaluate(0);
        const describe=host.studio.signalMotion.bind(host.studio);
        window.diagnosticReads=0;
        host.studio.signalMotion=edge=>{
          if(new Error().stack.includes('quantity-inspector.js'))window.diagnosticReads++;
          return describe(edge);
        };
        host.select(host.studio.links()[0]);
        document.querySelector('#wireFit').click();
        return {wire:loaded.wireGraph,studio:loaded.studioPatch,roundTrip:JSON.stringify(initial)===JSON.stringify(loaded),observed};
      });
      assert(evidence.roundTrip);assert.deepEqual(evidence.observed,[0,.5,1,1]);
      if(stage===6&&media)await page.screenshot({path:path.join(media,'stage-06-inspector.png')});
      if(stage===7){
        const section=page.locator('details.quantity-diagnostics');
        const field=key=>section.locator('[data-field="'+key+'"]');
        await section.locator(':scope > summary').click();
        assert.match(await field('Classification').textContent(),/Incompatible dimensions/);
        assert.match(await field('Source').textContent(),/Rotational speed · rpm/);
        assert.match(await field('Destination').textContent(),/Amplitude gain/);
        assert.match(await field('Runtime rule').textContent(),/Saved raw connection/);
        assert.match(await field('Existing operations').textContent(),/level 0 is ignored/);
        assert.match(await field('Source value').textContent(),/1,200 rpm/);
        assert.match(await field('Effective destination').textContent(),/^Parameter target · 1 fraction$/);
        assert.match(await field('Range').textContent(),/Clamped now/);
        await section.locator(':scope > summary').click();
        const reads=await page.evaluate(()=>window.diagnosticReads);
        await page.waitForTimeout(480);
        assert.equal(await page.evaluate(()=>window.diagnosticReads),reads);
        await page.evaluate(()=>{
          const h=inspectorProbe;
          h.select(h.WIRE19.routes[0]);
        });
        await section.locator(':scope > summary').click();
        assert.match(await field('Runtime rule').textContent(),/saved raw numeric transfer/);
        assert.match(await field('Classification').textContent(),/Legacy numeric mapping/);
        await page.evaluate(()=>inspectorProbe.WIRE19.panel.canvas.inspectNode('node-duration'));
        if(!await section.evaluate(el=>el.open))await section.locator(':scope > summary').click();
        const compare=section.getByText('Compare another input',{exact:true});
        await compare.click();
        const select=section.getByLabel('Destination port');
        await select.locator('option').first().waitFor({state:'attached'});
        // Switch to the millisecond mapper explicitly even if multiple maps share labels.
        const candidates=await select.locator('option').evaluateAll(items=>items.filter(o=>o.textContent.includes('Map Range')).map(o=>o.value));
        let converted=false;
        for(const value of candidates){
          await select.selectOption(value);
          const result=await section.getByRole('status').textContent();
          if(result.includes('Convertible representation')&&result.includes('automatic unit adapter'))converted=true;
        }
        assert(converted);
        await page.evaluate(()=>inspectorProbe.select(inspectorProbe.studio.links()[0]));
        if(!await section.evaluate(el=>el.open))await section.locator(':scope > summary').click();
        if(media)await page.screenshot({path:path.join(media,'stage-07-inspector.png')});
        await page.getByRole('button',{name:'Inspector',exact:true}).click();
        const hiddenReads=await page.evaluate(()=>window.diagnosticReads);
        await page.waitForTimeout(480);
        assert.equal(await page.evaluate(()=>window.diagnosticReads),hiddenReads);
        await page.getByRole('button',{name:'Inspector',exact:true}).click();
      }
      await page.evaluate(()=>{
        const h=inspectorProbe;
        window.fixtureEvent=null;
        h.WIRE19.panel.dialog.addEventListener('apex-signal-event',event=>{
          const {id,kind,payload,accepted}=event.detail;
          window.fixtureEvent={id,kind,payload,accepted};
        },{once:true});
        h.studio.action(h.studio.nodes().get('e3-pulse')).click();
      });
      await page.waitForFunction(()=>window.fixtureEvent?.accepted===true);
      const pass=await page.evaluate(async()=>{
        const h=inspectorProbe,{make,empty,link,compile}=ApexStudioModel;
        const ctx=new OfflineAudioContext(2,24000,48000);
        const engine=new ApexStudioAudio(ctx,ctx.destination,{taps:()=>({}),listen:()=>{},
          snapshot:()=>({running:false,speed:0})});
        const sample=make('e3-fixture','sample',{sound:'air',intensity:.65,amplitude:.8}),
          gain=make('e3-gain','gain',{gain:.5}),out=make('e3-out','output');
        const graph=compile({...empty(),nodes:[sample,gain,out],
          links:[link(sample.id,gain.id,'audio'),link(gain.id,out.id,'audio')]},()=>false);
        engine.reconcile(graph);engine.update(graph,(n,k)=>n.params[k]);
        engine.strike(sample,sample.params,.7,60,.1,'fixture');
        const pcm=await ctx.startRendering();
        const samples=new Float32Array(pcm.length*2);
        samples.set(pcm.getChannelData(0));samples.set(pcm.getChannelData(1),pcm.length);
        const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',samples.buffer))]
          .map(x=>x.toString(16).padStart(2,'0')).join('');
        const peak=samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
        engine.dispose();
        // Compare closed-inspector host passes using the same small prepared graph.
        // Artificial batches isolate scalar-frame work from browser frame scheduling.
        h.WIRE19.panel.dialog.close();
        const readsBefore=window.diagnosticReads;
        const timing=[];
        for(let pass=0;pass<9;pass++){
          const start=performance.now();
          for(let i=0;i<3000;i++)h.wireFrame(1/60,1,1/60);
          timing.push(performance.now()-start);
        }
        return {hash,peak,timing,after:h.presetSnapshot(),closedReadDelta:window.diagnosticReads-readsBefore,
          event:window.fixtureEvent};
      });
      assert(pass.peak>.001);assert.equal(pass.closedReadDelta,0);
      assert.deepEqual(errors,[]);
      assert.deepEqual(pass.after.studioPatch,evidence.studio);
      assert.deepEqual(pass.after.wireGraph,evidence.wire);
      delete pass.after;
      series.push({stage,evidence,...pass});
      await page.close();
    }
    assert.deepEqual(series[0].evidence,series[1].evidence);
    assert.equal(series[0].hash,series[1].hash);
    assert.deepEqual(series[0].event,series[1].event);
    console.log(JSON.stringify({chromium:browser.version(),series},null,2));
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
