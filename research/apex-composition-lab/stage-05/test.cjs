const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const mount='/VerletDrift/';
const route=mount+'research/apex-composition-lab/stage-05/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const fixtureMidi=Buffer.from('4d546864000000060000000100604d54726b0000000c009045646080450000ff2f00','hex');
function wav(){
  const length=4000,sr=8000,b=Buffer.alloc(44+length*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);
  b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(length*2,40);
  for(let i=0;i<length;i++)b.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*240*i/sr)),44+i*2);
  return b;
}

async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-webgl','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1512,height:1020}});
    page.setDefaultTimeout(14000);
    await page.addInitScript(()=>{
      const all=[],connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(to,...args){const r=connect.call(this,to,...args);all.push([this,to]);return r;};
      window.testConnections=all;window.routeMs=0;
      Object.defineProperty(window,'ApexStudioAudio',{set(Base){this.AudioImpl=class extends Base{constructor(...args){super(...args);if(args[0] instanceof AudioContext)window.engine=this;}};},get(){return this.AudioImpl;}});
      Object.defineProperty(window,'ApexCableRouter',{set(Base){this.RouterImpl=class extends Base{find(...args){const t=performance.now();const d=super.find(...args);window.routeMs+=performance.now()-t;return d;}};},get(){return this.RouterImpl;}});
      const tracked=new WeakSet(),create=AudioContext.prototype.createOscillator,write=AudioParam.prototype.setTargetAtTime;
      window.testBend=0;
      AudioContext.prototype.createOscillator=function(...args){const oscillator=create.apply(this,args);tracked.add(oscillator.detune);return oscillator;};
      AudioParam.prototype.setTargetAtTime=function(value,...args){
        if(tracked.has(this))window.testBend=Math.max(window.testBend,value);
        return write.call(this,value,...args);
      };
    });
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+route);
    const q=id=>page.locator('#'+id),card=id=>page.locator('[data-endpoint="e3-'+id+'"].wire-canvas-card');
    const listen=(name,node='bell')=>card(node).getByRole('button',{name,exact:true}).click();
    const wait=(id,re)=>page.waitForFunction(([id,source])=>new RegExp(source).test(document.getElementById(id)?.textContent),[id,re.source]);
    const peak=()=>page.waitForFunction(()=>document.getElementById('studioMeter').value>.0006);
    const openSettings=()=>page.evaluate(()=>{document.querySelector('.v-settings').open=true;});
    const closeSettings=()=>page.evaluate(()=>{document.querySelector('.v-settings').open=false;});
    const load=async i=>{await openSettings();await q('studioDemos').selectOption(String(i));await q('studioLoadDemo').click();await closeSettings();};
    const importFile=(name,data)=>q('studioImportFile').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    const download=async()=>{
      await openSettings();
      const [file]=await Promise.all([page.waitForEvent('download'),q('studioExport').click()]);
      await closeSettings();
      return JSON.parse(fs.readFileSync(await file.path(),'utf8'));
    };
    await q('studioWelcome').click();
    await page.locator('button[data-view=gallery]').click();
    const gallery=page.locator('.v-instrument');
    assert.equal(await gallery.count(),6);
    if(process.env.APEX_SCREENSHOTS)await page.screenshot({path:path.join(__dirname,'gallery.png')});
    await gallery.first().getByRole('button',{name:'Play',exact:true}).press('Enter');
    await peak();
    assert.equal(await page.evaluate(()=>document.activeElement.id),'acHear');
    assert.equal(await q('wire19Panel').getAttribute('data-view'),'performance');
    const weight=page.locator('.v-performance input[data-macro="e3-titan-bass-amplitude"]');
    await weight.evaluate(el=>{el.value='.34';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.waitForFunction(()=>Math.abs(engine.processors.get('e3-titan-bass').node.gain.value-.34)<.01);
    assert.equal(await page.evaluate(()=>engine.graph.nodes.get('e3-titan-bass').params.amplitude),.78);
    await weight.dispatchEvent('change');
    assert.equal(await page.evaluate(()=>engine.graph.nodes.get('e3-titan-bass').params.amplitude),.34);
    await q('acHear').focus();await page.keyboard.press('Meta+z');
    assert.equal(await page.evaluate(()=>engine.graph.nodes.get('e3-titan-bass').params.amplitude),.78);
    if(process.env.APEX_SCREENSHOTS)await page.screenshot({path:path.join(__dirname,'performance.png')});
    await page.locator('.v-performance').getByRole('button',{name:'Edit instrument'}).click();
    await page.locator('.v-macros').getByRole('button',{name:'Open instrument group'}).click();
    assert(await page.locator('.ac-boundary').count()>=2);
    const separator=page.getByRole('separator',{name:'Inspector width'});
    await separator.focus();const width=Number(await separator.getAttribute('aria-valuenow'));
    await separator.press('ArrowLeft');assert(Number(await separator.getAttribute('aria-valuenow'))>width);
    await separator.dblclick();
    await page.waitForFunction(()=>[...document.querySelectorAll('.ac-boundary .wire-socket')].some(b=>b.getBoundingClientRect().width));
    if(process.env.APEX_SCREENSHOTS)await page.screenshot({path:path.join(__dirname,'nested-instrument.png')});
    await load(0);
    assert.deepEqual(errors,[]);
    await page.waitForFunction(()=>document.querySelectorAll('.wire-canvas-line[data-studio-type]').length===5);
    await listen('Audition');await wait('studioStatus',/excitation 0\.22/);await peak();
    await wait('studioLive',/1 voices/);
    await q('studioSilence').click();await wait('studioLive',/0 voices/);
    await q('studioDrive').click();
    await wait('statusText',/^RUNNING$/);
    await q('studioGear').click();await wait('studioStatus',/Gear engagement.*gear 1.*excitation/);await peak();
    await q('studioNeutral').click();
    await wait('studioLive',/· N ·/);
    await q('studioSilence').click();
    if(process.env.APEX_LEGACY_SCREENSHOTS){
      await page.locator('.wire-canvas-name').filter({hasText:'Modal resonator'}).first().click();
      await q('wireFit').click();await page.waitForTimeout(180);
      await page.screenshot({path:path.join(__dirname,'torque-bell.png')});
    }

    await load(1);
    await listen('Audition');await peak();await wait('studioLive',/1 voices/);
    const old=await q('studioStatus').getAttribute('data-event');
    await q('e4Throttle').hover();await page.mouse.down();
    await page.waitForFunction(()=>Number(document.querySelector('[data-endpoint="e3-bend"].wire-canvas-card output')?.textContent)>2);
    await page.waitForFunction(()=>window.testBend>200);
    await page.mouse.up();
    assert.equal(await q('studioStatus').getAttribute('data-event'),old,'Live bend must not retrigger');
    await wait('studioLive',/1 voices/);
    await q('studioSilence').click();

    await load(3);
    await Promise.all([wait('studioLive',/2 voices/),peak(),listen('Fire event','hand')]);
    await q('studioSilence').click();
    const before=await download();
    assert.equal(before.studioPatch.links.filter(l=>l.port==='audio').length,5);
    const output=card('out').locator('[data-jack=in][data-port=audio]');
    const src=card('gain').locator('[data-jack=out]');
    await src.focus();await src.press('Enter');await output.click();
    await page.getByRole('button',{name:'Remove cable',exact:true}).click();
    await listen('Fire event','hand');await wait('studioStatus',/Connect Audio out/);
    await q('wireCanvasBoard').focus();await page.keyboard.press('Control+z');
    await listen('Fire event','hand');await peak();
    await q('studioSilence').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('.wire-canvas-line[data-studio-type]')].every(p=>p.getAttribute('d').length>15));
    const crossings=await page.evaluate(()=>{
      const cards=[...document.querySelectorAll('.wire-canvas-card')];
      return [...document.querySelectorAll('.wire-canvas-hit')].filter(p=>{
        const [from,dest]=p.dataset.route.split('>'),to=dest.split(':')[0],matrix=p.getScreenCTM();
        for(let d=0;d<p.getTotalLength();d+=3){
          const point=DOMPoint.fromPoint(p.getPointAtLength(d)).matrixTransform(matrix);
          if(cards.some(c=>{
            if([from,to].includes(c.dataset.endpoint))return false;
            const r=c.getBoundingClientRect();return point.x>r.left+1&&point.x<r.right-1&&point.y>r.top+1&&point.y<r.bottom-1;
          }))return true;
        }
        return false;
      }).map(p=>p.dataset.route);
    });
    assert.deepEqual(crossings,[],'No visible route may traverse an unrelated card');
    if(process.env.APEX_LEGACY_SCREENSHOTS){
      await q('wireFit').click();await page.waitForTimeout(180);
      await page.screenshot({path:path.join(__dirname,'processing-chain.png')});
    }
    const moved=card('plate').locator('.wire-canvas-name');
    await moved.scrollIntoViewIfNeeded();
    const box=await moved.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const routeCount=await page.locator('.wire-canvas-hit').count();
    await page.keyboard.down('Alt');
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+25,y+20,{steps:5});await page.mouse.up();
    await page.keyboard.up('Alt');
    const relocated=(await download()).studioPatch.positions['e3-plate'];
    assert(relocated?.[0]>10&&relocated?.[1]>10,'Alt drag must save the moved position');
    assert.equal(await page.locator('.wire-canvas-hit').count(),routeCount);
    await card('plate').getByRole('button',{name:/Collapse or expand/}).click();
    assert((await download()).studioPatch.collapsed.includes('e3-plate'));
    await card('plate').getByRole('button',{name:/Collapse or expand/}).click();

    await load(1);
    const throttle=page.locator('.wire-canvas-card[data-endpoint=throttle] [data-jack=out]');
    const liveIn=card('bell').locator('[data-jack=in][data-port=amplitude]');
    const a=await throttle.boundingBox(),b=await liveIn.boundingBox();
    assert(a&&b);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});await page.mouse.up();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.wire-canvas-hit')).some(el=>el.dataset.route==='throttle>e3-bell:amplitude'));
    await load(3);
    const bad=structuredClone(before);
    bad.studioPatch.links=bad.studioPatch.links.filter(l=>l.source!=='e3-gain');
    bad.studioPatch.links.push({source:'e3-gain',target:'e3-sum',port:'audio'});
    await importFile('feedback.json',bad);await wait('studioStatus',/Feedback loops/);
    assert.equal((await download()).studioPatch.links.length,before.studioPatch.links.length);

    await load(4);
    await listen('Audition','sample');await wait('studioStatus',/Missing sample bank/);
    await q('studioBankFiles').setInputFiles([{name:'C4.wav',mimeType:'audio/wav',buffer:wav()},{name:'A4.wav',mimeType:'audio/wav',buffer:wav()}]);
    await wait('studioStatus',/2 samples available/);
    await q('studioMIDI').setInputFiles({name:'phrase.mid',mimeType:'audio/midi',buffer:fixtureMidi});
    await wait('studioStatus',/1 notes ready/);
    await openSettings();await q('studioPhrase').click();await closeSettings();await wait('studioStatus',/MIDI 69.*A4\.wav.*root 69/);await peak();
    await q('studioSilence').click();await wait('studioLive',/0 voices/);
    await importFile('stage2.json',{version:1,name:'Stage II parity',nodes:[
      {id:'hit',kind:'manual',params:{}},{id:'bell',kind:'resonator',params:{pitch:-4,decay:4.4}}],
      links:[{from:'hit',to:'bell',port:'trigger'}]});
    await wait('studioStatus',/Loaded Stage II parity/);
    const migrated=await download();
    assert.equal(migrated.studioPatch.nodes.find(n=>n.id==='e3-bell').params.pitch,-4);
    assert(migrated.studioPatch.links.some(l=>l.port==='audio'));
    await listen('Fire event','hit');await peak();
    await q('studioSilence').click();
    const large=structuredClone(migrated), p=large.studioPatch;
    p.name='Routing load';
    p.nodes=[p.nodes[0],p.nodes.at(-1)];p.links=[];
    for(let i=0;i<8;i++){
      p.nodes.push({id:'e3-v'+i,kind:'sample',params:{}});
      p.links.push({source:'e3-hit',target:'e3-v'+i,port:'trigger'});
      let prev='e3-v'+i;
      for(let j=0;j<3;j++){
        const id='e3-processor'+i+'-'+j;
        p.nodes.push({id,kind:j===0?'lowpass':j===1?'gain':'panner',params:{}});
        p.links.push({source:prev,target:id,port:'audio'});
        prev=id;
      }
      p.links.push({source:prev,target:'e3-s2-output',port:'audio'});
    }
    await page.evaluate(()=>{window.routeMs=0;});const mark=Date.now();
    await importFile('routing-load.json',large);
    await page.waitForFunction(n=>document.querySelectorAll('.wire-canvas-line[data-studio-type]').length>=n&&
      [...document.querySelectorAll('.wire-canvas-hit')].every(path=>path.getAttribute('d')?.length>15),p.links.length);
    const wall=Date.now()-mark;
    await page.waitForTimeout(180);
    const draws=await page.evaluate(async()=>{
      let draws=0;
      const observer=new MutationObserver(records=>{draws+=records.length;});
      observer.observe(document.getElementById('wireCanvasStrokes'),{subtree:true,attributes:true,attributeFilter:['d']});
      await new Promise(r=>setTimeout(r,350));observer.disconnect();return draws;
    });
    assert.equal(draws,0,'Idle telemetry must not rewrite cable trajectories');
    console.log('Cable search incl. cached redraws (ms):',Math.round(await page.evaluate(()=>window.routeMs)));
    console.log('Routing stress: '+p.nodes.length+' nodes, '+p.links.length+' cables, '+wall+' ms import-through-draw; '+draws+' idle path writes');
    // The engine taps are from the live z1 fixture renderer. Compare the original
    // master and unity monitor sample-for-sample by summing with opposite polarity.
    await load(5);await q('acListen').selectOption('original');
    await page.waitForFunction(()=>engine.paths.get('e3-out')===3&&engine.processors.get('e3-out').input.gain.value<.00001);
    const nullTest=await page.evaluate(async()=>{
      const e=window.engine,c=e.context,head=testConnections.find(([a])=>a===e.mixer)[1];
      const gate=testConnections.find(([a,b])=>b===head&&a!==e.mixer)[0];
      const master=testConnections.find(([a,b])=>b===gate)[0];
      const diff=c.createAnalyser(),original=c.createAnalyser(),inv=c.createGain();inv.gain.value=-1;
      master.connect(inv).connect(diff);gate.connect(diff);master.connect(original);
      await new Promise(r=>setTimeout(r,220));
      const peak=a=>{const buf=new Float32Array(a.fftSize);a.getFloatTimeDomainData(buf);return Math.max(...buf.map(Math.abs));};
      const result={master:peak(original),residual:peak(diff),lab:e.peak()};
      master.disconnect(inv);master.disconnect(original);gate.disconnect(diff);inv.disconnect();return result;
    });
    console.log('Original monitor null test',nullTest);
    assert(nullTest.master>.0001&&nullTest.residual<1e-6&&nullTest.lab<1e-6);
    await q('acListen').selectOption('patch');await peak();
    assert.equal(await page.evaluate(()=>[...engine.edges.values()].filter(e=>e.source==='e3-engine').length),2);
    await q('acListen').selectOption('parallel');
    await page.waitForFunction(()=>engine.processors.get('e3-out').input.gain.value<.00001);
    const pickCable=async id=>{await page.locator('.wire-canvas-hit[data-route="'+id+'"]').dispatchEvent('click');};
    const press=async name=>{
      const menu={'Group selection':'.v-more','Load group':'.v-more','Undo':'.v-more','Release notes':'.v-drive-options'}[name];
      if(menu)await page.locator(menu).evaluate(d=>{d.open=true;});
      await q('wire19Panel').getByRole('button',{name,exact:true}).click();
      if(menu)await page.locator(menu).evaluate(d=>{d.open=false;});
    };
    await pickCable('e3-engine>e3-tone:audio');await press('Solo branch');
    await page.waitForFunction(()=>engine.solo==='e3-engine>e3-tone:audio'&&!!engine.watch);
    await press('End inspection');assert.equal(await page.evaluate(()=>engine.watch),null);
    await load(11);await q('acListen').selectOption('parallel');await peak();
    await card('room').locator('.wire-canvas-name').click();await press('Bypass processor');
    await page.waitForFunction(()=>engine.paths.get('e3-out')===1&&engine.processors.get('e3-out').input.gain.value<.00001);
    await q('acListen').selectOption('original');
    await load(8);
    const groupTitle=id=>page.locator('[data-endpoint="'+id+'"].ac-group .wire-canvas-name');
    await groupTitle('grp-body').click();await press('New instance');
    const duplicated=(await download()).studioPatch;
    assert.equal(duplicated.groups.length,2);
    const copy=duplicated.groups.find(g=>g.id!=='grp-body');
    assert(copy.members.every(id=>!duplicated.groups[0].members.includes(id)));
    const originalDecay=duplicated.nodes.find(n=>n.id==='e3-plate').params.decay;
    await q('wire19List').getByLabel(/Decay/).first().fill('2.75');
    await q('wire19List').getByLabel(/Decay/).first().press('Tab');
    const edited=await download();
    assert.equal(edited.studioPatch.nodes.find(n=>n.id==='e3-plate').params.decay,originalDecay);
    assert(edited.studioPatch.nodes.some(n=>copy.members.includes(n.id)&&n.params.decay===2.75));
    await press('Enter group');assert.equal(await page.locator('.ac-crumb button').count(),2);
    await page.locator('.ac-crumb button').first().click();
    await load(0);await importFile('two-bodies.json',edited);await wait('studioStatus',/Loaded Living Mechanical/);
    assert.deepEqual((await download()).studioPatch,edited.studioPatch);
    await listen('Fire event','hand');await peak();
    // The graph is edited while a real modal tail is still sounding.
    await page.evaluate(()=>{window.liveTail=[...engine.active][0];window.liveSource=[...liveTail.parts][0].source;});
    await pickCable('e3-filter>e3-out:audio');await press('Mute cable');
    assert(await page.evaluate(()=>engine.active.has(liveTail)&&[...liveTail.parts].some(p=>p.source===liveSource)));
    await load(9);await card('knee').locator('.wire-canvas-name').click();
    await press('Invert curve');assert.equal((await download()).studioPatch.nodes.find(n=>n.kind==='curve').params.points[0][1],1);
    await press('Undo');assert.equal((await download()).studioPatch.nodes.find(n=>n.kind==='curve').params.points[0][1],0);
    await q('acListen').selectOption('patch');await peak();
    await q('wireFit').click();await page.waitForTimeout(200);

    await load(10);
    await Promise.all([peak(),wait('studioStatus',/MIDI.*(Felt|Bronze)/),openSettings().then(()=>q('studioPhrase').click()).then(closeSettings)]);
    await groupTitle('grp-instrument').click();await press('Enter group');
    assert(await groupTitle('grp-sampler').isVisible());
    await page.locator('.ac-crumb button').first().click();await q('wireFit').click();

    const oldPreset=structuredClone(before);
    oldPreset.studioPatch.version=3;for(const key of ['groups','layout','banks'])delete oldPreset.studioPatch[key];
    await importFile('stage-iii.json',oldPreset);await wait('studioStatus',/Loaded Acoustic processing chain/);
    assert.equal((await download()).studioPatch.version,4);
    await load(6);await q('acListen').selectOption('patch');await listen('Fire event','hand');await peak();
    const mixValues=await page.evaluate(()=>{const m=engine.processors.get('e3-mix');return [m.input.gain.value,m.second.gain.value];});
    assert(Math.abs(mixValues[0]+mixValues[1]-1)<.01);
    // Render impulses through the same live-routing implementation. The two
    // branches have separated arrival times, so gain errors cannot cancel.
    assert(await page.evaluate(()=>{
      const router=new ApexCableRouter(),edge={id:'A>B',source:'A',target:'B'};
      router.prepare(new Map([['A',{left:0,top:30,right:60,bottom:70}],['B',{left:80,top:30,right:140,bottom:70}],
        ['block',{left:0,top:0,right:180,bottom:110}]]),180,110,new Set([edge.id]));
      return router.through({x:60,y:45},{x:80,y:45},edge,1,[[70,5]]).includes('L');
    }));
    const transfer=await page.evaluate(async()=>{
      const results=[];
      for(const mix of [0,.25,1]){
        const ctx=new OfflineAudioContext(1,24000,48000),source=ctx.createBufferSource(),bus=ctx.createGain();
        const buffer=ctx.createBuffer(1,1,48000);buffer.getChannelData(0)[0]=.5;source.buffer=buffer;bus.connect(ctx.destination);
        const pool=new ApexStudioAudio(ctx,bus,{listen(){},taps:()=>({recorded:source})});
        const m=ApexStudioModel,patch={...m.empty(),nodes:[m.make('e3-input','recorded'),m.make('e3-delay','delay',{time:.1}),
          m.make('e3-mix','blend',{mix}),m.make('e3-out','output')],links:[
          m.link('e3-input','e3-delay','audio'),m.link('e3-input','e3-mix','audio'),m.link('e3-delay','e3-mix','wet'),m.link('e3-mix','e3-out','audio')]};
        const g=m.compile(patch,()=>false);pool.reconcile(g);pool.listen('patch');pool.update(g,(n,k)=>n.params[k]);source.start(.35);
        const out=(await ctx.startRendering()).getChannelData(0);
        const peak=(a,b)=>out.slice(a,b).reduce((high,v)=>Math.max(high,Math.abs(v)),0);
        results.push([peak(16600,17100),peak(21100,22000)]);pool.dispose();
      }
      return results;
    });
    console.log('Dry/delayed impulse peaks',transfer);
    for(const [i,x] of [0,.25,1].entries()){
      assert(Math.abs(transfer[i][0]-.425*(1-x))<.002);
      assert(Math.abs(transfer[i][1]-.425*x)<.009);
    }
    await load(6);
    await card('echo').locator('.wire-canvas-name').click();
    await card('mix').locator('.wire-canvas-name').click({modifiers:['Shift']});
    await press('Group selection');const packaged=await download(),wrapped=packaged.studioPatch.groups[0];
    assert(wrapped.inputs.some(x=>x.id==='e3-echo')&&wrapped.outputs.includes('e3-mix'));
    const groupedFile=page.waitForEvent('download');await press('Export group');
    const definition=JSON.parse(fs.readFileSync(await (await groupedFile).path(),'utf8'));
    await press('Ungroup');assert.equal((await download()).studioPatch.groups.length,0);
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),press('Load group')]);
    await chooser.setFiles({name:'instrument.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(definition))});
    await page.waitForFunction(()=>document.querySelectorAll('.ac-group').length===1);
    await load(4);await q('studioBankFiles').setInputFiles([{name:'A4.wav',mimeType:'audio/wav',buffer:wav()}]);
    await wait('studioStatus',/samples available/);
    const bankPatch=await download(),sample=bankPatch.studioPatch.nodes.find(n=>n.kind==='sample');
    sample.params.play='hold';sample.params.loop='on';sample.params.release=.08;sample.params.tuning='native';
    bankPatch.studioPatch.banks.find(b=>b.name==='Local').entries.find(e=>e.file==='A4.wav').root=65;
    await importFile('held-sampler.json',bankPatch);await wait('studioStatus',/Loaded Local instrument/);
    await listen('Audition','sample');await wait('studioLive',/1 voices/);await page.waitForTimeout(600);
    assert(await page.evaluate(()=>[...engine.active].some(v=>[...v.parts].some(p=>p.source.loop&&p.source.playbackRate.value===1))));
    await press('Release notes');await wait('studioLive',/0 voices/);
    assert.equal(await page.evaluate(()=>engine.banks.get('Local').find(s=>s.file==='A4.wav').root),65);
    await load(5);await q('acHear').click();await peak();
    await press('Acoustic Lab');await pickCable('e3-engine>e3-echo:audio');await press('Inspect signal');
    await page.waitForFunction(()=>document.querySelector('#wire19List')?.textContent.includes('RMS'));
    await press('Pin monitor');
    await card('tone').locator('.wire-canvas-name').click();
    await page.waitForFunction(()=>document.querySelector('.v-pinned-monitor output')?.textContent.includes('RMS'));
    if(process.env.APEX_SCREENSHOTS)await page.screenshot({path:path.join(__dirname,'engine-laboratory.png')});
    await press('Cockpit');assert.equal(await page.evaluate(()=>engine.watch),null);
    await page.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));});
    assert(await page.evaluate(()=>engine.active.size===0&&engine.edges.size===0&&engine.processors.size===0&&engine.watch===null));
    assert.deepEqual(errors,[]);
    console.log('PASS engine tap null, wet gating, dry/wet transfer, solo cleanup, numeric curve editing, nested groups and independent instances, live tail identity, root recovery, sustained release and Stage III presets');
    console.log('PASS stock z1 startup and accepted gear; modal output; live modulation without retrigger; edited audio routing; undo; obstacle clearance; loop rejection; local samples and MIDI; Stage II import; tail cleanup');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
