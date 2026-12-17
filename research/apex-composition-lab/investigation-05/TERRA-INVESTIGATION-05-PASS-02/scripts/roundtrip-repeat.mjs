import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42-edited.json');await p.locator('#replace').click();
 for(let i=0;i<8;i++){
  const snap=await p.evaluate(()=>({graph:structuredClone(g),view:saveView44(),mode:routing431().mode}));
  out.steps.push({i,...snap});
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  const path='projects/roundtrip-'+i+'.json';
  await (await dl).saveAs(path);
  await p.locator('#file').setInputFiles(path);await p.locator('#replace').click();
 }
 out.final=await p.evaluate(()=>({graph:structuredClone(g),view:saveView44(),mode:routing431().mode}));
}catch(e){out.error=e.message}
finally{write('evidence/roundtrip-repeat.json',JSON.stringify(out,null,2));await browser.close()}
