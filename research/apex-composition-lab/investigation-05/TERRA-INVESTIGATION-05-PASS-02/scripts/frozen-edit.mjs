import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,mode:routing431().mode,
 links:structuredClone(g.links),fingerprint:signalFingerprint431(g),history:history9.length,
 routes:[...routingViews431].map(([scope,s])=>({scope,edges:[...s.edges].map(([key,v])=>({key,type:v.route?.type,suspended:v.route?.suspended,points:v.route?.pts?.length}))})),
 error:[...document.querySelectorAll('[role=alert]')].map(e=>e.innerText)}),label));
try{
 await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peak(finalMeter)>0.001,{},{timeout:20000});
 await p.locator('#routingOptions431').click();await p.locator('select[data-pref431=mode]').selectOption('frozen');
 await take('frozen');
 const ids=await p.evaluate(()=>({freq:first('constantHz').id,reg:first('reedSample').id,trans:first('transpose').id}));
 for(const [id,pin] of [[ids.trans,'out'],[ids.reg,'Pitch']])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space');
 await p.waitForTimeout(500);await take('replacement while frozen');
 await p.locator('#undo').click();await p.waitForTimeout(300);await take('undo');
 await p.locator('#redo').click();await p.waitForTimeout(300);await take('redo');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/frozen-edit.json');
 await p.locator('#file').setInputFiles('projects/frozen-edit.json');await p.locator('#replace').click();await take('reopen');
}catch(e){out.error=e.message}
finally{write('evidence/frozen-edit.json',JSON.stringify(out,null,2));await browser.close()}
