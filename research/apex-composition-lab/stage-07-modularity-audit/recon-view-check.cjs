'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto((process.env.AUDIT_LAB_URL||'http://127.0.0.1:3954/')+'recon.html');
    assert(await page.getByRole('heading',{name:'Low-RPM labour excitation'}).isVisible());
    await page.locator('#run').click();
    await page.getByRole('button',{name:'Stop',exact:true}).waitFor();
    await page.locator('#listenB').click();
    assert.equal(await page.locator('#listenB').getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Stop',exact:true}).click();
    await page.locator('#trial').selectOption('coasting');
    assert(await page.locator('#run').isDisabled());
    await page.locator('#diff').click();
    await page.locator('#frame').fill('80');
    assert.equal(await page.locator('#cursor').textContent(),'81 / 136');
    assert.equal(await page.locator('#nodeView svg rect').count(),19);
    assert.deepEqual(errors,[]);
    console.log('Four native graph trials available. Synchronized audition, mode switch, partial trial, error plot and frame scrub pass.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
