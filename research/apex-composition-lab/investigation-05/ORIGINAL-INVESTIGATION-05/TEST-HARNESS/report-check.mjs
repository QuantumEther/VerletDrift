import {browser} from './common.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const p=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try {
 await p.route('http**',r=>r.abort());
 await p.setContent(readFileSync('INTERACTIVE-REPORT.html','utf8'));
 assert.equal(await p.title(),'APEX Investigation 05');
 assert.equal(await p.locator('#defects details').count(),6);
 assert.equal(await p.locator('#matrix tr').count(),1845);
 await p.locator('#severity').selectOption('S1');
 assert.equal(await p.locator('#defects details').count(),2);
 await p.locator('#confidence').selectOption('CONFIRMED');
 assert.equal(await p.locator('#defects details').count(),2);
 await p.locator('#INV05-002 summary').click();
 assert.equal(await p.locator('#INV05-002').evaluate(e=>e.open),true);
 await p.locator('#source').selectOption('rpm');
 await p.locator('#destination').selectOption('osc');
 await p.locator('#outcome').selectOption('Adapter');
 assert.equal(await p.locator('#matrix tr').count(),1);
 assert.match(await p.locator('#matrix tr').innerText(),/Adapter/);
 const broken=await p.locator('a[href^="#"]').evaluateAll(els=>els.filter(e=>!document.getElementById(e.hash.slice(1))).map(e=>e.hash));
 assert.deepEqual(broken,[]);
 for(const image of await p.locator('img').all()){
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(e=>e.decode());
 }
 assert.deepEqual(errors,[]);
 console.log('Offline HTML loaded. Verified filters, expandable finding, socket lookup, internal anchors and all six embedded images.');
}finally{await browser.close();}
