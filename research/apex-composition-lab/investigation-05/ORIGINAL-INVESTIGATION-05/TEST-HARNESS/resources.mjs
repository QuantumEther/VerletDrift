import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const report={steps:[],errors:[]};
const sampler='EXAMPLE-PROJECTS/two-register-tuned.json';
const qa='EXAMPLE-PROJECTS/synthetic-bank-bound.json';
let p=await fresh();
p.on('pageerror',e=>report.errors.push(e.message));
const open=async(file)=>{
 await p.locator('#file').setInputFiles(file);await p.locator('#replace').click();
};
const read=async(label)=>report.steps.push(await p.evaluate(label=>({label,
 decoded:[...libraryBanks.values()].map(b=>({id:b.id,name:b.name,entries:b.entries.map(e=>({root:e.root,duration:e.sustain?.buffer?.duration}))})),
 samplers:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,profile:n.p.profile,source:n.p.collection,actual:resolveBank42(n).text,anchors:resolveBank42(n).anchors.length})),issues:libraryReport.errors}),label));
try{
 await open(sampler);await read('fresh project before library import');
 await p.getByRole('button',{name:'Library',exact:true}).click();
 await p.locator('#bankFolder').setInputFiles('EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});
 await read('two generated WAVs imported');
 await p.getByRole('button',{name:'Close',exact:true}).click();
 const id=await p.evaluate(()=>[...libraryBanks.keys()][0]);
 const select=async (nodeId,collection)=>{
   await p.locator('[data-node="'+nodeId+'"]').press('Enter');
   await p.locator('#collection42').selectOption(collection);
 };
 await select('n2',id);await read('first sampler pinned to imported bank');
 await select('n4',id);await read('second sampler shares resource by identity');
 const first=await p.evaluate(()=>bank42(by('n2'))===bank42(by('n4')));
 report.steps.push({label:'both profiles resolve same anchor object',first});
 await p.locator('#save').click();
 const download=p.waitForEvent('download');await p.locator('#download').click();
 await (await download).saveAs(qa);
 await p.close();p=await fresh();
 await open(qa);await read('fresh browser opens without local bank');
 await p.getByRole('button',{name:'Library',exact:true}).click();
 report.steps.push({label:'visible resource summary',status:await p.locator('#dialogbody [role=status]').innerText()});
 await p.locator('#bankFolder').setInputFiles('EXAMPLE-PROJECTS/qa-bank');
 await p.waitForFunction(()=>libraryBanks.size>0&&!libraryTask,{},{timeout:20000});
 await read('same folder relinks by identity');
}catch(e){report.error=e.message;}
finally{write('EVIDENCE/resources.json',JSON.stringify(report,null,2));await browser.close();}
