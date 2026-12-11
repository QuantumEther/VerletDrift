'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const stage='research/apex-composition-lab/stage-07/';
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const api=`window.testHost={WIRE19,studio,wireStockScope,wirePrepareGraph,wireApply,wireEvaluate,
 wireEvaluateNode,wireChange,presetSnapshot,presetApply,histMove};`;
const media=process.env.APEX_M2_SCREENSHOTS;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  const content=fs.readFileSync(file);
  res.end(file===path.join(root,stage,'index.html')?content.toString().replace(anchor,anchor+api):content);
});
const close=(a,b,tolerance=1e-9)=>assert(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1500,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+stage);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.evaluate(()=>{
      const h=testHost,{make,link,empty}=ApexStudioModel;
      const constant=(id,unit,value,quantity)=>({id:'node-'+id,kind:'constant',unit,value,quantity});
      const map=(id,inputUnit,unit,fromHigh,toHigh,inputQuantity,quantity)=>({id:'node-'+id,kind:'map',inputUnit,
        unit,fromLow:0,fromHigh,toLow:0,toHigh,inputQuantity,quantity});
      const nodes=[
        constant('seconds','s',.25),constant('milliseconds','ms',250),
        constant('rotation','rpm',1200),constant('accel','rate:rpm',.3),
        constant('alt-accel','rate:rev/s',.005),
        constant('fraction','ratio',.35,'Amplitude gain'),constant('percent','percent',35,'Amplitude gain'),
        map('read-ms','ms','ms',1000,1000),map('manual-s','ms','s',1000,1),
        map('read-percent','percent','percent',100,100,'Amplitude gain','Amplitude gain'),
        map('number','scalar','scalar',1,1),
        map('manual-number','rate:rpm','scalar',1,1)
      ];
      h.wireApply(h.wirePrepareGraph({version:2,nodes,links:[
        {source:'node-milliseconds',target:'node-manual-s'}, {source:'node-accel',target:'node-manual-number'}
      ]}));
      const patch={...empty(),name:'Comparable delay patch',nodes:[
        make('e3-event','manual'),make('e3-sample','sample',{sound:'air'}),
        make('e3-delay','delay',{time:.8}),make('e3-out','output'),
        make('e3-map','map',{min:0,max:1,low:0,high:1}),
        make('e3-curve','curve',{min:0,max:1,low:0,high:1,interpolation:'linear',points:[[0,0],[1,1]],outside:'extend'})
      ],links:[link('e3-event','e3-sample','trigger'),link('e3-sample','e3-delay','audio'),link('e3-delay','e3-out','audio'),
        link('node-manual-s','e3-delay','time'),{...link('node-rotation','e3-out','gain'),level:0}]};
      h.studio.restore(h.studio.prepare(patch));
      window.m2Baseline=h.presetSnapshot();
      window.drawRoute=(from,to,port)=>h.WIRE19.panel.canvas.link(from,to,port);
      window.route=(from,to)=>h.studio.links().find(l=>l.source===from&&l.target===to);
      window.readRoute=(from,to)=>h.studio.signalMotion(route(from,to));
      h.WIRE19.panel.canvas.inspectCable(route('node-manual-s','e3-delay'));
      document.querySelector('#wireFit').click();
    });
    const wired=await page.evaluate(()=>{
      const h=testHost;
      drawRoute('node-seconds','node-read-ms','in');
      drawRoute('node-fraction','node-read-percent','in');
      drawRoute('node-milliseconds','e3-delay','time');
      drawRoute('node-milliseconds','e3-sample','attack');
      const settled=h.presetSnapshot();
      const native=h.WIRE19.routes.find(l=>l.source==='node-seconds');
      const percent=h.WIRE19.routes.find(l=>l.source==='node-fraction');
      const adapted=route('node-milliseconds','e3-delay'),latched=route('node-milliseconds','e3-sample');
      const beforeGain=readRoute('node-rotation','e3-out');
      const rejected=h.studio.portError('node-rotation','e3-delay','time');
      const values=[h.WIRE19.values.get('node-read-ms'),h.WIRE19.values.get('node-read-percent'),
        h.studio.signalMotion(adapted).applied,h.studio.signalMotion(latched).applied,beforeGain.applied];
      const saved=JSON.parse(JSON.stringify(settled));h.presetApply(saved);
      const roundTrip=JSON.stringify(h.presetSnapshot())===JSON.stringify(settled);
      const unsupported=structuredClone(saved);
      unsupported.studioPatch.links.find(l=>l.binding?.kind==='unit').binding.to='rpm';
      let tampered;
      try{h.presetApply(unsupported);}catch(e){tampered=e.message;}
      h.histMove(-1);
      const undone=!route('node-milliseconds','e3-sample');
      h.histMove(1);
      const redone=route('node-milliseconds','e3-sample')?.binding?.kind==='unit';
      h.WIRE19.panel.canvas.inspectCable(route('node-milliseconds','e3-delay'));
      return {native:native.binding,percent:percent.binding,adapted:adapted.binding,latched:latched.binding,
        values,rejected,roundTrip,undone,redone,tampered,versions:[saved.wireGraph.version,saved.studioPatch.version],legacyUnbound:!route('node-rotation','e3-out').binding,
        noRuntimeFields:saved.wireGraph.links.every(l=>!Object.hasOwn(l,'scale'))&&saved.studioPatch.links.every(l=>!Object.hasOwn(l,'scale'))};
    });
    assert.equal(wired.native.kind,'unit');assert.equal(wired.percent.kind,'unit');assert.equal(wired.adapted.kind,'unit');
    assert.deepEqual(wired.values,[250,35,.25,.25,1]);
    assert.deepEqual(wired.versions,[3,5]);
    assert.match(wired.rejected,/explicit Map Range/);
    assert(wired.legacyUnbound&&wired.roundTrip&&wired.undone&&wired.redone&&wired.noRuntimeFields);
    assert.match(wired.tampered,/does not match/);
    const diagnostics=page.locator('.quantity-diagnostics');
    if(!await diagnostics.evaluate(e=>e.open))await diagnostics.locator(':scope > summary').click();
    const field=name=>diagnostics.locator('[data-field="'+name+'"]');
    assert.equal(await field('Source value').textContent(),'250 ms');
    assert.equal(await field('Converted value').textContent(),'0.25 s');
    assert.match(await field('Effective destination').textContent(),/0.25 s/);
    assert.match(await field('Runtime rule').textContent(),/Unit conversion/);
    assert.doesNotMatch(await field('Range').textContent(),/Clamped now/);
    const magnitude=async(source,target,key,reference)=>{
      await page.evaluate(id=>testHost.WIRE19.panel.canvas.inspectNode(id),source);
      if(!await diagnostics.evaluate(e=>e.open))await diagnostics.locator(':scope > summary').click();
      await diagnostics.getByText('Compare another input',{exact:true}).click();
      const select=diagnostics.getByLabel('Destination port');
      await select.selectOption(await select.locator('option[data-endpoint="'+target+'"][data-port="'+key+'"]').getAttribute('value'));
      await diagnostics.getByLabel('Magnitude reference unit').selectOption(reference);
      await diagnostics.getByRole('button',{name:'Connect with MagnitudeIn'}).click();
    };
    await magnitude('node-accel','node-number','in','rpm/s');
    await magnitude('node-alt-accel','e3-map','value','rpm/s');
    await magnitude('node-alt-accel','e3-curve','value','rpm/s');
    const extracted=await page.evaluate(()=>{
      const h=testHost;
      const stock=h.WIRE19.routes.find(l=>l.target==='node-number');
      const get=id=>h.studio.signalMotion(route('node-alt-accel',id)).value;
      const saved=JSON.parse(JSON.stringify(h.presetSnapshot()));h.presetApply(saved);
      return {wire:h.WIRE19.values.get('node-number'),oldMap:h.WIRE19.values.get('node-manual-number'),
        studio:[get('e3-map'),get('e3-curve')],ref:stock.binding.referenceUnit,
        roundTrip:JSON.stringify(saved)===JSON.stringify(h.presetSnapshot())};
    });
    close(extracted.wire,.3);close(extracted.oldMap,.3);
    for(const value of extracted.studio)close(value,.3);
    assert(extracted.roundTrip&&extracted.ref==='rpm/s');
    await page.evaluate(()=>{
      const h=testHost;
      h.studio.action(h.studio.nodes().get('e3-event')).click();
    });
    await page.waitForFunction(()=>Boolean(testHost.studio.motionAudio()));
    const event=await page.evaluate(async()=>{
      const h=testHost,player=h.studio.motionAudio();
      const result=new Promise(resolve=>{
        const original=player.strike;
        player.strike=function(node,params,...args){
          player.strike=original;
          const value=original.call(player,node,params,...args);
          resolve({attack:params.attack,accepted:typeof value!=='string'});
          return value;
        };
      });
      h.studio.action(h.studio.nodes().get('e3-event')).click();
      return result;
    });
    assert.deepEqual(event,{attack:.25,accepted:true});
    await page.waitForFunction(()=>Math.abs(testHost.studio.motionAudio().processors.get('e3-delay').fx.delayTime.value-.25)<.001);
    const comparison=await page.evaluate(async()=>{
      const h=testHost,adapted=readRoute('node-milliseconds','e3-delay').applied;
      const {make,link,compile,empty}=ApexStudioModel;
      const current=h.presetSnapshot();
      h.presetApply(m2Baseline);
      const manual=readRoute('node-manual-s','e3-delay').applied;
      h.presetApply(current);
      async function render(time){
        const ctx=new OfflineAudioContext(2,36000,48000);
        const engine=new ApexStudioAudio(ctx,ctx.destination,{taps:()=>({}),listen:()=>{},snapshot:()=>({running:false,speed:0})});
        const nodes=[make('e3-sample','sample',{sound:'air'}),make('e3-delay','delay',{time}),make('e3-out','output')];
        const graph=compile({...empty(),nodes,links:[link(nodes[0].id,nodes[1].id,'audio'),link(nodes[1].id,nodes[2].id,'audio')]},()=>false);
        engine.reconcile(graph);engine.update(graph,(n,k)=>n.params[k]);
        engine.strike(nodes[0],nodes[0].params,.85,60,.2,'controlled');
        const buffer=await ctx.startRendering();
        engine.dispose();return buffer;
      }
      const a=await render(manual),b=await render(adapted);
      let maxDelta=0,peak=0,power=0,onset=null;
      for(let ch=0;ch<2;ch++){
        const left=a.getChannelData(ch),right=b.getChannelData(ch);
        for(let j=0;j<left.length;j++){
          const v=left[j];maxDelta=Math.max(maxDelta,Math.abs(v-right[j]));
          peak=Math.max(peak,Math.abs(v));power+=v*v;
          if(Math.abs(v)>1e-4&&(onset===null||j<onset))onset=j;
        }
      }
      return {manual,adapted,maxDelta,peak,RMS:Math.sqrt(power/(a.length*2)),onsetFrame:onset,frames:a.length,rate:a.sampleRate};
    });
    assert.equal(comparison.manual,.25);assert.equal(comparison.adapted,.25);
    assert.equal(comparison.maxDelta,0);assert(comparison.peak>.001);assert(comparison.onsetFrame>0);
    const transformed=await page.evaluate(()=>{
      const h=testHost,{make,link}=ApexStudioModel;
      const prior=structuredClone(h.presetSnapshot().studioPatch);
      const data=structuredClone(prior);
      data.nodes.push(make('e3-reverse','map',{min:3000,max:0,low:0,high:1}),
        make('e3-over','curve',{min:0,max:1000,low:0,high:1,interpolation:'linear',points:[[0,0],[1,1]],outside:'extend'}),
        make('e3-read-rpm','rpm'),make('e3-reuse-map','map',{min:0,max:14000,low:0,high:1}));
      data.links.push(link('node-rotation','e3-reverse','value'),link('node-rotation','e3-over','value'));
      h.studio.restore(h.studio.prepare(data));
      const reversed=h.studio.cardValue('e3-reverse'),extended=h.studio.cardValue('e3-over');
      h.studio.connect('e3-read-rpm','e3-reuse-map','value',undefined,'rpm');
      h.studio.edit('duplicate',['e3-read-rpm','e3-reuse-map'],null);
      const copied=h.studio.data().links.filter(e=>e.binding?.referenceUnit==='rpm');
      const roundTrip=h.studio.prepare(JSON.parse(JSON.stringify(h.studio.data()))).data;
      h.studio.restore(h.studio.prepare(prior));
      return {reversed,extended,duplicates:copied.length,copied:roundTrip.links.some(e=>copied.some(l=>l.source===e.source)&&e.binding?.kind==='magnitude')};
    });
    assert.deepEqual(transformed,{reversed:'0.6',extended:'1.2',duplicates:2,copied:true});

    await page.evaluate(()=>testHost.WIRE19.panel.canvas.inspectCable(route('node-milliseconds','e3-delay')));
    const performance=[];
    for(const open of [false,true,false,true]){
      if(await diagnostics.evaluate(e=>e.open)!==open)await diagnostics.locator(':scope > summary').click();
      const samples=await page.evaluate(()=>new Promise(resolve=>{
        const frame=[];let first,prev;
        function tick(time){
          first??=time;
          if(prev!==undefined)frame.push(time-prev);
          prev=time;
          if(time-first>1200)resolve(frame);else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }));
      samples.sort((a,b)=>a-b);
      performance.push({open,frames:samples.length,p95Ms:Math.round(samples[Math.floor((samples.length-1)*.95)]*100)/100});
    }
    if(media){
      for(const mapped of [true,false]){
        await page.evaluate(mapped=>{
          const h=testHost,keep=new Set(['e3-event','e3-sample','e3-delay','e3-out']);
          const fixture=structuredClone(m2Baseline);
          fixture.wireGraph.nodes=fixture.wireGraph.nodes.filter(n=>n.id==='node-milliseconds'||mapped&&n.id==='node-manual-s');
          fixture.wireGraph.links=fixture.wireGraph.links.filter(l=>mapped&&l.target==='node-manual-s');
          fixture.studioPatch.nodes=fixture.studioPatch.nodes.filter(n=>keep.has(n.id));
          fixture.studioPatch.links=fixture.studioPatch.links.filter(l=>keep.has(l.source)||mapped&&l.source==='node-manual-s');
          h.presetApply(fixture);
          if(!mapped)drawRoute('node-milliseconds','e3-delay','time');
          h.WIRE19.panel.canvas.inspectCable(route(mapped?'node-manual-s':'node-milliseconds','e3-delay'));
          document.querySelector('#wireFit').click();
        },mapped);
        if(!await diagnostics.evaluate(e=>e.open))await diagnostics.locator(':scope > summary').click();
        await page.screenshot({path:path.join(media,mapped?'m2-explicit-map.png':'m2-converted-cable.png')});
      }
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({wired,extracted,event,comparison,transformed,performance},null,2));
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
