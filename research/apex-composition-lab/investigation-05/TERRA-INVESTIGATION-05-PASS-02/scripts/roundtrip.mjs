import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const all=[];
for(const name of ['copyGroup42','copyIndependent42']){
 const p=await fresh(), log={name,steps:[]};
 try{
  await p.locator('#file').setInputFiles('projects/'+name+'.json');await p.locator('#replace').click();
  const read=()=>p.evaluate(()=>({groups:g.groups.map(a=>({id:a.id,members:a.members})),
   nodes:g.nodes.map(n=>({id:n.id,k:n.k,p:n.p})),links:g.links.map(l=>({a:l.a,b:l.b,i:l.i,o:l.o})),
   selected,running,room}));
  const before=await read();log.steps.push({stage:'loaded',state:before});
  const dup=before.groups[1], node=before.nodes.find(n=>dup.members.includes(n.id)&&n.k==='ratioProduct');
  await p.evaluate(id=>showDriveNode(id),node.id);
  const input=p.locator('input[type=number][data-field=gain]');
  await input.fill('0.12');await input.press('Tab');
  const edited=await read();log.steps.push({stage:'edit duplicate gain',state:edited});
  await p.locator('#undo').click();log.steps.push({stage:'undo',state:await read()});
  await p.locator('#redo').click();log.steps.push({stage:'redo',state:await read()});
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  await (await dl).saveAs('projects/'+name+'-edited.json');
  await p.locator('#file').setInputFiles('projects/'+name+'-edited.json');await p.locator('#replace').click();
  log.steps.push({stage:'reopen edited',state:await read()});
 }catch(e){log.error=e.message}
 all.push(log);await p.close();
}
writeFileSync('evidence/roundtrip.json',JSON.stringify(all,null,2));await browser.close();
