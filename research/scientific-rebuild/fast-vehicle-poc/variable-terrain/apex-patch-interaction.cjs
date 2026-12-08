// Node + Playwright. Real browser pointer and keyboard events for all gestures.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture,uploads}=require('./apex-patch-audit.cjs');
const empty=()=>({version:2,nodes:[],links:[]});
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const p=await browser.newPage({viewport:{width:1460,height:1050}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
  await fixture(p,{initialize:false});
  await p.evaluate(()=>lab.apply({version:2,nodes:[{id:'node-master',kind:'constant',value:.4}],links:[{source:'node-master',target:'vol',port:'in'}]}));
  await p.evaluate(()=>lab.initialize());assert(Math.abs(await p.evaluate(()=>lab.masterGain())-.26)<.00001);
  await p.evaluate(()=>lab.apply({version:2,nodes:[],links:[]}));await uploads(p);await p.locator('#wire19Open').click();
  const board=p.locator('#wireCanvasBoard'),graph=()=>p.evaluate(()=>lab.graph());
  const card=id=>board.locator('article[data-endpoint="'+id+'"]');
  const socket=(id,direction,key='in')=>card(id).locator(direction==='out'?'[data-jack=out]':'[data-port="'+key+'"]');
  const source=socket('v12Coupling','out'),target=socket('rbBright','in');
  const point=async el=>{const b=await el.boundingBox();assert(b);return {x:b.x+b.width/2,y:b.y+b.height/2}};
  const move=pos=>p.mouse.move(pos.x,pos.y,{steps:8});
  async function drag(src,dst,{button='left',mods=[],cancel=false}={}){
   await src.scrollIntoViewIfNeeded();await move(await point(src));
   for(const key of mods)await p.keyboard.down(key);
   await p.mouse.down({button});
   await dst.scrollIntoViewIfNeeded();await move(await point(dst));
   if(cancel)await p.keyboard.press('Escape');
   await p.mouse.up({button});for(const key of mods.reverse())await p.keyboard.up(key);
  }
  const count=async n=>assert.equal((await graph()).links.length,n);
  const clear=()=>p.evaluate(()=>lab.apply({version:2,nodes:[],links:[]}));
  const state=(el,v)=>el.getAttribute('data-state').then(s=>assert.equal(s,v));
  const guide=()=>p.locator('#wireCanvasHelp').textContent();
  assert.equal(await board.locator('article').count(),0);
  await p.getByText('Control library',{exact:true}).click();
  const search=p.locator('#wireMixerSearch');
  await search.fill('Engine RPM');await p.locator('#wireMixerAdd').click();
  assert.equal(await board.locator('article').count(),1);
  assert.equal(await socket('rpmRaw','out').getAttribute('data-family'),'rate');
  assert((await card('rpmRaw').boundingBox()).height<=64);
  await socket('rpmRaw','out').press('Enter');
  await search.fill('Distance');await p.locator('#wireMixerChoice').selectOption('envDistance');
  assert.match(await p.locator('#wireMixerChoice option:checked').textContent(),/↔/);
  await p.locator('#wireMixerConnect').click();
  const mapper=p.getByRole('dialog',{name:'Map Range'});
  await mapper.waitFor();
  await mapper.getByRole('spinbutton',{name:'Output at input low (m)',exact:true}).fill('3.7');
  await mapper.getByRole('spinbutton',{name:'Output at input high (m)',exact:true}).fill('12');
  await p.evaluate(()=>lab.rpm(3950));
  await p.waitForFunction(()=>document.querySelector('.wire-map-dialog output').textContent.includes('7.85 m'));
  await mapper.getByRole('button',{name:'Connect mapped cable'}).click();
  await count(2);
  assert(Math.abs(await p.evaluate(()=>lab.read('envDistance'))-7.85)<1e-8);
  await p.waitForFunction(()=>Math.abs(lab.distanceGain()-7.85**(-.85))<.001);
  assert.equal(await socket('envDistance','in').getAttribute('data-family'),'distance');
  assert.match(await card('node-map-1').locator('.wire-card-baseline').textContent(),/900 RPM → 3.7 m/);
  const mappedPreset=await p.evaluate(()=>lab.save());
  await board.focus();await p.keyboard.press('Control+z');await count(0);
  await board.focus();await p.keyboard.press('Control+Shift+z');await count(2);
  await clear();await p.evaluate(s=>lab.load(s),mappedPreset);await count(2);
  await p.evaluate(()=>lab.rpm(8000));assert.equal(await p.evaluate(()=>lab.read('envDistance')),12);
  await clear();assert.equal(await p.evaluate(()=>lab.read('envDistance')),1);
  await p.evaluate(()=>lab.show('v12Coupling'));
  await source.press('Enter');await search.fill('shadows');
  await p.locator('#wireMixerChoice').selectOption('specShadow');
  await p.locator('#wireMixerConnect').click();
  assert.match(await mapper.locator('.wire-map-note').textContent(),/Exact unit conversion/);
  await mapper.getByRole('button',{name:'Connect mapped cable'}).click();
  assert.equal(await p.evaluate(()=>lab.read('specShadow')),65);
  await clear();
  await p.getByText('Control library',{exact:true}).click();
  await p.evaluate(()=>['v12Coupling','rbBright','rbLevel','coastLevel','speed'].forEach(id=>lab.show(id)));
  await p.locator('#wireMapNext').check();
  await drag(source,target);
  await mapper.waitFor();
  await mapper.getByRole('button',{name:'Cancel',exact:true}).click();await count(0);
  await p.locator('#wireMapNext').uncheck();
  await state(source,'unconnected');
  await move(await point(source));await p.mouse.down();
  await state(source,'armed');await state(target,'compatible');
  await state(p.locator('#rbBright + .wire-regular .target'),'compatible');
  const b=await point(target);await move({x:b.x+11,y:b.y+7});
  await p.waitForFunction(()=>document.querySelector('#wireCanvasStrokes [stroke-dasharray="5 4"]'));
  await p.keyboard.press('Escape');await p.mouse.up();await count(0);await state(source,'unconnected');
  await drag(source,target);await count(1);
  await state(target,'connected');await state(source,'connected');assert.match(await target.getAttribute('title'),/Coupling intensity/);
  await socket('v12Coupling','out').click();await socket('rbLevel','in').click();await count(2);
  assert.equal(await source.getAttribute('data-badge'),'2');assert.equal(await p.locator('#v12Coupling + .wire-regular .source').getAttribute('data-badge'),'2');
  assert.match(await source.getAttribute('title'),/Right-hand bayan level/);
  // Occupied socket and duplicate remain intact; choose a different available target after cancellation.
  await socket('coastLevel','out').click();await state(target,'incompatible');
  await target.click();await count(2);assert.match(await guide(),/already has a cable/);
  await p.keyboard.press('Escape');await drag(source,socket('rpmRaw','out'));await count(2);await state(source,'connected');
  await clear();
  await source.press('Enter');await target.press('Space');await count(1);
  await board.focus();await p.keyboard.press('Control+z');await count(0);await p.keyboard.press('Control+Shift+z');await count(1);
  // Inserting a loose node must preserve the original destination and select the first available operand.
  await p.locator('#wire19Kind').selectOption('multiply');await p.locator('#wire19AddNode').click();
  async function cablePoint(f=.5){
   const hit=board.locator('.wire-canvas-hit').first();
   await hit.waitFor({state:'attached'});
   return hit.evaluate((line,f)=>{
    const p=line.getPointAtLength(line.getTotalLength()*f).matrixTransform(line.getScreenCTM());return {x:p.x,y:p.y}
   },f);
  }
  const math=card('node-multiply-1').locator('.wire-canvas-name');
  await math.scrollIntoViewIfNeeded();await move(await point(math));await p.mouse.down();
  await target.scrollIntoViewIfNeeded();await move(await cablePoint());await p.mouse.up();await count(2);
  assert((await graph()).links.some(l=>l.target==='node-multiply-1'&&l.port==='a'));
  assert.match(await socket('node-multiply-1','in','a').textContent(),/A · Factor/);
  await socket('node-multiply-1','in','a').scrollIntoViewIfNeeded();
  const mid=await cablePoint();
  await move({x:mid.x,y:mid.y-17});await p.keyboard.down('Control');await p.mouse.down({button:'right'});
  await move({x:mid.x,y:mid.y+17});await p.mouse.up({button:'right'});await p.keyboard.up('Control');await count(1);
  await board.focus();await p.keyboard.press('Control+z');await count(2);
  await clear();
  await drag(card('v12Coupling').locator('.wire-canvas-name'),card('rbBright').locator('.wire-canvas-name'),{button:'right',mods:['Alt']});await count(1);
  await p.locator('#wire19AddNode').click();
  await drag(card('v12Coupling').locator('.wire-canvas-name'),card('node-multiply-1').locator('.wire-canvas-name'),{button:'right',mods:['Alt','Shift']});
  await state(socket('node-multiply-1','in','b'),'compatible');
  await socket('node-multiply-1','in','b').press('Enter');await count(2);
  // Check text, number, cockpit and editor key scopes.
  await p.getByText('Control library',{exact:true}).click();await p.locator('#wireMixerSearch').fill('drive');
  await p.locator('#wireMixerSearch').press('Control+z');await count(2);
  await card('rbBright').locator('.wire-card-value-button').click();await p.locator('#wire19List input[type=number]').focus();await p.keyboard.press('Control+z');await count(2);
  await board.focus();
  for(const code of ['KeyL','KeyR','KeyW','KeyT']){
   const untouched=await board.evaluate((b,code)=>b.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,code,ctrlKey:true})),code);
   assert(untouched,'browser default cancelled for '+code);
  }
  await p.keyboard.down('w');assert.equal(await p.evaluate(()=>lab.throttleKey()),false);await p.keyboard.up('w');
  await p.locator('#wire19Panel header button').click();await p.locator('#wire19Open').focus();await p.keyboard.down('w');
  assert.equal(await p.evaluate(()=>lab.throttleKey()),true);await p.keyboard.up('w');
  await p.setViewportSize({width:440,height:740});await p.locator('#wire19Open').click();await clear();
  // Drag from the first column to the last across a long, horizontally scrolled graph.
  const chain=empty();let previous='v12Coupling';
  for(let i=1;i<=5;i++){
   const id='node-multiply-'+i;chain.nodes.push({id,kind:'multiply',b:1});
   chain.links.push({source:previous,target:id,port:'a'});previous=id;
  }
  await p.evaluate(g=>lab.apply(g),chain);await source.scrollIntoViewIfNeeded();await move(await point(source));await p.mouse.down();
  const scroll=board.locator('..');const bounds=await scroll.boundingBox();await move({x:bounds.x+bounds.width-6,y:bounds.y+bounds.height/2});
  await p.waitForFunction(()=>document.querySelector('.wire-canvas-scroll').scrollLeft>35);
  const far=socket(previous,'in','b');await far.scrollIntoViewIfNeeded();await move(await point(far));await p.mouse.up();await count(6);
  // Follow both ends of the long overpass. Confirm the SVG endpoint stays attached after scrolling.
  const long=board.locator('.wire-canvas-hit[data-route="v12Coupling>node-multiply-5:b"]');
  for(const [el,atEnd] of [[source,false],[far,true]]){
   await el.scrollIntoViewIfNeeded();
   const delta=await long.evaluate(async(line,end)=>{
    await new Promise(requestAnimationFrame);
    line=document.querySelector('.wire-canvas-hit[data-route="v12Coupling>node-multiply-5:b"]');
    const pos=line.getPointAtLength(end?line.getTotalLength():0).matrixTransform(line.getScreenCTM());
    const sel=end?'[data-endpoint="node-multiply-5"][data-port="b"]':'[data-endpoint="v12Coupling"][data-jack="out"]';
    const rect=document.querySelector(sel).getBoundingClientRect();
    return Math.hypot(pos.x-(end?rect.left-3:rect.right),pos.y-(rect.top+rect.height/2))
   },atEnd);
   assert(delta<3,'cable endpoint offset '+delta);
  }
  await clear();
  // Arm the source first, then search for an initially hidden destination.
  await socket('speed','out').press('Enter');const group=p.locator('#wireControlGroup');
  if(!await group.isVisible())await p.getByText('Control library',{exact:true}).click();
  await group.selectOption('all');await p.locator('#wireMixerSearch').fill('dispatcher playback');
  await p.locator('#wireMixerAdd').click();await state(socket('radSpeed','in'),'compatible');await p.keyboard.press('Escape');

  await p.evaluate(()=>{lab.show('radSpeed');lab.speed(50)});
  await drag(socket('speed','out'),socket('radSpeed','in'));await count(2);
  const saved=await p.evaluate(()=>lab.save());assert.equal(saved.wireGraph.nodes[0].kind,'units');
  assert.equal(await p.evaluate(()=>lab.read('radSpeed')),.875);
  await p.locator('#wire19Panel header button').click();
  await p.getByRole('button',{name:'Radiophonic alerts',exact:true}).click();
  await p.evaluate(()=>lab.trackRates());await p.locator('#radStart').click();
  await p.waitForFunction(()=>lab.clipRates.includes(.875));
  await p.evaluate(()=>{lab.speed(150)});assert.equal(await p.evaluate(()=>lab.read('radSpeed')),1.125);
  await p.locator('#radStart').click();await p.waitForFunction(()=>lab.clipRates.includes(1.125));
  await p.locator('#radStop').click();
  await p.locator('#radSpeed + .wire-regular .target').click();await p.getByRole('button',{name:'Remove cable',exact:true}).click();
  assert.equal(await p.evaluate(()=>lab.read('radSpeed')),.96);
  await p.locator('#wire19Panel header button').click();
  const radioOut=p.locator('#radVol + .wire-regular .source'),radioIn=p.locator('#radRoom + .wire-regular .target');
  await drag(radioOut,radioIn,{cancel:true});
  assert.equal(await p.locator('svg.wire-cockpit-preview').count(),0);await state(radioOut,'unconnected');
  await drag(radioOut,radioIn);assert.equal(await p.locator('#wire19Panel').isVisible(),false);
  await state(radioIn,'connected');assert.match(await radioIn.getAttribute('title'),/voice level/i);
  assert.equal(await p.evaluate(()=>lab.read('radRoom')),.7);
  await p.reload({waitUntil:'domcontentloaded',timeout:20000});await p.evaluate(()=>lab.initialize());await p.evaluate(s=>{lab.load(s);lab.speed(150)},saved);
  assert.equal(await p.evaluate(()=>lab.read('radSpeed')),1.125);assert.deepEqual(await graph(),saved.wireGraph);
  // The graph validator must reject each invalid edit atomically.
  const link=(source,target,port='in')=>({source,target,port});
  for(const [links,pattern] of [
    [[link('rbBright','rbBright')],/loop/],
    [[link('rbBright','rbLevel'),link('rbLevel','rbInertia'),link('rbInertia','rbBright')],/loop/],
    [[link('rpmRaw','rbBright')],/percentage/],
    [[link('throttle','rbBright'),link('rpm','rbBright')],/already has/],
    [[link('throttle','rbBright'),link('throttle','rbBright')],/already connected/],
    [[link('throttle','rpmRaw')],/valid input/]
  ]){
    await assert.rejects(p.evaluate(g=>lab.apply(g),{...empty(),links}),pattern);assert.deepEqual(await graph(),saved.wireGraph);
  }
  const old=structuredClone(saved);delete old.wireGraph;
  old.wires=[{source:'v12Coupling',target:'rbBright',depth:.35}];old.wireInputs={rbBright:{rule:'sum'}};
  await p.evaluate(s=>lab.load(s),old);assert((await graph()).nodes.some(n=>n.kind==='legacy'));
  assert.equal(await p.evaluate(()=>lab.read('rbBright')),.5+.65*.35);
  await p.evaluate(()=>lab.apply({version:1,nodes:[{id:'node-db',kind:'constant',unit:'scalar',value:12}],links:[{source:'node-db',target:'radDrive',port:'in'}]}));
  const migrated=await graph();assert(migrated.links[0].legacyUnit);await p.evaluate(g=>lab.apply(g),migrated);assert.equal(await p.evaluate(()=>lab.read('radDrive')),12);
  assert.deepEqual(errors,[]);console.log('Pointer, shortcuts, audio rates, reload, history, invalid graphs and preset migrations passed.');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
