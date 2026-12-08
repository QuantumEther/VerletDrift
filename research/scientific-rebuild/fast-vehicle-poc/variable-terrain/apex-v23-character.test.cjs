const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1460,height:1050}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await fixture(page,{version:process.env.APEX_VERSION||'23'});
  await page.locator('#wire19Open').click();
  await page.evaluate(()=>lab.apply({version:2,nodes:[{id:'node-test',kind:'constant',value:.33}],links:[{source:'node-test',target:'rbLevel',port:'in'}]}));
  const read=id=>page.evaluate(key=>lab.read(key),id);
  const before=await page.evaluate(()=>lab.save());
  await page.locator('#characterAnchor').selectOption('Rally kei');
  await page.locator('#characterSeed').fill('47');
  await page.getByLabel('Lock Cabin').check();
  await page.locator('#characterRoll').click();
  const preview=await read('treble');
  assert.notEqual(preview,Number(before.settings.treble));
  assert.equal(await read('bass'),Number(before.settings.bass));
  assert.equal(await read('rbLevel'),.33);
  assert.deepEqual(await page.evaluate(()=>lab.save()),before);
  await page.waitForFunction(value=>Math.abs(lab.trebleGain()-value)<.05,preview);
  await page.locator('#characterA').click();
  assert.equal(await read('treble'),Number(before.settings.treble));
  await page.locator('#characterB').click();
  assert.equal(await read('treble'),preview);
  await page.locator('#characterRoll').click();
  assert.equal(await read('treble'),preview);
  await page.locator('#characterKeep').click();
  const kept=await page.evaluate(()=>lab.save());
  assert.equal(Number(kept.settings.treble),preview);
  assert.deepEqual(kept.vehicle,before.vehicle);
  assert.deepEqual(kept.wireGraph,before.wireGraph);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await page.evaluate(()=>lab.save()),before);
  await page.locator('#characterHistory').selectOption('0');
  assert.equal(await read('treble'),preview);
  await page.locator('#characterDiscard').click();
  assert.equal(await read('treble'),Number(before.settings.treble));
  assert.deepEqual(errors,[]);
  console.log('V23 Character audition, audible gain, locks, deterministic seed, keep, undo, and history passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
