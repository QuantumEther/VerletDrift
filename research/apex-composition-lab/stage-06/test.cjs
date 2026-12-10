const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..'),mount='/VerletDrift/';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,url.pathname.slice(mount.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wav':'audio/wav'})[path.extname(file)]||'application/octet-stream');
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
function tone(seconds,channels=1){
  const rate=16000,frames=Math.floor(seconds*rate),wav=Buffer.alloc(44+frames*channels*2);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(channels,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*channels*2,28);
  wav.writeUInt16LE(channels*2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
  for(let i=0;i<frames;i++)for(let c=0;c<channels;c++){
    const hz=i<frames/2?440:523.25, value=Math.sin(2*Math.PI*hz*i/rate+c*.1)+.32*Math.sin(4*Math.PI*hz*i/rate);
    wav.writeInt16LE(Math.round(value*9500*Math.min(i/128,1)),44+(i*channels+c)*2);
  }
  return wav;
}
async function main(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let cls;
      Object.defineProperty(window,'ApexStudioAudio',{get:()=>cls,set(Base){cls=class extends Base{constructor(...args){super(...args);if(args.length<4)window.testAudio=this;}releaseShared(id){if(id!==undefined)(window.noteOffs??=[]).push(id);super.releaseShared(id);}};}});
      window.notes=[];
      document.addEventListener('apex-signal-event',e=>{if(['global','recording'].includes(e.detail.payload.source))window.notes.push(e.detail.payload);},true);
    });
    const open=async stage=>{await page.goto('http://127.0.0.1:'+server.address().port+mount+'research/apex-composition-lab/'+stage+'/');await page.locator('#studioWelcome').click();};
    const file={name:'Three tracks and pedal.mid',mimeType:'audio/midi',buffer:score()};
    const openPatch=async (label)=>{await page.getByRole('button',{name:'Gallery',exact:true}).click();await page.locator('.v-instrument').filter({hasText:label}).getByRole('button',{name:'Open patch'}).click();};
    await open('stage-05');
    await openPatch('Imperial Organ');
    await page.locator('#eb9File').setInputFiles(file);
    await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('9 notes'));
    await page.locator('#studioDrive').click();
    await page.waitForFunction(()=>document.querySelector('#statusText').textContent==='RUNNING');
    await page.locator('#eb9Play').dispatchEvent('click');
    await page.waitForFunction(()=>Number(document.querySelector('#eb9Seek').value)>.3);
    assert.equal(await page.evaluate(()=>testAudio.active.size),0);
    console.log('Stage V reproduced: imported 9-note, multi-track score advanced in Cathedral with zero patch voices.');

    await open('stage-06');
    await openPatch('Imperial Foundations');
    await page.locator('#eb9File').setInputFiles(file);
    await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('9 notes'));
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>testAudio.active.size>=24);
    const count=await page.evaluate(()=>testAudio.active.size);
    assert.equal(await page.evaluate(()=>testAudio.stats.rejected),0);
    await page.waitForFunction(()=>document.querySelector('#studioMeter').value>.0005);
    await page.locator('#sharedPause').click();
    await page.waitForFunction(()=>testAudio.active.size===0);
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>testAudio.active.size>=20);
    await page.waitForFunction(()=>window.noteOffs?.length>=9);
    await page.locator('[aria-label="Shared score position"]').evaluate(el=>{el.value=1.35;el.dispatchEvent(new Event('change'));});
    await page.waitForFunction(()=>document.querySelector('#v6Score').textContent.includes('1.4')||document.querySelector('#v6Score').textContent.includes('1.5'));
    await page.locator('#sharedStop').click();
    await page.waitForFunction(()=>testAudio.active.size===0);
    assert.match(await page.locator('#v6Score').textContent(),/0\.0/);

    await openPatch('The Last Sanctuary');
    await page.locator('#sharedMIDI').setInputFiles(file);
    await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('9 notes'));
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>[...testAudio.active].some(v=>v.tail));
    if(process.env.APEX_SCREENSHOTS){
      await page.getByRole('button',{name:'Perform',exact:true}).click();
      await page.screenshot({path:path.join(__dirname,'sanctuary-performance.png')});
    }
    await page.locator('#sharedStop').click();
    await page.waitForFunction(()=>[...testAudio.active].some(v=>v.tail)&&![...testAudio.active].some(v=>v.release));
    assert(await page.evaluate(()=>notes.some(n=>n.channel===1)&&notes.some(n=>n.note>=12&&n.note<=23)));

    await openPatch('Furnace Choir');
    await page.locator('#acHear').click();
    await page.waitForFunction(()=>testAudio.spectral.profiles.has('e3-alchemy-tilt'));
    await page.waitForFunction(()=>document.querySelector('#studioMeter').value>.0005);
    const measurement=await page.evaluate(()=>{
      const profile=testAudio.spectral.profiles.get('e3-alchemy-tilt');
      const filters=testAudio.processors.get('e3-alchemy-imprint').filters;
      return {peak:testAudio.peak(),bands:profile.bands,db:profile.db,gain:filters.map(x=>x.gain.value)};
    });
    assert.equal(measurement.bands.length,8);assert(measurement.gain.some(x=>Math.abs(x)>.05));
    if(process.env.APEX_SCREENSHOTS){
      await page.getByRole('button',{name:'Acoustic Lab',exact:true}).click();
      await page.locator('.ac-group button').filter({hasText:/^Enter$/}).click();
      await page.locator('.wire-canvas-hit[data-route="e3-alchemy-tilt>e3-alchemy-imprint:profile"]').dispatchEvent('click');
      await page.screenshot({path:path.join(__dirname,'spectral-studio.png')});
    }
    await page.locator('#sharedRecording').setInputFiles({name:'Two controlled pitches.wav',mimeType:'audio/wav',buffer:tone(2.8)});
    await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('Two controlled pitches.wav'));
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>notes.some(n=>n.source==='recording'&&n.confidence>=.72));
    await page.locator('#sharedStop').click();
    await openPatch('Three manuals');
    await page.locator('#sharedPlay').click();
    await page.waitForFunction(()=>[...testAudio.processors.values()].some(p=>p.body?.role==='right'&&p.body.hits.direct>0));
    await page.locator('#sharedStop').click();
    const bank=await page.evaluate(async sample=>{
      const snd=new File([Uint8Array.from(atob(sample),c=>c.charCodeAt(0))],'03_Cs0.wav',{type:'audio/wav'});
      const manifest=new File(['{"samples":[{"filename":"03_Cs0.wav","midi_note":34}]}'],'manifest.json');
      const [entry]=await testAudio.loadBank('Fixture bank',[snd,manifest]);
      return [entry.buffer.duration,entry.buffer.numberOfChannels,entry.root];
    },tone(21,2).toString('base64'));
    assert.deepEqual(bank,[21,2,34]);
    console.log('PASS analyzed WAV to graph and 21-second stereo local bank with manifest root',bank);
    assert.deepEqual(errors,[]);
    console.log('Stage VI PASS: shared import, '+count+' concurrent voices, pause/restart/stop, note-off, long bell tail, bass folding and live octave-band imprint.',measurement);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
