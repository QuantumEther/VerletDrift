import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,vehicle:vehicle.mode,
  banks:[...libraryBanks.keys()],groups:g.groups.map(a=>({id:a.id,roots:a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,profile:n.p.profile,collection:n.p.collection,anchors:bank42(n).length}))})),
  samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,owner:containerOf(n.id)?.id,actual:resolveBank42(n).text,peak:peaks.get(n.id)??null}))}),label));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42-pinned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await p.locator('#close').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await take('initial');
 await p.evaluate(()=>focusNode('reeds'));await p.locator('[data-node="reeds"] .title').click();await p.locator('#del').click();
 await p.waitForTimeout(600);await take('original removed');
 await p.locator('#undo').click();await p.waitForTimeout(300);await take('undo');
 await p.locator('#redo').click();await p.waitForTimeout(600);await take('redo');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/remaining-pinned-group.json');
}catch(e){out.error=e.message}
finally{write('evidence/remove-pinned.json',JSON.stringify(out,null,2));await browser.close()}
