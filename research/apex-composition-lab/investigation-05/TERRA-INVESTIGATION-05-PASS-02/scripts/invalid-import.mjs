import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,mode:vehicle.mode,
  banks:[...libraryBanks.keys()],issues:structuredClone(libraryReport.errors),text:document.querySelector('#dialogbody')?.innerText,
  roots:g.groups.map(a=>a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,collection:n.p.collection,anchors:bank42(n).length}))),
  samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,actual:resolveBank42(n).text,peak:peaks.get(n.id)??null}))}),label));
try{
 await p.locator('#file').setInputFiles('projects/resource-replacement-live.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await p.locator('#close').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await p.getByRole('button',{name:'Library',exact:true}).click();await take('before invalid import');
 await p.locator('#bankFolder').setInputFiles('projects/bad-bank');
 await p.waitForFunction(()=>!libraryTask&&libraryReport.errors.length>0,{},{timeout:20000});await p.waitForTimeout(500);
 await take('after invalid import');
}catch(e){out.error=e.message}
finally{write('evidence/invalid-import.json',JSON.stringify(out,null,2));await browser.close()}
