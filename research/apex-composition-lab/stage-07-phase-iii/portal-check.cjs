'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:3976/research/apex-composition-lab/stage-07-phase-iii/';
(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--disable-gpu','--disable-webgl'] });
  const checks=[];
  try {
    for (const width of [1100,1440]) {
      const page=await browser.newPage({viewport:{width,height:850}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',res=>{
        if (res.status()>=400&&!res.url().endsWith('/favicon.ico'))errors.push(res.status()+' '+res.url());
      });
      for(const path of ['index.html','report.html','diagnostics.html','examples/index.html','gesture.html','benchmark.html','iteration.html','coverage.html']){
        const response=await page.goto(base+path);
        assert(response.ok(),path);
        assert(await page.locator('h1').first().isVisible());
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');
        if(path==='coverage.html') await page.waitForFunction(()=>document.querySelector('#result')?.textContent.includes('15'));
        if(path==='iteration.html') {
          await page.click('#compare');
          await page.waitForFunction(()=>/5|match/i.test(document.querySelector('#tuningStatus')?.textContent));
        }
        checks.push({width,path});
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    fs.writeFileSync('portal-results.json',JSON.stringify({browser:browser.version(),checks,localAssets:true},null,2)+'\n');
    console.log(checks.length+' portal route checks passed');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
