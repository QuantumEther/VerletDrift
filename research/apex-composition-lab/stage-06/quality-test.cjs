const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const previous='f64268df553df2b0d9bd5d34fe505c1c53e3073b';
let baseline=false;const cached=new Map();
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..'),mount='/VerletDrift/';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wav':'audio/wav'})[path.extname(file)]||'application/octet-stream');
  if(baseline&&path.dirname(file)===__dirname&&/\.(html|js|css)$/.test(file)){
    if(!cached.has(file))cached.set(file,execFileSync('git',['show',previous+':'+path.relative(root,file)],{cwd:root}));
    res.end(cached.get(file));return;
  }
  fs.createReadStream(file).pipe(res);
});
function score(){
  const chunk=(type,bytes)=>{
    const head=Buffer.alloc(8);head.write(type);head.writeUInt32BE(bytes.length,4);return Buffer.concat([head,Buffer.from(bytes)]);
  };
  const tempo=chunk('MTrk',[0,255,81,3,7,161,32,0x83,0x60,255,81,3,9,39,192,0,255,47,0]);
  const notes=(ch,pitches)=>{
    const b=[0,176+ch,64,127];
    for(const n of pitches)b.push(0,144+ch,n,112);
    b.push(0x83,0x60,128+ch,pitches[0],0);
    for(const n of pitches.slice(1))b.push(0,128+ch,n,0);
    b.push(0x83,0x60,176+ch,64,0,0x83,0x60,255,47,0);
    return chunk('MTrk',b);
  };
  return Buffer.concat([chunk('MThd',[0,1,0,3,1,224]),tempo,notes(0,[48,50,53,55,57,60]),notes(1,[63,67,70])]);
}
function take(seconds,frequency,amplitude){
  const rate=24000,frames=Math.round(seconds*rate),result=Buffer.alloc(44+frames*4);
  result.write('RIFF');result.writeUInt32LE(result.length-8,4);result.write('WAVEfmt ',8);
  result.writeUInt32LE(16,16);result.writeUInt16LE(1,20);result.writeUInt16LE(2,22);
  result.writeUInt32LE(rate,24);result.writeUInt32LE(rate*4,28);result.writeUInt16LE(4,32);result.writeUInt16LE(16,34);
  result.write('data',36);result.writeUInt32LE(result.length-44,40);
  for(let i=0;i<frames;i++)for(let ch=0;ch<2;ch++){
    const t=i/rate,phase=2*Math.PI*frequency*t;
    const value=amplitude*(Math.sin(phase)+.37*Math.sin(2*phase+ch*.23)+.21*Math.sin(3*phase));
    result.writeInt16LE(Math.round(value*32767*Math.min(1,t/.018)*Math.min(1,(seconds-t)/.08)),44+(2*i+ch)*2);
  }
  return result;
}
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  const url='http://127.0.0.1:'+server.address().port+mount+'research/apex-composition-lab/stage-06/';
  const midi={name:'Polyphonic score with pedal.mid',mimeType:'audio/midi',buffer:score()};
  const samples={
    bells:{name:'Sanctuary_NATIVE.wav',mimeType:'audio/wav',buffer:take(20.3,293.66,.11)},
    bass:{name:'03_Cs0.wav',mimeType:'audio/wav',buffer:take(14,34.65,.065)},
    original:{name:'C4.wav',mimeType:'audio/wav',buffer:take(3,261.63,.075)}
  };
  async function open(older=false){
    baseline=older;
    const page=await browser.newPage({viewport:{width:1512,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let cls;
      window.testPlayers=[];
      Object.defineProperty(window,'ApexStudioAudio',{get:()=>cls,set(Base){cls=class extends Base{
        constructor(...args){super(...args);testPlayers.push(this);if(args.length<4)window.mainPlayer=this;}
      };}});
    });
    await page.goto(url);
    await page.locator('#studioWelcome').click();
    return {page,errors};
  }
  async function selectPatch(page,title){
    await page.getByRole('button',{name:'Gallery',exact:true}).click();
    await page.locator('.v-instrument').filter({hasText:title}).getByRole('button',{name:'Open patch'}).click();
  }
  async function measure(page,target='main'){
    return page.evaluate(async target=>{
      const player=target==='main'?mainPlayer:testPlayers[target];
      const meter=player.context.createAnalyser();meter.fftSize=4096;
      player.mixer.connect(meter);
      let peak=0,rms=0,minimum=Infinity,clipped=0;
      const wave=new Float32Array(meter.fftSize),spec=new Float32Array(meter.frequencyBinCount);
      let loud=new Float32Array(spec.length);
      for(let i=0;i<18;i++){
        await new Promise(r=>setTimeout(r,32));
        meter.getFloatTimeDomainData(wave);
        meter.getFloatFrequencyData(spec);
        let power=0;for(const v of wave){peak=Math.max(peak,Math.abs(v));power+=v*v;if(Math.abs(v)>=1)clipped++;}
        const level=Math.sqrt(power/wave.length);
        if(level>rms){rms=level;loud=spec.slice();}
        if(level>.00005)minimum=Math.min(minimum,level);
      }
      const step=player.context.sampleRate/meter.fftSize;
      const dominant=Array.from(loud).findIndex(v=>v===Math.max(...loud))*step;
      player.mixer.disconnect(meter);meter.disconnect();
      return {peak,rms,minimum,clipped,dominant};
    },target);
  }
  async function measureScore(older){
    const {page,errors}=await open(older);
    await selectPatch(page,'Imperial Foundations');
    await page.locator('#sharedMIDI').setInputFiles(midi);
    await page.waitForFunction(()=>document.querySelector('#v6Score').textContent.includes('.mid'));
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>window.mainPlayer?.active.size>=24);
    const result=await measure(page);
    assert.deepEqual(errors,[]);
    await page.close();
    return result;
  }
  try{
    const older=await measureScore(true),current=await measureScore(false);
    assert(current.rms>older.rms*2.5&&current.rms>.025&&current.peak<.9&&current.clipped===0);
    console.log('Matched MIDI after the master-volume return gain', {older,current,improvementDb:20*Math.log10(current.rms/older.rms)});
    const {page,errors}=await open();
    await selectPatch(page,'The Last Sanctuary');
    await page.getByRole('button',{name:'Cockpit',exact:true}).click();
    await page.getByRole('button',{name:'Acoustic library',exact:true}).click();
    const library=page.locator('#v61-library'),bells=page.locator('#v61-bells'),bass=page.locator('#v61-bass');
    const upload=(name,file)=>library.locator('input[type=file][data-bank="'+name+'"]:not([webkitdirectory])').setInputFiles(file);
    await library.getByText('VI.1 independent layer auditions',{exact:true}).click();
    await upload('TITAN Church Bells',samples.bells);
    await page.waitForFunction(()=>document.querySelector('#v61-bells').textContent.includes('1 local recordings decoded'));
    const folder=fs.mkdtempSync(path.join(os.tmpdir(),'apex-bayan-fixture-'));
    try{
      fs.writeFileSync(path.join(folder,samples.bass.name),samples.bass.buffer);
      fs.writeFileSync(path.join(folder,'manifest.json'),'{"samples":[{"filename":"03_Cs0.wav","midi_note":13}]}');
      await library.locator('input[type=file][data-bank="Bayan Titan"][webkitdirectory]').setInputFiles(folder);
      await page.waitForFunction(()=>document.querySelector('#v61-bass').textContent.includes('1 local recordings decoded'));
    }finally{fs.rmSync(folder,{recursive:true,force:true});}
    await page.waitForFunction(()=>document.querySelector('#v61-bass').textContent.includes('1 local recordings decoded'));
    await bells.getByRole('button',{name:'Audition sample'}).click();
    await page.waitForFunction(()=>document.querySelector('#v61-bells').textContent.includes('Audition · Sanctuary_NATIVE.wav · local recording'));
    await bass.getByRole('button',{name:'Audition sample'}).click();
    await page.waitForFunction(()=>document.querySelector('#v61-bass').textContent.includes('Audition · 03_Cs0.wav · local recording'));
    await page.locator('#eb9File').setInputFiles(midi);
    await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('9 notes'));
    await bells.getByLabel('Recording version').selectOption('native');
    await library.getByRole('button',{name:'Play score',exact:true}).click();
    await page.waitForFunction(()=>testPlayers.slice(1,3).every(p=>[...p.active].some(v=>v.sample?.recording)));
    const layers=await page.evaluate(()=>testPlayers.slice(1,3).map(p=>[...p.active].find(v=>v.sample)?.sample));
    assert(layers.some(l=>l.file==='Sanctuary_NATIVE.wav'));assert(layers.some(l=>l.file==='03_Cs0.wav'&&l.root===13));
    const [combined,bellSpectrum,bassSpectrum]=await Promise.all([measure(page),measure(page,1),measure(page,2)]);
    assert(bellSpectrum.dominant>260&&bellSpectrum.dominant<330);
    assert(bassSpectrum.dominant>19&&bassSpectrum.dominant<95);
    const [bellLevel,bassLevel]=await page.evaluate(()=>testPlayers.slice(1,3).map(p=>p.levels()));
    assert(bellSpectrum.rms>.015&&bassSpectrum.rms>.009&&combined.peak<.9&&combined.clipped===0);
    await bells.getByRole('button',{name:'Solo',exact:true}).click();
    await page.waitForFunction(()=>testPlayers[2].mixer.gain.value<.001&&testPlayers[1].mixer.gain.value>.1);
    await bells.getByRole('button',{name:'End solo'}).click();
    await library.getByRole('button',{name:'Stop score',exact:true}).click();
    await bells.getByLabel('Compare generated fallback').check();
    await bells.getByRole('button',{name:'Audition sample'}).click();
    await page.waitForFunction(()=>document.querySelector('#v61-bells').textContent.includes('generated fallback'));
    await bells.getByLabel('Compare generated fallback').uncheck();
    await library.getByText('Original Bayan and other acoustic collections',{exact:true}).click();
    await upload('Original Bayan',samples.original);
    await page.waitForFunction(()=>mainPlayer.bank('Atelier reeds')?.some(s=>s.file==='C4.wav'&&s.origin==='local'));
    await library.getByRole('button',{name:'Close acoustic library'}).click();
    await page.locator('#wire19Open').click();
    await selectPatch(page,'The Last Sanctuary');
    await page.locator('#acHear').click();
    await page.waitForFunction(()=>[...mainPlayer.active].some(v=>v.sample?.recording&&v.sample.file==='Sanctuary_NATIVE.wav'));
    assert(await page.evaluate(()=>mainPlayer.banks.get('TITAN Church Bells')[0].buffer.duration>20));
    if(process.env.APEX_SCREENSHOTS){
      await page.getByRole('button',{name:'Cockpit',exact:true}).click();
      await page.getByRole('button',{name:'Acoustic library',exact:true}).click();
      await library.locator('details').evaluateAll(rows=>rows.forEach(row=>row.open=false));
      await library.locator('.v62-group').first().evaluate(row=>{row.open=true;row.querySelector('details').open=true;});
      await library.screenshot({path:path.join(__dirname,'cockpit-library.png')});
      await library.getByRole('button',{name:'Close acoustic library'}).click();await page.locator('#wire19Open').click();
    }
    assert.deepEqual(errors,[]);
    console.log('PASS local assignment, real versus fallback, automatic Gallery pickup, MIDI through both cockpit buses, source audition, solo and manifest mapping', {layers,combined,bellLevel,bassLevel,bellSpectrum,bassSpectrum});
    await selectPatch(page,'Resonant Ecosystem');
    await page.locator('#sharedStop').click();
    await page.evaluate(()=>mainPlayer.silence());
    const transfer=await page.evaluate(async()=>{
      const e=mainPlayer,c=e.context,entry=[...e.processors.values()].find(p=>p.body?.p.body==='bells'),body=entry.body;
      const pause=ms=>new Promise(r=>setTimeout(r,ms));
      const rms=()=>{body.meter.getFloatTimeDomainData(body.wave);return Math.sqrt(body.wave.reduce((s,v)=>s+v*v,0)/body.wave.length);};
      if(body.sample.file!=='Sanctuary_NATIVE.wav')throw Error('Bell did not acquire the local take');
      const cable=e.graph.links.find(l=>l.target===body.id&&l.port==='audio');
      const source=e.processors.get(cable.source).node;
      async function probe(hz){
        const osc=c.createOscillator(),gain=c.createGain();
        osc.frequency.value=hz;gain.gain.value=.12;osc.connect(gain).connect(source);
        osc.start();await pause(900);const driven=rms();osc.stop();await pause(160);const tail=rms();
        osc.disconnect();gain.disconnect();return {driven,tail};
      }
      const off=await probe(415.3);await pause(900);const on=await probe(293.66);
      return {off,on,modes:body.partials,events:e.graph.links.filter(l=>l.target===body.id&&l.port==='trigger').length};
    });
    assert.equal(transfer.events,0);assert(Math.abs(transfer.modes[0].hz-293.66)<2);
    assert(transfer.on.driven>.008&&transfer.on.driven>transfer.off.driven*4&&transfer.on.tail>.002);
    await page.getByRole('button',{name:'Cockpit',exact:true}).click();
    await page.getByRole('button',{name:'Acoustic mechanisms',exact:true}).click();
    const railFiles=['electrical_hum_primary.wav','ET2M_125Hz_acceleration_order_stabilized.wav','029_gear_impact_candidate.wav'];
    await upload('Rail recordings',railFiles.map((name,i)=>({name,mimeType:'audio/wav',buffer:take(2,100*(i+1),.08)})));
    await page.waitForFunction(()=>mainPlayer.banks.get('Rail recordings')?.length===3);
    await upload('Right-hand Bayan',{name:'G4.wav',mimeType:'audio/wav',buffer:take(2,392,.1)});
    await page.waitForFunction(()=>mainPlayer.banks.has('Right-hand Bayan'));
    await library.getByLabel('Mechanism instrument').selectOption('procession');
    await library.getByRole('button',{name:'Play mechanism instrument'}).click();
    await page.waitForFunction(()=>mainPlayer.graph.data.name.includes('Night procession'));
    await library.getByRole('button',{name:'Close acoustic library'}).click();await page.locator('#wire19Open').click();
    await selectPatch(page,'Requiem of Machines');
    await page.locator('#sharedStop').click();
    await page.evaluate(()=>mainPlayer.silence());
    await page.locator('#sharedMIDI').setInputFiles(midi);
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>[...mainPlayer.processors.values()].filter(p=>p.body?.lastNote.includes('MIDI')).length>=8);
    const roles=await page.evaluate(()=>[...mainPlayer.processors.values()].filter(p=>p.body).map(p=>[p.body.role,p.body.lastNote,p.body.hits]));
    for(const [role,,hits] of roles.filter(([role])=>['titan','left','right','hum','bells'].includes(role)))
      assert(hits.direct+hits.modal>0,role+' accepted no musical excitation');
    assert(roles.find(([id])=>id==='bells')[2].modal>0);
    assert(roles.some(([id,msg])=>id==='titan'&&msg.includes('03_Cs0.wav')));
    assert(roles.some(([id,msg])=>id==='bells'&&msg.includes('Sanctuary_NATIVE.wav')));
    assert(roles.some(([id,msg])=>id==='hum'&&msg.includes(railFiles[0])));
    assert(roles.some(([id,msg])=>id==='traction'&&msg.includes(railFiles[1])));
    assert(roles.some(([id,msg])=>id==='right'&&msg.includes('G4.wav')));
    assert(roles.some(([id,msg])=>id==='left'&&msg.includes('C4.wav')));
    const mechanismMix=await measure(page);
    assert(mechanismMix.rms>.009&&mechanismMix.peak<.99&&mechanismMix.clipped===0);
    console.log('Imported procession at master return',mechanismMix);
    await page.locator('#sharedStop').click();
    await selectPatch(page,'Metropolitan Colossus');
    await page.locator('#acHear').click();
    await page.waitForFunction(()=>[...mainPlayer.processors.values()].some(p=>p.body?.role==='hum'&&p.body.motor?.sample.file==='electrical_hum_primary.wav'));
    await page.getByRole('button',{name:'Cockpit',exact:true}).click();
    assert.equal(await page.evaluate(()=>mainPlayer.mode),'parallel');
    await page.locator('#wire19Open').click();await selectPatch(page,'Furnace Choir');
    assert.equal(await page.evaluate(()=>mainPlayer.bodyVoices),0);
    assert.deepEqual(errors,[]);
    console.log('PASS recording-derived modes, pitch selectivity, audio-only bell tail, imported MIDI across mechanisms and cleanup',JSON.stringify({transfer,roles}));
    await page.close();
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
