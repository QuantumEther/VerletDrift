'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.APEX_ROOT || 'http://127.0.0.1:4516/research/apex-composition-lab/';
const sizes = [[1280,800],[1440,960],[1920,1080],[2560,1440]];
const button = (page,name) => page.getByRole('button',{name,exact:true}).first();
async function screenshot(page,stage,state) {
  const filename = stage+'-'+state+'.jpg';
  await page.screenshot({path:__dirname+'/'+filename,quality:85,animations:'disabled'});
  return filename;
}
async function layout(page,selector) {
  return page.locator(selector).evaluate(element=>{
    const rect = element.getBoundingClientRect();
    return {
      x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height),
      visible:rect.x>=0 && rect.y>=0 && rect.right<=innerWidth+1 && rect.bottom<=innerHeight+1,
      fontPx:parseFloat(getComputedStyle(element).fontSize),
      focusable:element.tabIndex>=0
    };
  });
}
async function trial(browser,stage) {
  const current = stage==='stage-08';
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+stage+'/');
  const frame = current ? page.frameLocator('#engine') : page;
  const open = async first => {
    const label = current ? 'Node Editor' : first ? 'Open Acoustic Studio' : 'Acoustic Studio';
    await button(page,label).press('Enter');
    await frame.locator('#wireToolbarAdd').waitFor({state:'visible'});
    await page.waitForTimeout(350);
  };
  if(current) await page.locator('#loading').waitFor({state:'hidden'});
  await open(true);
  const initial = await frame.locator('dialog[open]').evaluateAll(elements=>elements.map(d=>[d.id,d.matches(':modal')]));
  const layoutSamples = [];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(300);
    const add = await layout(frame,'#wireToolbarAdd');
    const canvas = await layout(frame,'#wireCanvasBoard');
    layoutSamples.push({width,height,add,canvas});
  }
  await page.setViewportSize({width:1280,height:800});
  await page.waitForTimeout(450);
  const start = performance.now();
  await frame.locator('#wireToolbarAdd').press('Enter');
  const quick = frame.locator('#wireQuickSearch');
  await quick.waitFor({state:'visible'});
  const autofocus = await quick.evaluate(el=>document.activeElement===el);
  await quick.fill('throttle');
  const select = frame.locator('#wireQuickResults');
  const choices = await select.evaluate(el=>Array.from(el.options,o=>[o.value,o.textContent]));
  const searchMs = performance.now()-start;
  const screenshots = [await screenshot(page,stage,'search')];
  await select.selectOption('Control:throttle');
  await frame.locator('#wireQuickInsert').press('Enter');
  const throttle = frame.locator('#wireCanvasBoard [data-endpoint="throttle"]').first();
  await throttle.waitFor({state:'attached'});
  await page.waitForTimeout(250);
  const selected = () => frame.locator('#wire19Heading').innerText().then(text=>text.includes('Throttle'));
  const before = await selected();
  const master = () => frame.locator('#vol').count().then(count=>
    count ? frame.locator('#vol').evaluate(el=>el.value??null) : null);
  const initialMaster = await master();
  const returned = performance.now();
  await button(page,'Cockpit').press('Enter');
  await frame.locator('#wireToolbarAdd').waitFor({state:'hidden'});
  await (current ? page.locator('#power') : button(page,'Acoustic Studio')).waitFor({state:'visible'});
  const returnMs = performance.now()-returned;
  const modalAfter = await frame.locator('dialog[open]').evaluateAll(elements=>elements.map(d=>[d.id,d.matches(':modal')]));
  await page.waitForTimeout(500);
  screenshots.push(await screenshot(page,stage,'cockpit'));
  for (const sample of layoutSamples) {
    const {width,height} = sample;
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    sample.performance = await layout(page,current?'#power':'#powerBtn');
    sample.scrollY = await page.evaluate(()=>Math.max(0,document.documentElement.scrollHeight-innerHeight));
  }
  await page.setViewportSize({width:1280,height:800});
  await open(false);
  const after = await selected();
  const retained = !!(await throttle.count());
  const finalMaster = await master();
  const output = {stage,layoutSamples,screenshots,initial,modalAfter,autofocus,choices,searchMs,returnMs,
    before,after,retained,initialMaster,finalMaster,errors};
  console.log(JSON.stringify(output));
  fs.writeFileSync(__dirname+'/'+stage+'.json',JSON.stringify(output,null,2)+'\n');
  assert.ok(retained);
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
  try {
    for(const stage of process.argv.length>2 ? process.argv.slice(2) : ['stage-07','stage-08'])
      await trial(browser,stage);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
