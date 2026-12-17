import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(const order of ['bank-first','project-first']){
 const p=await fresh(), out={order,errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const project=async()=>{await p.locator('#file').setInputFiles('projects/copyGroup42-pinned.json');await p.locator('#replace').click()};
 const bank=async()=>{await p.getByRole('button',{name:'Library',exact:true}).click();
  await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
  await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await p.locator('#close').click()};
 try{
  if(order==='bank-first'){await bank();await project()}else{await project();await bank()}
  out.state=await p.evaluate(()=>({groups:g.groups.map(a=>({id:a.id,roots:a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,profile:n.p.profile,collection:n.p.collection,policy:n.p.masterPolicy,anchors:bank42(n).length}))})),
   banks:[...libraryBanks.keys()],links:g.links.length,graph:JSON.stringify(g)}));
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/import-order.json',JSON.stringify(all,null,2));await browser.close();
