'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..');
const native='/research/apex-composition-lab/stage-07/';
const samples=path.join(__dirname,'../stage-07-phase-iv/examples');
const anchor='histCommit();apexSessionSetup();apexWelcome();';
const hook='window.collectionTest={studio,STATE,eb7RootTarget,eb7Ratio,WIRE19,presetSnapshot,presetApply,histMove};';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const filename=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())return res.writeHead(404).end();
  const body=fs.readFileSync(filename);
  res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[path.extname(filename)]??'application/octet-stream');
  res.end(filename===path.join(root,native,'index.html')?body.toString().replace(anchor,anchor+hook):body);
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  try {
    const page=await browser.newPage({viewport:{width:1480,height:960}});
    const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.goto('http://127.0.0.1:'+server.address().port+native);
    await page.waitForFunction(()=>window.collectionTest?.studio);
    await page.locator('#studioWelcome').click();
    await page.getByRole('button',{name:'Patch Studio',exact:true}).click();
    await page.locator('#wireToolbarAdd').click();
    await page.locator('#wireQuickSearch').fill('Editable Table');
    const label=await page.locator('#wireQuickResults option').filter({hasText:'Editable Table'}).first().textContent();
    await page.locator('#wireQuickResults').selectOption({label});
    await page.locator('#wireQuickInsert').click();
    await page.getByRole('spinbutton',{name:'Row 2 value',exact:true}).fill('113');
    await page.getByRole('button',{name:'↓ row 2',exact:true}).click();
    await page.getByRole('button',{name:'Add row',exact:true}).click();
    await page.getByRole('spinbutton',{name:'Row 5 value',exact:true}).fill('1090');
    await page.getByRole('button',{name:'Apply table',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>{
      const {studio}=collectionTest;
      return studio.readCollection([...studio.nodes().values()].find(n=>n.kind==='editableTable').id).value;
    }),[0,471,113,690,1090]);
    await page.evaluate(()=>collectionTest.histMove(-1));
    assert.deepEqual(await page.evaluate(()=>{
      const {studio}=collectionTest;
      return studio.readCollection([...studio.nodes().values()].find(n=>n.kind==='editableTable').id).value;
    }),[0,117,471,690]);
    await page.evaluate(()=>collectionTest.histMove(1));
    assert.deepEqual(await page.evaluate(()=>{
      const {studio}=collectionTest;
      return studio.readCollection([...studio.nodes().values()].find(n=>n.kind==='editableTable').id).value;
    }),[0,471,113,690,1090]);

    const inputs=Object.fromEntries(['maqam-custom','maqam-rast','maqam-hijaz','harmonics','nearest-rods'].map(
      name=>[name,JSON.parse(fs.readFileSync(path.join(samples,name+'.json'),'utf8'))]));
    const result=await page.evaluate(input=>{
      const {studio,STATE,eb7Ratio,eb7RootTarget,presetApply,presetSnapshot}=collectionTest;
      const tests=[], savedState={mode:STATE.mode,rpm:STATE.rpm};
      for(const stem of ['maqam-custom','maqam-rast','maqam-hijaz']){
        const original=input[stem];
        for(const mode of ['fixed','track','quant'])for(const register of [-1,0,1]){
          const patch=structuredClone(original),find=id=>patch.nodes.find(n=>n.id==='e3-'+id);
          const degree=find('degree-table').params.collection.values;
          find('track-mode').params.operation.defaults.condition=mode!=='fixed';
          find('quantize-mode').params.operation.defaults.condition=mode==='quant';
          find('octave-register').params.operation.defaults.b=register;
          studio.restore(studio.prepare(patch));
          const version=studio.data().version;
          for(const rpm of [0,930,1100,1799.2,1800,2400,4400,6500]){
            STATE.mode="running";STATE.rpm=rpm;
            const measured=studio.readCollection('e3-degree-frequencies');
            const wanted=eb7RootTarget(rpm,2,1,220,mode,degree,register);
            tests.push(...measured.value.map((v,i)=>Math.abs(v-wanted*eb7Ratio(degree[i]))));
            if(measured.error)throw Error(measured.error);
          }
          if(version!==7)throw Error('Lost collection schema version in save');
        }
      }
      Object.assign(STATE,savedState);
      const error=Math.max(...tests);
      studio.restore(studio.prepare(input.harmonics));
      const harmonics=studio.readCollection('e3-frequency');
      const total=studio.readCollection('e3-sum');
      studio.restore(studio.prepare(input['nearest-rods']));
      const rods=studio.readCollection('e3-nearest');
      const attenuation=studio.readCollection('e3-attenuation');
      studio.restore(studio.prepare(input['maqam-custom']));
      const roundtrip=JSON.parse(JSON.stringify(presetSnapshot()));
      presetApply(roundtrip);
      const restored=studio.readCollection('e3-degree-table');
      const originals=studio.data();
      const broken=structuredClone(originals);
      broken.links.find(l=>l.target==='e3-degree-ratios').binding.unit='Hz';
      const blocked=!!(()=>{try{studio.prepare(broken);return false;}catch{return true;}})();
      return {targets:tests.length,maxErrorHz:error,roundtrip:restored.value,blocked,harmonics,total,rods,attenuation};
    },inputs);
    assert.equal(result.targets,1296);
    assert(result.maxErrorHz<1e-9, JSON.stringify(result));
    assert.deepEqual(result.roundtrip,[0,117,471,690]);
    assert(result.blocked);
    assert.deepEqual(result.harmonics.value,[110,220,330,440,550,660,770,880]);
    assert.equal(result.rods.value,2);
    assert.equal(result.attenuation.value.length,5);

    await page.evaluate(()=>{
      const {studio}=collectionTest;
      const prototype=ApexStudioAudio.prototype;
      const strike=prototype.strike;
      window.collectionSampleRates=[];
      prototype.strike=function(node,...args){
        const result=strike.call(this,node,...args);
        if(node.id==='e3-voice'){
          const voice=[...this.active].filter(v=>v.id===node.id).at(-1);
          const part=voice&&[...voice.parts][0];
          if(part)collectionSampleRates.push(part.source.playbackRate.value);
        }
        return result;
      };
      const trigger=studio.action(studio.nodes().get('e3-strike'));
      trigger.id='collectionFixtureStrike';
      document.querySelector('#wire19Panel').append(trigger);
    });
    await page.locator('#collectionFixtureStrike').click();
    await page.waitForFunction(()=>collectionSampleRates.length>0);
    const audio=await page.evaluate(async()=>{
      const {studio}=collectionTest,context=new OfflineAudioContext(1,44100,44100);
      const engine=new ApexStudioAudio(context,context.destination,{listen(){},taps:()=>({})});
      const graph=studio.prepare(studio.data()),voice=graph.nodes.get('e3-voice');
      const pitch=studio.readFoundation('e3-target-semitones').value;
      engine.reconcile(graph);engine.update(graph,(node,key)=>node.params[key]);
      const accepted=engine.strike(voice,{...voice.params,pitch},1,60);
      if(typeof accepted==='string')throw Error(accepted);
      const samples=(await context.startRendering()).getChannelData(0);
      let peak=0,squares=0;
      for(const v of samples){peak=Math.max(peak,Math.abs(v));squares+=v*v;}
      return {sampleRate:context.sampleRate,peak,rms:Math.sqrt(squares/samples.length),samples:samples.length,
        playbackRate:collectionSampleRates[0],source:'Generated Workshop Bronze A4',render:'OfflineAudioContext using native Studio DSP'};
    });
    assert(audio.peak>.0001&&audio.peak<1);
    assert(Math.abs(audio.playbackRate-.5*2**(117/1200))<1e-6,audio.playbackRate);
    await page.evaluate(()=>collectionTest.studio.revealComponent('e3-degree-table'));
    await page.getByRole('spinbutton',{name:'Row 2 value',exact:true}).fill('173.64');
    await page.getByRole('button',{name:'Apply table',exact:true}).click();
    const editedTarget=await page.evaluate(()=>collectionTest.studio.readCollection('e3-degree-select').value);
    assert(Math.abs(editedTarget-220*2**(173.64/1200))<1e-9,editedTarget);
    await page.locator('#collectionFixtureStrike').click();
    await page.waitForFunction(()=>collectionSampleRates.some(rate=>Math.abs(rate-.5*2**(173.64/1200))<1e-6));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({browser:browser.version(),tableGraphicalEdit:true,undoRedo:true,...result,audio,
      editedTarget,nextStrikeMatched:true},null,2));
  }finally{
    await browser.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
