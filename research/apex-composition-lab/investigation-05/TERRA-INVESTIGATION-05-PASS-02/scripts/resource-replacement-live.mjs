import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,roots:g.groups.map(a=>a.members.map(by).filter(n=>n.k==='roots').map(n=>({id:n.id,profile:n.p.profile,collection:n.p.collection,anchors:bank42(n).length}))),
 samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,owner:containerOf(n.id)?.id,actual:resolveBank42(n).text,peak:peaks.get(n.id)??null})),banks:[...libraryBanks.keys()],running,mode:vehicle.mode}),label));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await p.locator('#close').click();
 const data=await p.evaluate(()=>({bank:[...libraryBanks.keys()][0],ids:g.groups.map(a=>a.members.map(by).find(n=>n.k==='roots'&&n.p.profile==='foundation').id)}));
 const set=async(id,value)=>{await p.evaluate(id=>showDriveNode(id),id);await p.locator('#collection42').selectOption(value)};
 await set(data.ids[0],data.bank);await set(data.ids[1],data.bank);await p.waitForTimeout(600);await take('both share');
 out.sameAnchors=await p.evaluate(ids=>bank42(by(ids[0]))===bank42(by(ids[1])),data.ids);
 await set(data.ids[0],'generated');await p.waitForTimeout(600);await take('change original');
 await p.locator('#undo').click();await take('undo');await p.locator('#redo').click();await take('redo');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/resource-replacement-live.json');
}catch(e){out.error=e.message}
finally{write('evidence/resource-replacement-live.json',JSON.stringify(out,null,2));await browser.close()}
