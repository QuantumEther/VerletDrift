import {browser,fresh} from './common.mjs';
import {writeFileSync} from 'node:fs';
const all=[];
for(const mode of ['copyGroup42','copyIndependent42']){
 const p=await fresh(),log={mode,steps:[],errors:[]};
 p.on('pageerror',e=>log.errors.push(e.message));
 const state=()=>p.evaluate(()=>({running,mode:vehicle.mode,master:peak(finalMeter),groups:g.groups.map(a=>({id:a.id,name:a.name,members:a.members,interface:a.interface})),links:structuredClone(g.links),nodes:g.nodes.map(n=>({id:n.id,k:n.k,p:n.p})),history:history9.length}));
 try{
  await p.getByRole('button',{name:'Start engine',exact:true}).click();
  await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>0.001,{},{timeout:20000});
  await p.getByRole('button',{name:'Edit at 100%',exact:true}).click();
  await p.locator('[data-node="reeds"] .title').click();
  log.steps.push({stage:'before',state:await state()});
  await p.locator('#'+mode).click();
  await p.waitForTimeout(1000);
  log.steps.push({stage:'after duplicate',state:await state()});
  await p.locator('#undo').click();await p.waitForTimeout(500);
  log.steps.push({stage:'undo',state:await state()});
  await p.locator('#redo').click();await p.waitForTimeout(1000);
  log.steps.push({stage:'redo',state:await state()});
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  await (await dl).saveAs('projects/'+mode+'.json');
  await p.locator('#file').setInputFiles('projects/'+mode+'.json');await p.locator('#replace').click();
  log.steps.push({stage:'reopen',state:await state()});
 }catch(e){log.error=e.message}
 all.push(log);await p.close();
}
writeFileSync('evidence/duplicate.json',JSON.stringify(all,null,2));await browser.close();
