const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium', args:['--no-sandbox']});
 try{
   const page=await b.newPage({viewport:{width:1280,height:800}});
   page.setDefaultTimeout(4000);
   const failures=[];
   page.on('pageerror',e=>failures.push(e.message));
   await page.goto((process.env.D_URL||'http://127.0.0.1:5877/research/apex-composition-lab/stage-07-proposal-d/')+'app.html?view=studio&session=C');
   const sizes=[];
   for(const name of await page.locator('#gPatch option').allTextContents()){
     await page.selectOption('#gPatch',name);
     await page.click('#gFit');
     const result=await page.evaluate(()=>{
       const nodes=[...document.querySelectorAll('.gn')];
       const cables=[...document.querySelectorAll('.gc')];
       const card=document.querySelector('#gCanvas').getBoundingClientRect();
       return {nodes:nodes.length,links:cables.length,fit:document.querySelector('.gInfo').textContent.split('/')[2].trim(),
        contained:nodes.every(n=>{const r=n.getBoundingClientRect();return r.left>=card.left&&r.right<=card.right&&r.top>=card.top&&r.bottom<=card.bottom}),
        finite:cables.every(c=>c.querySelector('path').getTotalLength()>0)};
     });
     assert.ok(result.contained&&result.finite,name);
     sizes.push({name,...result});
   }
   assert.equal(sizes.length,29);
   const select=async id=>page.selectOption('#gPatch',sizes[id].name);
   await select(27);
   assert.equal(await page.locator('.gc').count(),120);
   await page.click('#gCenter');
   const center=await page.locator('#gCanvas svg g').first().getAttribute('transform');
   await page.mouse.move(350,310);await page.mouse.down();await page.mouse.move(410,340);await page.mouse.up();
   assert.notEqual(await page.locator('#gCanvas svg g').first().getAttribute('transform'),center);
   await select(4);
   await page.selectOption('#gGroup','grp-bayan1');
   assert.equal(await page.locator('.gn').count(),7);
   await page.fill('#gFind','Right-hand');await page.locator('#gHits button').first().click();
   await page.click('#gPin');
   const edit=page.locator('.gSide [data-field="amplitude"]');
   await edit.fill('0.27');await edit.press('Tab');
   await page.click('#gMute');
   await page.click('#gSolo');
   const remembered=await page.locator('#gCanvas svg g').first().getAttribute('transform');
   await page.evaluate(()=>go('cockpit'));
   assert.equal(await page.locator('#dock [data-field="amplitude"]').inputValue(),'0.27');
   await page.evaluate(()=>go('studio'));
   assert.equal(await page.locator('#gCanvas svg g').first().getAttribute('transform'),remembered);
   assert.equal(await page.locator('#gGroup').inputValue(),'grp-bayan1');
   assert.equal(await page.locator('#gSolo.on,#gMute.on').count(),2);
   await page.click('#undoD');assert.equal(await page.locator('#gSolo.on').count(),0);
   await page.evaluate(()=>go('cockpit'));await page.getByText('Trace throttle ↗').click();
   assert.match(await page.locator('.gSide').innerText(),/42 percent/);
   await page.click('.gc[data-i="5"] path:last-child');
   assert.match(await page.locator('.gSide').innerText(),/-250 pp\/s/);
   assert.equal(await page.evaluate(()=>S.active),sizes[4].name);
   assert.deepEqual(failures,[]);
   fs.writeFileSync('studio-results.json',JSON.stringify({chromium:b.version(),viewport:'1280x800',checks:'Fit bounds and non-zero cable lengths, stress pan, group, search, pin, parameter, mute and solo, navigation, undo, bridge conversion, active identity',sizes,failures},null,2));
 }finally{await b.close()}
})();
