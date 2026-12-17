import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.setDefaultTimeout(20000);p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,vehicle:vehicle.mode,
  banks:[...libraryBanks.keys()],issues:structuredClone(libraryReport.errors),task:!!libraryTask,
  roots:g.groups.map(a=>a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,collection:n.p.collection,anchors:bank42(n).length}))),
  samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,actual:resolveBank42(n).text,peak:peaks.get(n.id)??null}))}),label));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42-pinned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask);await p.locator('#close').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001);
 await p.getByRole('button',{name:'Library',exact:true}).click();await take('before');
 await p.locator('#bankFolder').setInputFiles('projects/cancel-bank');
 await p.locator('#cancelLibrary').click();await p.waitForFunction(()=>!libraryTask);await p.waitForTimeout(500);
 await take('after cancel');
}catch(e){out.error=e.message}
finally{write('evidence/cancel-import.json',JSON.stringify(out,null,2));await browser.close()}
