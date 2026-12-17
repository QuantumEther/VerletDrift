import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(const mode of ['copyGroup42','copyIndependent42']){
 const p=await fresh(), out={mode,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,vehicle:vehicle.mode,master:peak(finalMeter),
  groups:g.groups.map(a=>({id:a.id,members:a.members})),
  nodes:g.nodes.map(n=>({id:n.id,k:n.k,p:n.p})),links:structuredClone(g.links),history:history9.length,
  status:document.body.innerText.slice(-300)}),label));
 try{
  await p.locator('#file').setInputFiles('projects/'+mode+'.json');await p.locator('#replace').click();
  await p.getByRole('button',{name:'Start engine',exact:true}).click();
  await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
  await take('initial');
  await p.evaluate(()=>focusNode('reeds'));
  await p.locator('[data-node="reeds"] .title').click();
  await p.locator('#del').click();await p.waitForTimeout(600);await take('removed original');
  await p.locator('#undo').click();await p.waitForTimeout(600);await take('undo');
  await p.locator('#redo').click();await p.waitForTimeout(600);await take('redo');
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  await (await dl).saveAs('projects/'+mode+'-removed.json');
  await p.locator('#file').setInputFiles('projects/'+mode+'-removed.json');await p.locator('#replace').click();await take('reopen');
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/remove-shared.json',JSON.stringify(all,null,2));await browser.close();
