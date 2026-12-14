'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.APEX_BASE??'http://127.0.0.1:3994/';
const stage=base+'research/apex-composition-lab/stage-07/index.html?phase4=blip';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(stage);
  await page.getByRole('button',{name:'Explore recorded blip',exact:true}).click();
  const dialog=page.locator('#phase4BlipDialog');
  assert(await dialog.isVisible());
  assert.match(await dialog.locator('.blip-status').innerText(),/Legacy path active/);
  await dialog.getByRole('button',{name:'Start generated engine fixture',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('status')?.dataset.state==='run',null,{timeout:20000});
  await dialog.getByRole('checkbox',{name:'Enable graph instead of legacy blip'}).check();
  await page.evaluate(()=>{document.activeElement.blur();});
  await page.keyboard.down('w');await page.waitForTimeout(23);await page.keyboard.up('w');
  await page.waitForFunction(()=>document.querySelector('.blip-tail')?.textContent.includes('scheduled'));
  let timeline=await dialog.locator('.blip-tail').innerText();
  assert.match(timeline,/Generated idle slice|Generated low-mid slice/);
  assert.equal((timeline.match(/scheduled/g)??[]).length,1,'Only one triggered playback');
  await page.waitForFunction(()=>document.querySelector('.blip-tail')?.textContent.includes('pre-FX peak'),null,{timeout:3500});
  timeline=await dialog.locator('.blip-tail').innerText();
  assert.match(timeline,/observed [\d.]+ s pre-FX peak/);
  assert.doesNotMatch(await page.locator('#assetInfo').innerText(),/^BLIP/);
  const pcm=await page.evaluate(async()=>{
   const sr=24000,length=sr;
   async function render(useGraph){
    const offline=new OfflineAudioContext(1,length,sr),buffer=ApexBlip.fixture(offline)[0].buffer;
    const start=.05, gain=.68, end=start+buffer.duration, release=Math.min(.075,buffer.duration*.25);
    const engine=offline.createOscillator(),level=offline.createGain(),loop=offline.createGain();
    engine.frequency.value=82;level.gain.value=.11;engine.connect(level).connect(loop).connect(offline.destination);
    engine.start(0);
    if(useGraph){
     const context={get currentTime(){return start;},state:'running',
      createBufferSource:offline.createBufferSource.bind(offline),createGain:offline.createGain.bind(offline)};
     const player=ApexBlip.createPlayer(()=>({context,destination:offline.destination,loop}));
     const result=player.play({sample:{buffer,label:'Generated idle slice'},pitch:0,blend:1,gain});
     if(result.time!==start)throw Error('Playback was not scheduled');
    }else{
     // Stage 07 reference envelope and legacy loop replacement.
     const source=offline.createBufferSource(),g=offline.createGain();
     source.buffer=buffer;source.connect(g).connect(offline.destination);
     g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+.018);
     g.gain.setValueAtTime(gain,end-release);g.gain.linearRampToValueAtTime(0,end);
     loop.gain.setTargetAtTime(1-.82*gain,start,.009);
     loop.gain.setTargetAtTime(1,end-release,.022);
     source.start(start);
    }
    const result=await offline.startRendering();
    return result.getChannelData(0);
   }
   const a=await render(false),b=await render(true);
   let maxError=0,peak=0,sum=0,maxDelta=0;
   for(let i=0;i<length;i++){
    maxError=Math.max(maxError,Math.abs(a[i]-b[i]));
    peak=Math.max(peak,Math.abs(b[i]));sum+=b[i]**2;
    if(i>0)maxDelta=Math.max(maxDelta,Math.abs(b[i]-b[i-1]));
   }
   return {sampleRate:sr,count:length,maxError,peak,rms:Math.sqrt(sum/length),maxDelta,samples:[...b]};
  });
  assert.equal(pcm.maxError,0);
  assert(pcm.peak>0&&pcm.peak<.8);
  assert(pcm.maxDelta<.02);
  assert.deepEqual(errors,[]);
  const {samples,...audio}=pcm;
  const wav=Buffer.alloc(samples.length*2+44);
  wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(audio.sampleRate,24);
  wav.writeUInt32LE(audio.sampleRate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
  samples.forEach((v,i)=>wav.writeInt16LE(Math.round(v*32767),44+i*2));
  fs.writeFileSync(path.join(__dirname,'blip-generated-comparison.wav'),wav);
  const proof={browser:browser.version(),fixtureEngine:true,observedPreFX:true,timeline,audio};
  fs.writeFileSync(path.join(__dirname,'blip-browser-results.json'),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
