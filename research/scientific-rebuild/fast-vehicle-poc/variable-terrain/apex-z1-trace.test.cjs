const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture,uploads}=require('./apex-patch-audit.cjs');

function installTiming(){
 return {async traceTiming(edit){
  const totals={evaluation:[],audioApply:[],readouts:[],canvas:[]};
  window.apexPaintSamples=totals.canvas;
  let audio=0;
  const original=wireAudioGroups.map(group=>group.apply);
  wireAudioGroups.forEach((group,i)=>{group.apply=()=>{
   const start=performance.now();original[i]();audio+=performance.now()-start;
  }});
  try{
   for(let i=0;i<60;i++){
    STATE.speed=5+i*.06;audio=0;
    const start=performance.now();wireEvaluate(1/60);
    totals.evaluation.push(Math.max(0,performance.now()-start-audio));
    totals.audioApply.push(audio);
    const visuals=performance.now();
    if(edit)wireRender();else wireReadouts();
    totals.readouts.push(performance.now()-visuals);
    await new Promise(requestAnimationFrame);
   }
  }finally{
   wireAudioGroups.forEach((group,i)=>{group.apply=original[i]});
   window.apexPaintSamples=null;
  }
  return Object.fromEntries(Object.entries(totals).map(([name,values])=>{
   values.sort((a,b)=>a-b);
   return [name,{count:values.length,p95:values[Math.floor(values.length*.95)]??null}];
  }));
 }};
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1460,height:1050}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await fixture(page,{version:'z1',initialize:false,extend:installTiming,transform:html=>
   html.replace('requestAnimationFrame(draw)','requestAnimationFrame(()=>{const start=performance.now();draw();window.apexPaintSamples?.push(performance.now()-start)})')});
  await page.locator('#exploreApex').click();
  await page.evaluate(()=>lab.initialize());await uploads(page);
  await page.locator('#wire19Open').click();
  const card=id=>page.locator('.wire-canvas-card[data-endpoint="'+id+'"]');
  const title=id=>card(id).locator('.wire-canvas-name');
  const socket=(id,side)=>card(id).locator('[data-jack="'+side+'"]');
  const graph=()=>page.evaluate(()=>lab.graph());
  async function add(name){
   await page.keyboard.press('Shift+a');
   await page.keyboard.type(name);
   await page.locator('#wireQuickInsert').click();
  }
  async function connect(source,target){
   await socket(source,'out').click();await socket(target,'in').click();
  }
  async function map(source,target,high,toLow,toHigh){
   await connect(source,target);
   const dialog=page.getByRole('dialog',{name:'Map Range'}),fields=dialog.getByRole('spinbutton');
   await fields.nth(0).fill('0');await fields.nth(1).fill(String(toLow));
   await fields.nth(2).fill(String(high));await fields.nth(3).fill(String(toHigh));
   await dialog.getByRole('button',{name:'Connect mapped cable'}).click();
  }
  await add('vehicle speed (m/s)');await add('rate of change');await add('distance');
  await connect('speedPhysical','node-rate-1');
  await map('node-rate-1','envDistance',10,2,10);
  const dep=page.locator('#wireDependencies');
  await title('envDistance').click();
  assert.match(await dep.innerText(),/Upstream \(3\)/);
  await dep.getByRole('button',{name:'Rate of Change',exact:true}).first().click();
  assert.match(await dep.innerText(),/Downstream \(2\)/);
  const info=await graph();
  assert.equal(info.nodes.find(n=>n.kind==='rate').unit,'rate:m/s');
  assert.equal(info.nodes.find(n=>n.kind==='map').unit,'m');
  await page.evaluate(()=>{lab.speed(0,.5);lab.speed(7.2,.1)});
  await title('node-map-1').click();
  assert.match(await dep.innerText(),/m\/s².*clamped/s);
  await page.waitForFunction(()=>Math.abs(lab.distanceGain()-10**(-.85))<.002);
  await page.evaluate(()=>{for(let i=0;i<20;i++)lab.speed(7.2,.1)});
  await title('envDistance').click();
  assert.match(await dep.innerText(),/Manual 1 m · Effective now 2 m · Live driver/);
  await page.waitForFunction(()=>Math.abs(lab.distanceGain()-2**(-.85))<.002);
  await socket('speedPhysical','out').click({modifiers:['Control','Shift']});
  await socket('node-rate-1','out').click({modifiers:['Control','Shift']});
  await socket('envDistance','out').click({modifiers:['Control','Shift']});
  await page.waitForTimeout(220);
  await page.evaluate(()=>lab.speed(7.2,.1));
  assert.equal(await page.locator('#wireTraces [data-probe]').count(),3);
  for(const text of await page.locator('#wireTraces [data-probe]').allTextContents())assert.match(text,/−6 s to now/);
  assert.deepEqual(await graph(),info);
  await page.locator('#wire19List').getByRole('button',{name:'Remove cable'}).click();
  assert.equal(await page.evaluate(()=>lab.read('envDistance')),1);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await graph(),info);

  await add('dispatcher playback');
  await map('speedPhysical','radSpeed',20,.75,1.25);
  await page.evaluate(()=>{lab.speed(36,.5);lab.trackRates()});
  await title('radSpeed').click();
  assert.match(await dep.innerText(),/Effective now 1 ×.*No announcement recorded/);
  const preset=await page.evaluate(()=>lab.save());
  await page.locator('#wire19Panel header button').click();
  await page.getByRole('button',{name:'Radiophonic alerts',exact:true}).click();
  await page.locator('#radStart').click();
  await page.waitForFunction(()=>lab.clipRates.includes(1));
  await page.getByRole('button',{name:'Radiophonic alerts',exact:true}).click();
  await page.locator('#wire19Open').click();
  await title('radSpeed').click();
  await page.evaluate(()=>lab.speed(72,.5));
  await page.waitForFunction(()=>document.querySelector('#wireDependencies').textContent.includes('Last used 1 ×'));
  assert.match(await dep.innerText(),/Effective now 1.25 ×.*Last used 1 ×/s);
  assert.equal(await page.locator('#wireTraces [data-probe="speedPhysical"] svg title').last().textContent(),'Announcement start');
  if(process.env.APEX_TRACE_TIMING){
   console.log('Trace timing (ms, p95)',JSON.stringify({nodes:preset.wireGraph.nodes.length,cables:preset.wireGraph.links.length,
    driving:await page.evaluate(()=>lab.traceTiming(false)),editing:await page.evaluate(()=>lab.traceTiming(true))}));
  }
  await page.locator('#wire19List').getByRole('button',{name:'Remove cable'}).click();
  assert.equal(await page.evaluate(()=>lab.read('radSpeed')),.96);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await graph(),preset.wireGraph);
  await page.locator('#presetFile').setInputFiles({name:'routes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await page.waitForFunction(()=>document.querySelector('#historyStatus').textContent.startsWith('Loaded routes.json'));
  assert.deepEqual(await graph(),preset.wireGraph);
  assert.deepEqual(errors,[]);
  console.log('Distance gain and dispatcher AudioBufferSource rate verified against UI traces, fallbacks, Undo and preset import.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
