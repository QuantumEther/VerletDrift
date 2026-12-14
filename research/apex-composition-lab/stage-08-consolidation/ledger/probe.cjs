'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const successor = process.argv.includes('--stage08');
const lab = path.resolve(__dirname,'../..');
const anchor = 'histCommit();apexSessionSetup();apexWelcome();';
const hook = `
window.probe = {ensureAudio, presetSnapshot, presetApply, wireApply, wireRead, wireManual, wireEvaluate,
 wirePrepareGraph, wireUnit, WIRE19, SP, spatialRoute, spatialUpdate, cabinPath, cabinSources, cabinMode,
 scene:()=>acousticScene, audio:()=>AC, EB7, eb7Update, eb7Init, seqRead, seqPlan, applyFX, fx:()=>FX,
 state:STATE, settingElements};
`;
const cabin = 'return {key,apply,rms,dispose()';
function instrument(html) {
  for(const needle of [anchor,cabin]) assert.equal(html.split(needle).length,2);
  return html.replace(anchor,anchor+hook).replace(cabin,'return {panner,directDelay,spot,original,key,apply,rms,dispose()');
}
async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']});
  try {
    const page = await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost:4515/**', async route=>{
      const target=path.resolve(lab,'../..','.'+new URL(route.request().url()).pathname);
      if (!target.startsWith(path.dirname(lab)+path.sep) || !fs.existsSync(target)) return route.fulfill({status:404});
      if (target===path.join(lab,'stage-07/index.html')) {
        return route.fulfill({body: instrument(fs.readFileSync(target,'utf8')),contentType:'text/html'});
      }
      return route.fulfill({path:target});
    });
    await page.addInitScript(()=>{
      const commands=new WeakMap(), native=AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime=function(value,time,tau) {
        const result=native.call(this,value,time,tau);
        commands.set(this,{value,tau});
        return result;
      };
      window.command=param=>commands.get(param);
    });
    const stage=successor?'stage-08':'stage-07';
    await page.goto('http://localhost:4515/research/apex-composition-lab/'+stage+'/index.html',{timeout:90000});
    let host=page;
    if(successor) {
      await page.waitForFunction(()=>window.stage08?.navigate, null, {timeout:60000});
      await page.evaluate(()=>window.stage08.navigate('classic'));
      host=await page.locator('#engine').elementHandle().then(element=>element.contentFrame());
    }
    assert.deepEqual(errors,[]);
    if(!successor) await page.locator('#exploreApex').click();
    await host.evaluate(()=>window.probe.ensureAudio());
    const census=await host.evaluate(()=>{
      const ids=new Set(probe.settingElements().map(e=>e.id));
      const owner=e=>e.closest('dialog,[role="dialog"],section[id],main[id],aside[id],details[id],form[id]')?.id||'host';
      const controls=Array.from(document.querySelectorAll('input[id],select[id],textarea[id],button[id],canvas[id],output[id]'),
        e=>({id:e.id,owner:owner(e),kind:e.type||e.tagName,setting:ids.has(e.id),target:!!probe.WIRE19.controls.get(e.id)?.target,
          hidden:e.hidden,disabled:!!e.disabled,visibleAtStartup:!!e.getClientRects().length}));
      const surfaces=Array.from(document.querySelectorAll('dialog,[role="dialog"],[role="menu"],[role="listbox"],[id]'),
        e=>({id:e.id,element:e.tagName,role:e.getAttribute('role'),class:e.className?.toString(),parent:owner(e.parentElement||e)}))
        .filter(e=>e.element==='DIALOG'||e.role||/dialog|modal|overlay|popup|inspector|panel|contextmenu|window|drawer|popover|toolbar|dock|menu|palette|tooltip|catalog|welcome|lightbox|finder/i.test(e.id));
      return {controls,surfaces};
    });
    const results=await host.evaluate(require('./scenarios.cjs'));
    assert.deepEqual(errors,[]);
    const write=(name,obj)=>fs.writeFileSync(path.join(__dirname,name),JSON.stringify(obj,null,2)+'\n');
    if(successor) {
      const baseline=JSON.parse(fs.readFileSync(path.join(__dirname,'observations.json')));
      const comparison={
        browser:browser.version(),errors,sampleRate:results.sampleRate,
        addedFields:census.controls.filter(row=>row.setting&&!baseline.rows.some(ref=>ref.id===row.id)
          &&!require('./controls.json').controls.some(ref=>ref.setting&&row.id===ref.id)).map(row=>row.id),
        tested:results.rows.length,
        differences:results.rows.filter((row,i)=>JSON.stringify(row)!==JSON.stringify(baseline.rows[i]))
      };
      write('parity.json',comparison);
      assert.equal(results.rows.length,baseline.rows.length);
      assert.equal(comparison.differences.length,0);
    } else {
      write('controls.json',census);
      write('observations.json',{browser:browser.version(),errors,...results});
    }
    const discrepancies=results.rows.filter(r=>!r.pass);
    console.log(results.rows.length+' tested, '+discrepancies.length+' discrepancies');
    for (const r of discrepancies) console.log(r.id,r.reason||r.checks);
    if (discrepancies.length) process.exitCode=1;
  } finally {
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
