'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'../../..');
const stage='/research/apex-composition-lab/stage-07/';
const destination=process.env.APEX_CAPTURES;
const fixtures=fs.mkdtempSync(path.join(os.tmpdir(),'apex-sound-'));
function tone(seconds){
 const rate=16000,wav=Buffer.alloc(44+2*Math.round(seconds*rate));
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
 wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 for(let i=0;i<(wav.length-44)/2;i++)wav.writeInt16LE(Math.round(8000*Math.sin(i*2*Math.PI*97/rate)),44+i*2);
 return wav;
}
const good=tone(92.1067);
function library(name,assets,files){
 const dir=path.join(fixtures,name);fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,'library.json'),JSON.stringify({schema_version:1,assets}));
 for(const [filename,bytes] of Object.entries(files))fs.writeFileSync(path.join(dir,filename),bytes);
 return dir;
}
const missing=library('Missing required engine',{engine:'original.wav'},{});
const optional=library('Missing optional coast',{engine:'base.wav',coasting:'missing.wav'},{'base.wav':good});
const complete=library('Representative library',{engine:'base.wav',coasting:'coasting-loop.wav'},{'base.wav':good,'coasting-loop.wav':tone(4)});
const master=path.join(fixtures,'APEX_Sound_Library');
const rail=path.join(master,'03_Rail_Acoustics_R2');
fs.mkdirSync(rail,{recursive:true});
fs.cpSync(complete,path.join(master,'01_ElectroBayan'),{recursive:true});
const dg=path.join(master,'02_DG_R4');fs.mkdirSync(dg);
fs.writeFileSync(path.join(dg,'engine.json'),'{broken');
const railNames=['electrical_hum_primary.wav','011_door_shut_impact_candidate.wav','013_hiss_A_soft_release_natural.wav',
 '020_hiss_B_strong_release_natural.wav','bogie_steady_tonal_roll_loop.wav','bogie_repeating_rolling_impulses_loop.wav'];
for(const hz of [125,175,225,275])for(const direction of ['acceleration','deceleration'])railNames.push('ET2M_'+hz+'Hz_'+direction+'_order_stabilized.wav');
for(const filename of railNames)fs.writeFileSync(path.join(rail,filename),tone(.5));
const invalid=path.join(fixtures,'invalid-engine.wav');fs.writeFileSync(invalid,'broken');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+server.address().port+stage);
  await page.locator('#libraryOverlay').click();
  const panel=page.getByRole('dialog',{name:'Sound Library',exact:true});
  const start=panel.getByRole('button',{name:'Start engine',exact:true});
  const status=role=>panel.locator('[data-role="'+role+'"] [data-state]');
  const expectState=(role,state)=>page.waitForFunction(([role,state])=>document.querySelector('#soundLibrary [data-role="'+role+'"] [data-state]')?.dataset.state===state,[role,state]);
  assert.ok(await panel.isVisible());
  assert.ok(await start.isDisabled());
  const chooser=page.waitForEvent('filechooser');
  await panel.getByRole('button',{name:'Choose master folder'}).click();
  await (await chooser).setFiles(missing);
  await expectState('engine','error');
  assert.match(await status('engine').textContent(),/original\.wav/);
  assert.ok(await start.isDisabled());
  await page.locator('#libraryFolder').setInputFiles(optional);
  await expectState('engine','ready');
  await page.waitForFunction(()=>!document.querySelector('#soundStart').disabled);
  assert.match(await status('coasting').textContent(),/missing\.wav/);
  if(destination){fs.mkdirSync(destination,{recursive:true});await panel.screenshot({path:path.join(destination,'startup-sound-library.png')});}
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('#exploreApex').click();
  await page.locator('#libraryOpen').click();
  assert.ok(await panel.isVisible());
  await page.locator('#libraryFolder').setInputFiles(master);
  await expectState('coasting','ready');
  await page.waitForFunction(()=>!document.querySelector('#soundStart').disabled);
  assert.match(await status('coasting').textContent(),/coasting-loop\.wav/);
  assert.match(await page.locator('#v17_dg').textContent(),/engine\.json/);
  assert.equal(await page.locator('#v17_rail').getAttribute('data-state'),'warning');
  assert.match(await page.locator('#v17_rail').textContent(),/electrical_hum_clean\.wav/);
  const presetChooser=page.waitForEvent('filechooser');
  await panel.getByRole('button',{name:'Load preset',exact:true}).click();
  assert.equal(await (await presetChooser).element().getAttribute('id'),'presetFile');
  const replacement=page.waitForEvent('filechooser');
  await panel.getByRole('button',{name:'Replace Base engine',exact:true}).click();
  await (await replacement).setFiles(invalid);
  await expectState('engine','error');
  assert.match(await status('engine').textContent(),/invalid-engine\.wav/);
  assert.ok(await start.isDisabled());
  await page.locator('#sourceFile').setInputFiles(path.join(complete,'base.wav'));
  await expectState('engine','ready');
  if(destination)await panel.screenshot({path:path.join(destination,'cockpit-sound-library.png')});
  await start.click();
  await panel.waitFor({state:'hidden'});
  const welcome=await browser.newPage();
  welcome.on('pageerror',error=>errors.push(error.message));
  await welcome.goto('http://127.0.0.1:'+server.address().port+stage);
  await welcome.locator('#libraryOverlay').click();
  await welcome.locator('#libraryFolder').setInputFiles(complete);
  await welcome.locator('#soundStart').click();
  await welcome.locator('#soundLibrary').waitFor({state:'hidden'});
  await assert.doesNotReject(()=>welcome.locator('#overlay').waitFor({state:'hidden'}));
  await welcome.close();
  assert.deepEqual(errors,[]);
  console.log('Startup and Cockpit, folder selection, optional omission, required file error, invalid WAV, retry, preset picker and engine start passed.');
 }finally{await browser.close();server.close();fs.rmSync(fixtures,{recursive:true,force:true});}
}
run().catch(error=>{console.error(error);process.exitCode=1;server.close();});
