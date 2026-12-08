const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1460,height:1050}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await fixture(page,{version:'21'});
  await page.locator('#wire19Open').click();
  const read=()=>page.evaluate(()=>lab.graph());
  const fresh=await read();
  const seed=page.locator('#wireRollSeed'),roll=page.locator('#wireRandomize');
  await seed.fill('17');await roll.click();
  const first=await read();
  assert(first.links.length>0);
  assert.match(await page.locator('#wireRollLast').textContent(),/Seed 17/);
  await roll.click();assert.deepEqual(await read(),first);
  await seed.fill('51');await roll.click();
  assert.notDeepEqual(await read(),first);
  await page.locator('#wireCanvasBoard').focus();
  await page.keyboard.press('Control+z');assert.deepEqual(await read(),first);
  const preset=await page.evaluate(()=>lab.save());
  await page.evaluate(p=>lab.load(p),preset);assert.deepEqual(await read(),first);
  await page.getByText('Presets',{exact:true}).click();
  for(const id of ['rev','pedal','load','distance','boom']){
   await page.evaluate(g=>lab.apply(g),fresh);
   await page.locator('#wireRecipe').selectOption(id);await page.locator('#wireRecipeApply').click();
   assert((await read()).links.length>0,id);
  }
  await page.locator('#wireRollScope').selectOption('bayan');
  await roll.click();
  const combined=await read();
  assert(combined.links.some(link=>link.target==='boomGain'));
  assert(combined.links.some(link=>['eb9Mix','rbBright'].includes(link.target)));
  assert.deepEqual(errors,[]);
  console.log('V21 presets, deterministic rolls, undo, saved patch and existing target protection passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
