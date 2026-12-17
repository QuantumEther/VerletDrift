import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,mode:vehicle.mode,
 groupCount:g.groups?.length||0,history:history9.length,
 nodes:g.nodes.map(n=>({id:n.id,k:n.k,p:n.p})),
 values:g.nodes.filter(n=>['constantHz','transpose','reedSample'].includes(n.k)).map(n=>({id:n.id,value:values.get(n.id)??null,
   peak:peaks.get(n.id)??null,rack:!!rack.get(n.id)})),master:peak(finalMeter),context:ctx?.state}),label));
const wait=async()=>{await p.waitForTimeout(600)};
try{
 await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');
 await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&g.nodes.filter(n=>n.k==='reedSample').every(n=>peaks.get(n.id)>.0001),{},{timeout:20000});
 await take('playing initial');
 await p.evaluate(()=>showDriveNode(first('constantHz').id));
 const hz=p.locator('input[type=number][data-field=hz]');
 await hz.fill('440');await hz.press('Tab');await wait();await take('440 live');
 await p.locator('#undo').click();await wait();await take('undo frequency');
 await p.locator('#redo').click();await wait();await take('redo frequency');
 await p.locator('#add').click();await p.locator('[data-choice="constantRatio-"]').click();await wait();await take('add disconnected ratio');
 await p.locator('#undo').click();await wait();await take('undo disconnected addition');
 await p.locator('#redo').click();await wait();await take('redo disconnected addition');
 await p.locator('#save').click();
 const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/live-history.json');
 await p.locator('#file').setInputFiles('projects/live-history.json');await p.locator('#replace').click();
 await take('reopen stopped');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await wait();await take('reopen playing');
}catch(e){out.error=e.message}
finally{write('evidence/live-history.json',JSON.stringify(out,null,2));await browser.close()}
