const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

function hooks(){
 let input, meter;
 return {
  field:()=>({notes:EB9.score.notes,frames:EB9.score.frames?.length}),
  async excite(){
   await eb10Init();
   input=AC.createOscillator();input.frequency.value=75;
   const gain=AC.createGain();gain.gain.value=.08;input.connect(gain).connect(LOOP_BUS);input.start();
   meter=AC.createAnalyser();EB10.output.connect(meter);
  },
  async render(){
   Object.assign(STATE,{mode:'running',rpm:1700,speed:8});
   EB9.playing=true;EB9.pos=.7;EB9.last=AC.currentTime;
   eb10Update(EB9.ui+40);
   await new Promise(resolve=>setTimeout(resolve,240));
   const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);
   return {voices:EB10.frame.map(b=>b.f),monitor:!!acoustic.source,peak:Math.max(...data.map(Math.abs))};
  }
 };
}
function wav(){
 const b=Buffer.alloc(44+64000);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);
 b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);
 b.write('data',36);b.writeUInt32LE(b.length-44,40);
 for(let i=0;i<32000;i++)b.writeInt16LE(Math.round(4500*Math.sin(i*2*Math.PI*443/16000)),44+i*2);
 return {name:'detuned.wav',mimeType:'audio/wav',buffer:b};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await fixture(page,{version:'z1',extend:hooks});
  const file=page.locator('#eb9File');
  const complete=()=>page.waitForFunction(()=>/Analysis complete|Cached analysis loaded/.test(document.querySelector('#afStatus').textContent));
  const start=performance.now();
  await file.setInputFiles(process.env.APEX_TEST_MP3||wav());await complete();
  const field=await page.evaluate(()=>lab.field());
  assert(field.frames>0&&field.notes.some(n=>Math.abs(n.hz-443)<2));
  console.log('Browser decode + worker + UI (ms):',Math.round(performance.now()-start));
  await page.evaluate(()=>lab.excite());
  for(const mode of ['notes','spectral','hybrid']){
   await page.evaluate(mode=>{document.querySelector('#afMode').value=mode},mode);
   const output=await page.evaluate(()=>lab.render());
   assert(output.voices.some(f=>Math.abs(f-443)<3),JSON.stringify(output));
   assert(output.voices.length<=12&&!output.monitor&&output.peak>1e-6&&output.peak<1,JSON.stringify(output));
   console.log(mode,output);
  }
  await page.evaluate(()=>{document.querySelector('#afMusic').value='0'});
  const independent=await page.evaluate(()=>lab.render());
  assert(independent.voices.some(f=>Math.abs(f-443)<3)&&independent.peak>1e-6);
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#afExport').evaluate(el=>el.click())]);
  await file.setInputFiles({name:'field.apexfield',mimeType:'application/json',buffer:require('node:fs').readFileSync(await download.path())});
  await page.waitForFunction(()=>document.querySelector('#afStatus').textContent==='Precomputed field loaded');
  assert.deepEqual(await page.evaluate(()=>lab.field()),field);
  await file.setInputFiles({name:'corrupt.mp3',mimeType:'audio/mpeg',buffer:Buffer.from('invalid bytes')});
  await page.waitForFunction(()=>document.querySelector('#afStatus').textContent.startsWith('Import failed'));
  assert.deepEqual(await page.evaluate(()=>lab.field()),field);
  // A standard format-0 MIDI track with one A4 note, 96 ticks long.
  const midi=Buffer.from('4d546864000000060000000100604d54726b0000000c009045646080450000ff2f00','hex');
  await file.setInputFiles({name:'legacy.mid',mimeType:'audio/midi',buffer:midi});
  await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('SMF 0'));
  assert.equal((await page.evaluate(()=>lab.field())).notes[0].n,69);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
