// Run with Chromium and no editor focus injection.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1050}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await fixture(page,{version:'24',initialize:false});
  const click=id=>page.locator('#'+id).click(),key=k=>page.keyboard.press(k);
  const visible=id=>page.locator('#'+id).isVisible();
  const focus=()=>page.evaluate(()=>document.activeElement.id);
  const card=id=>page.locator('.wire-canvas-card[data-endpoint="'+id+'"]');
  const title=id=>card(id).locator('.wire-canvas-name');
  const jack=(id,side)=>card(id).locator('[data-jack="'+side+'"]');
  const graph=()=>page.evaluate(()=>lab.graph());
  async function add(search){
   await key('Shift+a');assert.equal(await focus(),'wireQuickSearch');
   await page.keyboard.type(search);
   await click('wireQuickInsert');
  }
  await click('exploreApex');await click('wire19Open');
  await key('Shift+a');assert.equal(await focus(),'wireQuickSearch');
  await key('Escape');await key('a');
  await add('constant');
  const node='node-constant-1';
  await title(node).click();await key('m');
  assert((await graph()).nodes[0].muted);
  await key('x');assert.equal((await graph()).nodes.length,0);
  await key('Control+z');assert((await graph()).nodes[0].muted);
  await key('Meta+Shift+z');assert.equal((await graph()).nodes.length,0);
  await key('Meta+z');assert((await graph()).nodes[0].muted);
  await title(node).click();
  const knob=page.locator('#wire19List input[type=number]').first();
  await knob.fill('35');await key('Enter');
  assert.equal(await focus(),'wireCanvasBoard');
  await key('m');assert(!(await graph()).nodes[0].muted);
  await key('x');assert.equal((await graph()).nodes.length,0);
  await key('Control+z');assert(Math.abs((await graph()).nodes[0].value-.35)<1e-8);

  await click('wireZoomIn');await page.locator('.wire-canvas-scroll').hover();
  await page.mouse.wheel(0,100);await key('a');
  assert.equal(await card(node).getAttribute('data-selected'),'true');
  await key('Alt+a');assert.equal(await card(node).getAttribute('data-selected'),'false');
  await click('wireZoomReset');
  await page.locator('#wireCanvasBoard').click({position:{x:8,y:8}});
  await key('Shift+a');await page.keyboard.type('amx');
  assert.equal(await page.locator('#wireQuickSearch').inputValue(),'amx');
  await key('Escape');

  await add('road texture level');await jack(node,'out').click();await jack('coastLevel','in').click();
  const cable=page.locator('.wire-canvas-hit').first();
  const center=await cable.evaluate(line=>{
   const at=line.getPointAtLength(line.getTotalLength()/2).matrixTransform(line.getScreenCTM());
   return {x:at.x,y:at.y};
  });
  await page.mouse.move(center.x,center.y);await page.mouse.down();await page.waitForTimeout(120);await page.mouse.up();
  await key('m');
  assert((await graph()).links[0].muted,'Cable remains clickable across animation frames');
  await key('x');assert.equal((await graph()).links.length,0);
  await key('Control+z');assert((await graph()).links[0].muted);
  await jack(node,'out').click();await key('m');
  assert((await graph()).nodes[0].muted);
  assert.notEqual(await jack(node,'out').getAttribute('data-state'),'armed');
  await jack(node,'out').hover();await page.mouse.down();await page.mouse.move(center.x,center.y,{steps:4});
  await key('Escape');await page.mouse.up();assert(await visible('wire19Panel'));
  await key('Shift+a');assert(await visible('wireQuickSearch'));await key('Escape');

  await add('vehicle speed (m/s)');await add('dispatcher playback');
  await jack('speedPhysical','out').click();await jack('radSpeed','in').click();
  const mapper=page.getByRole('dialog',{name:'Map Range'});
  assert.match(await mapper.locator('.wire-map-note').innerText(),/m\/s → ×/);
  await mapper.getByRole('button',{name:'Connect mapped cable'}).click();
  const mapped=(await graph()).nodes.find(n=>n.kind==='map');
  assert.equal(mapped.inputUnit,'m/s');assert.equal(mapped.unit,'factor');
  await add('rate of change');
  await jack('speedPhysical','out').click();await jack('node-rate-1','in').click();
  const rate=(await graph()).nodes.find(n=>n.kind==='rate');
  assert.equal(rate.inputUnit,'m/s');assert.equal(rate.unit,'rate:m/s');
  await page.locator('#wireEditorActions summary').click();
  await click('wireFrameSelection');await key('Shift+w');
  assert(await page.locator('#wireWrangler').evaluate(el=>el.open));
  await key('Escape');
  assert(!(await page.locator('#wireWrangler').evaluate(el=>el.open)));
  assert(await visible('wire19Panel'));
  await key('Escape');
  await page.keyboard.down('w');
  assert(await page.evaluate(()=>lab.throttleKey()));
  await page.keyboard.up('w');
  assert.deepEqual(errors,[]);
  console.log('V24 real cockpit entry, field commit, toolbar and scroll, cable pointer timing, armed edits, drag cancel, Ctrl/Meta history, and cockpit focus passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
