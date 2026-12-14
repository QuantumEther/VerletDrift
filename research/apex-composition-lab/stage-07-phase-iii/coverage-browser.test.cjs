'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server = http.createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  const file=path.resolve(__dirname,'.'+url.pathname);
  if(!file.startsWith(__dirname+path.sep)||!fs.existsSync(file))return response.writeHead(404).end();
  response.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(response);
});
const path = require('node:path');

async function test() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--headless','--no-sandbox']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/coverage.html');
    const result = () => page.locator('#result').textContent();
    assert.match(await result(), /^15 \/ 38/);
    assert.equal(await page.locator('#metrics tr').count(),22);
    await page.locator('[name="budget"]').fill('0');
    await page.getByRole('button',{name:'Find optimum'}).click();
    assert.match(await result(), /^0 \/ 38/);
    await page.getByText('Pin required families').click();
    await page.locator('[value="gesture"]').check();
    await page.getByRole('button',{name:'Find optimum'}).click();
    assert.match(await result(), /exceed the budget/);
    await page.getByRole('button',{name:'Clear pins'}).click();
    await page.locator('[name="scenario"]').selectOption('phase');
    await page.locator('[name="budget"]').fill('10');
    await page.getByRole('button',{name:'Find optimum'}).click();
    assert.match(await result(), /^27 \/ 38/);
    await page.locator('[name="unit"]').selectOption('effort');
    await page.getByRole('button',{name:'Find optimum'}).click();
    const effort=await result();
    await page.locator('[name="unit"]').selectOption('complexity');
    await page.getByRole('button',{name:'Find optimum'}).click();
    assert.notEqual(await result(),effort);
    assert.deepEqual(errors,[]);
    console.log('PASS offline coverage explorer, closed bundles, budget units, required pins and scenario switch');
  } finally {await browser.close();server.close();}
}
test().catch(error=>{console.error(error);server.close();process.exitCode=1;});
