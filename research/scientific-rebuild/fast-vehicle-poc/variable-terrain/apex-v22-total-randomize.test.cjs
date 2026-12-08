const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1460,height:1050}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await fixture(page,{version:'22'});
  await page.locator('#wire19Open').click();
  const read=()=>page.evaluate(()=>lab.graph());
  await page.evaluate(()=>lab.apply({version:2,nodes:[{id:'node-original',kind:'constant',value:.5}],links:[]}));
  const original=await read(),roll=page.locator('#wireTotalRandomize'),seed=page.locator('#wireRollSeed');
  await seed.fill('17');await roll.click();
  const first=await read();
  assert(first.links.length);
  assert(!first.nodes.some(n=>n.id==='node-original'));
  await page.keyboard.press('Control+z');
  assert.deepEqual(await read(),original);
  await roll.click();assert.deepEqual(await read(),first);
  const saved=await page.evaluate(()=>lab.save());
  await page.evaluate(p=>lab.load(p),saved);
  assert.deepEqual(await read(),first);

  const coverage=await page.evaluate(()=>lab.auditTotalRandomize());
  assert(coverage.sources.length>80);
  assert(coverage.targets.length>80);
  assert(coverage.counts.includes(1)&&coverage.counts.some(n=>n>=7));
  for(const kind of ['map','rate','smooth','shape','sum','subtract','multiply','multiplyAdd','divide'])
   assert(coverage.operators.includes(kind),kind);

  await seed.fill('');
  const signatures=new Set();
  for(let rollIndex=0;rollIndex<5;rollIndex++){
   await roll.click();
   const graph=await read();
   signatures.add(JSON.stringify(graph.links));
   assert.match(await page.locator('#wireRollLast').textContent(),/Total · Seed \d+/);
  }
  assert.equal(signatures.size,5);
  assert.deepEqual(errors,[]);
  console.log('Total Randomize browser and graph checks passed:',coverage.sources.length,'sources,',coverage.targets.length,'destinations');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
