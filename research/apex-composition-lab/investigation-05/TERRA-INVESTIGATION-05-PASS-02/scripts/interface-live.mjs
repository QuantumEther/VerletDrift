import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,mode:vehicle.mode,master:peak(finalMeter),
 group:structuredClone(g.groups[0]),links:structuredClone(g.links),history:history9.length,
 nodes:g.nodes.filter(n=>['low','high','transpose','primary'].includes(n.id)).map(n=>({id:n.id,value:values.get(n.id)??null,peak:peaks.get(n.id)??null}))}),label));
try{
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await p.getByRole('button',{name:'Edit at 100%',exact:true}).click();
 await p.locator('[data-node="reeds"] .title').click();
 await take('initial');
 await p.locator('#interface42').click();
 await p.locator('[data-binding-hide="0"]').click();
 out.confirmText=await p.locator('#dialogbody').innerText();
 await p.locator('#hideBind42').click();await p.waitForTimeout(600);await take('hidden');
 await p.locator('#close').click();
 await p.locator('#undo').click();await p.waitForTimeout(600);await take('undo');
 await p.locator('#redo').click();await p.waitForTimeout(600);await take('redo');
 await p.locator('#undo').click();await p.waitForTimeout(600);await take('second undo');
 await p.locator('#save').click();let dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/interface-restored.json');
 await p.locator('#file').setInputFiles('projects/interface-restored.json');await p.locator('#replace').click();await take('reopen');
}catch(e){out.error=e.message}
finally{write('evidence/interface-live.json',JSON.stringify(out,null,2));await browser.close()}
