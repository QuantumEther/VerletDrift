// Run with Chromium and no editor focus injection.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1050}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await fixture(page,{version:'z1',initialize:false});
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
  assert.match(await page.title(),/ElectroBayan z1/);
  assert.match(await page.locator('#v12Header > div:first-child > strong').innerText(),/APEX DYNO \/ z1/);
  assert.equal(await page.locator('#wireRandomize,#wireTotalRandomize,#wireWildWiring,#characterPanel,#characterCockpit').count(),0);
  await click('exploreApex');await click('wire19Open');
  await key('Shift+a');assert.equal(await focus(),'wireQuickSearch');
  await key('Escape');await key('a');
  await add('constant');
  const node='node-constant-1';
  await title(node).click();await key('a');
  assert.equal(await card(node).getAttribute('data-selected'),'true');
  await key('m');assert((await graph()).nodes[0].muted);
  await key('x');assert.equal((await graph()).nodes.length,0);
  await key('Control+z');assert((await graph()).nodes[0].muted);
  await key('Meta+Shift+z');assert.equal((await graph()).nodes.length,0);
  await key('Meta+z');assert((await graph()).nodes[0].muted);
  // V24 left Add open after clicking a title and swallowed edit events even
  // though focus and the highlighted selection had returned to the canvas.
  await key('Shift+a');await page.keyboard.type('amx');
  assert.equal(await page.locator('#wireQuickSearch').inputValue(),'amx');
  await title(node).click();
  assert(!(await visible('wireQuickSearch')));
  assert.equal(await focus(),'wireCanvasBoard');
  await key('m');assert(!(await graph()).nodes[0].muted);
  await key('m');assert((await graph()).nodes[0].muted);
  await key('x');assert.equal((await graph()).nodes.length,0);
  await key('Control+z');assert((await graph()).nodes[0].muted);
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

  await add('road texture level');
  await key('Control+z');assert.equal(await card('coastLevel').count(),0);
  await key('Control+Shift+z');assert.equal(await card('coastLevel').count(),1);
  await title(node).click();await title('coastLevel').click({modifiers:['Shift']});
  assert.equal(await page.locator('.wire-canvas-card[data-selected=true]').count(),2);
  await title('coastLevel').click({modifiers:['Shift']});
  assert.equal(await card('coastLevel').getAttribute('data-selected'),'false');
  await jack(node,'out').click();await key('a');
  assert.equal(await page.locator('.wire-canvas-card[data-selected=true]').count(),2);
  assert.notEqual(await jack(node,'out').getAttribute('data-state'),'armed');
  await jack(node,'out').click();await jack('coastLevel','in').click();
  assert.match(await page.locator('#wire19List').innerText(),/Constant → Road texture level/);
  const cable=page.locator('.wire-canvas-hit').first();
  const center=await cable.evaluate(line=>{
   const at=line.getPointAtLength(line.getTotalLength()/2).matrixTransform(line.getScreenCTM());
   return {x:at.x,y:at.y};
  });
  await page.mouse.move(center.x,center.y);await page.mouse.down();await page.waitForTimeout(120);await page.mouse.up();
  await key('m');
  assert((await graph()).links[0].muted,'Cable remains clickable across animation frames');
  const mutedManual=await page.evaluate(()=>lab.read('coastLevel'));
  assert.equal(mutedManual,.65);
  await key('m');assert(Math.abs(await page.evaluate(()=>lab.read('coastLevel'))-.35)<1e-8);
  await key('m');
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
  await title('node-rate-1').click();
  const rateSlew=page.locator('#wire19List').getByRole('spinbutton',{name:'Smoothing (ms)'});
  await rateSlew.fill('137');await key('Enter');
  assert.equal(await focus(),'wireCanvasBoard');
  assert.equal((await graph()).nodes.find(n=>n.id==='node-rate-1').slew,137);
  await key('m');assert((await graph()).nodes.find(n=>n.id==='node-rate-1').muted);
  await key('m');
  await page.locator('#wire19List').getByLabel('Output mode').selectOption('magnitude');
  assert.equal((await graph()).nodes.find(n=>n.id==='node-rate-1').mode,'magnitude');

  const beforeDrop=await graph(),out=jack('speedPhysical','out'),occupied=jack('coastLevel','in');
  const point=async locator=>{
   const box=await locator.boundingBox();assert(box);
   return [box.x+box.width/2,box.y+box.height/2];
  };
  await out.scrollIntoViewIfNeeded();await page.mouse.move(...await point(out));await page.mouse.down();
  await occupied.scrollIntoViewIfNeeded();await page.mouse.move(...await point(occupied),{steps:8});await page.mouse.up();
  assert.match(await page.locator('#wireCanvasHelp').textContent(),/already has a cable/);
  assert.deepEqual(await graph(),beforeDrop);
  assert.notEqual(await out.getAttribute('data-state'),'armed');
  // Exercise all numpad merge bindings with ordered operands and undo each merge.
  for(const [operation,kind] of [
   ['Multiply','multiply'],['Add','sum'],['Subtract','subtract'],['Divide','divide']
  ]){
   const before=await graph();
   await title(node).click();await title('coastLevel').click({modifiers:['Shift']});
   await key('Control+Shift+Numpad'+operation);
   const merged=await graph(),added=merged.nodes.find(n=>!before.nodes.some(saved=>saved.id===n.id));
   assert.equal(added?.kind,kind);
   assert.equal(await card(added.id).getAttribute('data-selected'),'true');
   assert.deepEqual(merged.links.filter(l=>l.target===added.id).map(l=>[l.source,l.port]),
    kind==='sum'?[[node,'terms'],['coastLevel','terms']]:[[node,'a'],['coastLevel','b']]);
   await key('Control+z');assert.deepEqual(await graph(),before);
  }

  await add('smooth');await jack(node,'out').click();await jack('node-smooth-1','in').click();
  await title(node).click();await title('node-smooth-1').click({modifiers:['Shift']});
  const wired=await graph();
  await key('Shift+d');
  const duplicated=await graph();
  assert(duplicated.links.some(l=>l.source==='node-constant-2'&&l.target==='node-smooth-2'));
  assert.equal(await card('node-constant-2').getAttribute('data-selected'),'true');
  assert.equal(await card('node-smooth-2').getAttribute('data-selected'),'true');
  await key('Control+z');assert.deepEqual(await graph(),wired);
  await title('node-smooth-1').click();
  await click('wireZoomOut');await key('NumpadDecimal');
  assert.equal(await page.locator('#wireZoomRead').textContent(),'100%');
  await click('wireZoomIn');await key('Home');
  assert(parseFloat(await page.locator('#wireZoomRead').textContent())<=100);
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
  await page.keyboard.down('a');
  assert(await page.evaluate(()=>lab.clutchKey()));
  await page.keyboard.up('a');

  // Import a kept generated V24 graph through the real global preset file entry point.
  const old=await browser.newPage();
  let preset;
  try{
   await fixture(old,{version:'24',initialize:false});
   await old.locator('#exploreApex').click();await old.locator('#wire19Open').click();
   await old.locator('#behaviorFamily').selectOption('strain');
   await old.locator('#characterAnchor').selectOption('Rusted barge');
   await old.locator('#wireRollSeed').fill('47');await old.locator('#wireTotalRandomize').click();
   await old.locator('#characterKeep').click();
   preset=await old.evaluate(()=>lab.save());
   assert.equal(preset.app_version,24);
   assert(preset.wireGraph.links.some(link=>link.target==='labourDrive'));
  }finally{await old.close()}
  await page.locator('#presetFile').setInputFiles({name:'saved-v24.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await page.waitForFunction(()=>document.querySelector('#historyStatus').textContent.startsWith('Loaded saved-v24.json'));
  const restored=await page.evaluate(()=>lab.save());
  assert.equal(restored.app_version,'z1');
  assert.deepEqual(restored.wireGraph,preset.wireGraph);
  assert.deepEqual(Object.fromEntries(Object.keys(preset.settings).map(id=>[id,restored.settings[id]])),preset.settings);
  assert.equal(restored.settings.afMode,'hybrid');
  assert.deepEqual(restored.vehicle,preset.vehicle);
  assert.deepEqual(errors,[]);
  console.log('z1 cockpit entry, Add dismissal, field commit, field typing, zoom/scroll, cable edits, pins, unit mapping, Ctrl/Meta history, cockpit keys, and V24 generated preset import passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
