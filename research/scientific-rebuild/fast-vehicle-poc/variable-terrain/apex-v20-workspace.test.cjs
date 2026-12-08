const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {fixture}=require('./apex-patch-audit.cjs');
const sample=id=>'#wireCanvasBoard article[data-endpoint="'+id+'"]';
const cockpit='#envDistance + .wire-regular';
async function sockets(page,selector){
 return page.locator(selector).evaluateAll(buttons=>buttons.map(button=>{
  const fields=['color','backgroundColor','borderColor','borderRadius','fontFamily','fontSize',
    'fontWeight','lineHeight','padding','outlineStyle','boxShadow'];
  const appearance=node=>fields.map(field=>getComputedStyle(node)[field]);
  return {
   text:button.textContent,badge:button.dataset.badge,
   button:appearance(button),symbol:appearance(button.querySelector('.wire-direction')??button),
   unit:appearance(button.querySelector('.wire-unit'))
  };
 }));
}
async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const v19=await browser.newPage({viewport:{width:1440,height:900}});
  await fixture(v19,{version:'19'});
  await v19.locator('#wire19Open').click();await v19.evaluate(()=>lab.show('envDistance'));
  const socketSelector=sample('envDistance')+' .wire-socket';
  const reference=await sockets(v19,socketSelector);
  const referenceInline=await sockets(v19,cockpit+' button.wire-direction');
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await fixture(page,{version:process.env.APEX_VERSION||'20',initialize:false});
  assert(await page.getByRole('dialog',{name:'Prepare your cockpit.'}).isVisible());
  assert.equal(await page.locator('#libraryOverlay').evaluate(e=>e===document.activeElement),true);
  await page.getByRole('button',{name:'Explore without samples'}).click();
  const launch=page.getByRole('button',{name:'Patch',exact:true});
  assert.equal(await launch.evaluate(e=>e===document.activeElement),true);
  await launch.click();
  await page.evaluate(()=>lab.show('speedPhysical'));
  await page.locator('#wire19Kind').selectOption('rate');
  await page.locator('#wire19AddNode').click();
  const rate=page.locator(sample('node-rate-1'));
  await page.locator(sample('speedPhysical')+' [data-jack=out]').click();
  await rate.locator('[data-jack=in]').click();
  assert.equal(await page.evaluate(()=>lab.graph().nodes.length),1);
  assert.match(await rate.locator('[data-jack=out]').textContent(),/m\/s²/);
  await page.evaluate(()=>lab.speed(1.8,.1));
  assert.match(await rate.locator('.wire-card-value').textContent(),/m\/s²/);
  await page.evaluate(()=>lab.apply({version:2,nodes:[],links:[]}));
  const canvasTop=()=>page.locator('.wire-canvas-scroll').evaluate(e=>e.getBoundingClientRect().top);
  const beforeHelp=await canvasTop();
  await page.getByText('Patch shortcuts',{exact:true}).click();
  assert.equal(await canvasTop(),beforeHelp);
  await page.getByText('Patch shortcuts',{exact:true}).click();
  await page.evaluate(()=>lab.show('envDistance'));
  assert.deepEqual(await sockets(page,socketSelector),reference);
  assert.deepEqual(await sockets(page,cockpit+' button.wire-direction'),referenceInline);
  await page.getByRole('button',{name:'Try RPM → Distance'}).click();
  await page.waitForFunction(()=>Math.abs(lab.read('envDistance')-7.85)<1e-8);
  assert.match(await page.locator(cockpit+' .wire-drive-detail').textContent(),/Driven by Constant via Map Range.*Manual fallback 1 m/);
  const panel=page.locator('#wire19Panel'),inspector=page.locator('#wireInspector');
  const canvas=page.locator('.wire-canvas-scroll');
  assert((await inspector.boundingBox()).x>(await canvas.boundingBox()).x);
  await page.getByRole('button',{name:'Zoom out'}).click();
  await page.waitForFunction(()=>document.getElementById('wireZoomRead').textContent==='85%');
  const offset=await page.locator('.wire-canvas-hit').last().evaluate(async edge=>{
   await new Promise(requestAnimationFrame);
   const visible=document.querySelectorAll('.wire-canvas-hit');
   edge=visible[visible.length-1];
   const end=edge.getPointAtLength(edge.getTotalLength()).matrixTransform(edge.getScreenCTM());
   const port=document.querySelector('#wireCanvasBoard article[data-endpoint=envDistance] [data-jack=in]').getBoundingClientRect();
   return Math.hypot(end.x-(port.left-3*.85),end.y-(port.top+port.height/2));
  });
  assert(offset<2,'Zoomed cable endpoint follows its socket');
  await page.getByRole('button',{name:'Fit graph'}).click();
  await page.reload({waitUntil:'domcontentloaded',timeout:20000});
  await page.getByRole('button',{name:'Explore without samples'}).click();
  await page.getByRole('button',{name:'Restore session'}).click();
  assert(Math.abs(await page.evaluate(()=>lab.read('envDistance'))-7.85)<1e-8);
  await launch.click();
  assert.equal(await page.locator(sample('node-map-1')).count(),1);
  await page.setViewportSize({width:440,height:740});
  assert((await inspector.boundingBox()).y>(await canvas.boundingBox()).y);
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  assert.equal(await launch.evaluate(e=>e===document.activeElement),true);
  const preset=await v19.evaluate(()=>{
   lab.apply({version:2,nodes:[
    {id:'node-rpm',kind:'constant',unit:'rpm',value:3950},
    {id:'node-map',kind:'map',inputUnit:'rpm',unit:'m',fromLow:900,fromHigh:7000,toLow:2,toHigh:14}
   ],links:[{source:'node-rpm',target:'node-map',port:'in'},{source:'node-map',target:'envDistance',port:'in'}]});
   return lab.save();
  });
  assert.equal(preset.app_version,19);
  await page.evaluate(p=>lab.load(p),preset);
  assert.deepEqual(await page.evaluate(()=>lab.graph()),preset.wireGraph);
  assert.equal(await page.evaluate(()=>lab.read('envDistance')),8);
  assert.deepEqual(errors,[]);
  console.log('V20 welcome, sample-free patch, theme socket parity, fit/zoom, session restore and V19 preset passed.');
 }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1});
