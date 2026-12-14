'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost:4515/**',route=>{
      const name=path.basename(route.request().url());
      return route.fulfill({path:path.join(__dirname,name)});
    });
    await page.goto('http://localhost:4515/index.html');
    await page.waitForSelector('summary');
    for(const [kind,n] of [['adjustment',459],['prior',59],['new',102],['remaining',298],['Behaviour',64]]) {
      await page.locator('select').first().selectOption(kind);
      assert.match(await page.locator('output').textContent(),new RegExp('· '+n+' matches'));
    }
    await page.locator('select').first().selectOption('new');
    await page.locator('input').fill('acousticCoord_engineX');
    await page.locator('summary').click();
    await page.waitForSelector('pre');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    assert.deepEqual(errors,[]);
    console.log('Ledger filters, evidence and mobile width passed');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
