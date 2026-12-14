'use strict';
// A diagnostic-only derivative of the existing inherited transport suite.
// It observes the real resume state and then stops before later suite assertions.
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const assert=require('node:assert/strict');
const file=path.resolve(__dirname,'../stage-06/test.cjs');
let source=fs.readFileSync(file,'utf8');
const replace=(oldText,newText)=>{
  assert.equal(source.split(oldText).length,2,oldText);
  source=source.replace(oldText,()=>newText);
};
replace("await open('stage-06');","await open('stage-07');");
replace("    await page.locator('#sharedPause').click();",`    const watch=()=>page.evaluate(()=>({
      pos:document.querySelector('#eb9Seek')?.value,clock:testAudio.context.currentTime,active:testAudio.active.size,
      nav:document.querySelector('#v6Score')?.textContent,modal:document.querySelector('dialog[open]')?.id
    }));
    console.log('Before pause',await watch());
    await page.locator('#sharedPause').click();
    console.log('After pause',await watch());`);
replace("    await page.waitForFunction(()=>testAudio.active.size>=20);",`    console.log('After second play',await watch());
    for(let i=0;i<5;i++){
      await page.waitForTimeout(50);
      console.log('Resume +',i,await watch());
    }
    return;`);
const suite=new Module(file,module);
suite.filename=file;
suite.paths=Module._nodeModulePaths(path.dirname(file));
suite._compile(source,file);
