import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(const mode of ['copyGroup42','copyIndependent42']){
 let p=await fresh(), out={mode,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,vehicle:vehicle.mode,
  groups:g.groups.map(a=>({id:a.id,roots:a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,profile:n.p.profile,collection:n.p.collection,policy:n.p.masterPolicy,anchors:bank42(n).length}))})),
  samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({owner:containerOf(n.id)?.id,actual:resolveBank42(n).text,peak:peaks.get(n.id)??null}))}),label));
 try{
  await p.getByRole('button',{name:'Library',exact:true}).click();
  await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
  await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await p.locator('#close').click();
  const data=await p.evaluate(()=>({bank:[...libraryBanks.keys()][0],root:'leftbank'}));
  await p.evaluate(id=>showDriveNode(id),data.root);await p.locator('#collection42').selectOption(data.bank);
  await p.getByRole('button',{name:'Start engine',exact:true}).click();
  await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
  await take('pinned original');
  await p.evaluate(()=>home());await p.evaluate(()=>focusNode('reeds'));
  await p.locator('[data-node="reeds"] .title').click();await p.locator('#'+mode).click();
  await p.waitForTimeout(600);await take('duplicate');
  await p.locator('#undo').click();await take('undo');await p.locator('#redo').click();await take('redo');
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  await (await dl).saveAs('projects/'+mode+'-pinned.json');
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/duplicate-pinned.json',JSON.stringify(all,null,2));await browser.close();
