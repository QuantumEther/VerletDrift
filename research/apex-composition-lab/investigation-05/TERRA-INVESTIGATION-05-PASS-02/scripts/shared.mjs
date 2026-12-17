import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const report={steps:[],errors:[]};
let p=await fresh();p.on('pageerror',e=>report.errors.push(e.message));
const read=async(label)=>report.steps.push(await p.evaluate(label=>({label,groups:g.groups.map(a=>({id:a.id,members:a.members})),
 roots:g.nodes.filter(n=>n.k==='roots').map(n=>({id:n.id,owner:containerOf(n.id)?.id,collection:n.p.collection,profile:n.p.profile,anchors:bank42(n).length})),
 samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,owner:containerOf(n.id)?.id,actual:resolveBank42(n).text})),
 decoded:[...libraryBanks.keys()],running}),label));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});
 await p.getByRole('button',{name:'Close',exact:true}).click();
 const data=await p.evaluate(()=>({id:[...libraryBanks.keys()][0],root:g.groups[0].members.map(by).find(n=>n.k==='roots').id}));
 await p.evaluate(id=>showDriveNode(id),data.root);
 await p.locator('#collection42').selectOption(data.id);
 await read('one original root pinned');
 await p.locator('#undo').click();await read('undo');
 await p.locator('#redo').click();await read('redo');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/shared-bank.json');
 await p.close();p=await fresh();
 await p.locator('#file').setInputFiles('projects/shared-bank.json');await p.locator('#replace').click();await read('fresh reopen without bank');
 await p.getByRole('button',{name:'Library',exact:true}).click();
 report.steps.push({label:'missing root library summary',status:await p.locator('#dialogbody [role=status]').innerText()});
 await p.locator('#bankFolder').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});await read('same bank relinked');
}catch(e){report.error=e.message}
finally{write('evidence/shared.json',JSON.stringify(report,null,2));await browser.close()}
