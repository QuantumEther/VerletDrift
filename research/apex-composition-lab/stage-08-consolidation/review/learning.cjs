'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = process.env.APEX_ROOT || 'http://127.0.0.1:4516/research/apex-composition-lab/';

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    const review = root+'stage-08-consolidation/review/';
    await page.goto(review+'practice.html');
    await page.locator('#question-6').waitFor();
    const answers = [
      ['Selected degree (zero-based)','Sample transposition (semitones)'],['Hz','semitones'],
      [300,30],[1,2],['No recording','Different quantities'],['absolute','centsToRatio'],[0,1901.95]
    ];
    for(const [i,values] of answers.entries()){
      const entry = page.locator('#question-'+i);
      for(const [index,value] of values.entries()){
        if(typeof value==='number') await entry.fill(String(value));
        else await entry.selectOption({label:value});
        await page.locator('form').nth(i).getByRole('button').click();
        assert.equal(await page.locator('output').nth(i).getAttribute('data-correct'), String(index===1));
      }
    }
    await page.goto(review+'trial.html');
    const opening = page.waitForEvent('popup');
    await page.locator('#start').click();
    await (await opening).close();
    await page.locator('#milestones button').first().click();
    await page.locator('#stop').click();
    const downloading = page.waitForEvent('download');
    await page.locator('#save').click();
    const result = JSON.parse(fs.readFileSync(await (await downloading).path(),'utf8'));
    assert.equal(result.stage,'07');
    assert.equal(Object.keys(result.milestonesSeconds).length,1);
    assert.deepEqual(errors,[]);
    console.log('Seven positive and negative practice cases and one test-only observer download passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
