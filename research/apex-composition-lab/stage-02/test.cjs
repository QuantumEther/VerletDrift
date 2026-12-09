// Run from Stage II with the checkout's existing Playwright installation.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '../../..');
const prefix = '/VerletDrift/';
const launch = prefix+'research/apex-composition-lab/stage-02/';
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.wav':'audio/wav'};

const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
  const file = path.resolve(root,url.pathname.slice(prefix.length)+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--disable-webgl','--disable-gpu','--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page=await browser.newPage({viewport:{width:1440,height:950}});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port+launch);
    const ui=key=>page.locator('#eventPatch [data-ui="'+key+'"]');
    const node=id=>page.locator('#eventPatch [data-node="'+id+'"]');
    const text=async (locator,pattern)=>await page.waitForFunction(([selector,source])=>new RegExp(source).test(document.querySelector(selector)?.textContent),[locator,pattern.source]);
    const status=pattern=>text('#eventPatch [data-ui=status]',pattern);
    const active=pattern=>text('#eventPatch [data-ui=voices]',pattern);
    const peak=()=>page.waitForFunction(()=>document.querySelector('#eventPatch [data-ui=meter]').value>.0008);
    const demo=async i=>{await ui('demos').selectOption(String(i));await ui('openDemo').click();};
    const strike=async()=>await node('strike').getByRole('button',{name:'Strike',exact:true}).click();

    await page.locator('#eventPatchWelcome').click();
    await strike();await status(/Manual trigger.*intensity 0\.22/);await active(/1 active/);await peak();
    await ui('links').selectOption({label:'Manual trigger strike → bell / trigger'});
    await ui('disconnect').click();
    await active(/1 active/);
    await ui('panic').click();await active(/0 active/);
    await strike();await active(/0 active/);
    await node('strike').getByRole('button',{name:'Manual trigger output event strike'}).click();
    await node('bell').getByRole('button',{name:'Modal resonator input trigger bell'}).click();
    await strike();await active(/1 active/);await peak();
    await active(/0 active/);
    console.log('Manual audio, natural release, disconnect, reconnect and panic passed');

    await ui('drive').click();
    await text('#eventPatch [data-ui=driveState]',/9[0-9][0-9] RPM/);
    await page.waitForFunction(()=>document.querySelector('#statusText').textContent==='RUNNING');
    await ui('up').click();
    await status(/Gear engagement 1 · .*N·m.*intensity/);
    await peak();
    await ui('neutral').click();
    await text('#eventPatch [data-ui=driveState]',/gear N/);
    await ui('panic').click();
    await ui('assist').uncheck();
    await page.keyboard.down('a');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>Number(document.querySelector('#eventPatch [data-ui=driveState]').textContent.split(' ')[0])>1500);
    await page.keyboard.press('1');
    await status(/Gear engagement 1 · .*N·m.*intensity/);
    await page.keyboard.up('w');
    await page.keyboard.up('a');
    const hard=Number((await ui('status').textContent()).match(/intensity ([\d.]+)/)[1]);
    console.log(await ui('status').textContent());
    assert(hard>.22,'Live engine torque should increase the bell intensity: '+await ui('status').textContent());
    await ui('neutral').click();
    await text('#eventPatch [data-ui=driveState]',/gear N/);
    console.log('Live z1 fixture startup, actual gear events and higher torque excitation passed');

    await demo(1);
    await ui('extended').check();
    await page.keyboard.down('w');
    await status(/Redline crossing/);await peak();
    await page.keyboard.up('w');
    await demo(2);
    await page.keyboard.down('a');await page.waitForTimeout(500);await page.keyboard.up('a');
    await status(/Clutch release/);await peak();
    console.log('Physical redline and clutch edges triggered the demonstration voices');

    await demo(3);
    await ui('keys').getByRole('button',{name:'C',exact:true}).click();
    await status(/MIDI notes 60/);await peak();await active(/2 active/);
    const midi=Buffer.from('4d546864000000060000000100604d54726b0000000c009045646080450000ff2f00','hex');
    await ui('midiFile').setInputFiles({name:'note.mid',mimeType:'audio/midi',buffer:midi});
    await status(/1 MIDI notes ready/);await ui('phrase').click();await status(/MIDI notes 69/);await peak();

    await ui('name').fill('Verified patch');await ui('name').press('Tab');
    const [download]=await Promise.all([page.waitForEvent('download'),ui('save').click()]);
    const bytes=fs.readFileSync(await download.path());
    assert.equal(JSON.parse(bytes).name,'Verified patch');
    await ui('new').click();assert.equal(await page.locator('.e03-card').count(),0);
    await ui('patchFile').setInputFiles({name:'verify.e03.json',mimeType:'application/json',buffer:bytes});
    await status(/Loaded Verified patch/);assert.equal(await page.locator('.e03-card').count(),3);
    const invalid=JSON.parse(bytes);
    invalid.links[0].port='pitch';
    await ui('patchFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});
    await status(/compatible output/);assert.equal(await page.locator('.e03-card').count(),3);
    await ui('panic').click();await active(/0 active/);

    const crowded={version:1,name:'Voice cap',nodes:[{id:'hit',kind:'manual',params:{}}],links:[]};
    for(let i=0;i<13;i++){
      crowded.nodes.push({id:'voice'+i,kind:'resonator',params:{decay:6}});
      crowded.links.push({from:'hit',to:'voice'+i,port:'trigger'});
    }
    await ui('patchFile').setInputFiles({name:'cap.e03.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(crowded))});
    await node('hit').getByRole('button',{name:'Strike',exact:true}).click();
    await status(/Voice limit reached/);await active(/12 active/);await peak();
    await ui('panic').click();await active(/0 active/);

    const rate=8000, length=4000, wav=Buffer.alloc(44+length*2);
    wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
    wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
    wav.write('data',36);wav.writeUInt32LE(length*2,40);
    for(let i=0;i<length;i++)wav.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*240*i/rate)),44+i*2);
    await ui('sampleFile').setInputFiles({name:'fixture.wav',mimeType:'audio/wav',buffer:wav});
    await status(/Choose Local sample/);
    await demo(2);
    await node('felt').getByLabel('Sound').selectOption('local');
    await strike();await status(/Manual trigger.*Sample playback/);await peak();await active(/0 active/);
    await ui('patchFile').setInputFiles({name:'verify.e03.json',mimeType:'application/json',buffer:bytes});
    await status(/Loaded Verified patch/);
    console.log('Bounded polyphony, panic cleanup and local sample playback passed');
    await ui('close').click();await page.locator('#wire19Open').click();
    assert(await page.locator('#wire19Panel').getByRole('button',{name:'Event Patch',exact:true}).isVisible());
    await page.locator('#wire19Panel').getByRole('button',{name:'Event Patch',exact:true}).click();
    assert(await ui('arm').isVisible());
    await ui('drive').click();
    await page.waitForFunction(()=>document.querySelector('#statusText').textContent==='STANDBY');
    await page.reload();await page.locator('#eventPatchWelcome').click();
    assert.equal(await ui('name').inputValue(),'Verified patch');
    await active(/0 active/);assert.deepEqual(errors,[]);
    console.log('MIDI input, file round trip, validation, stock editor entry, shutdown and reload passed');
  }finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
