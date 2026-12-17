import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,vehicle:vehicle.mode,master:peak(finalMeter),graph:JSON.stringify(g),
  groups:g.groups.map(a=>a.id),open:[...open44],view:saveView44(),racks:g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,peak:peaks.get(n.id)??null,
  same:window.qaRacks?.get(n.id)===rack.get(n.id)})),trace:trace44}),label));
try{
 await p.locator('#file').setInputFiles('projects/copyGroup42.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await p.evaluate(()=>{window.qaRacks=new Map([...rack])});
 const groups=await p.evaluate(()=>g.groups.map(a=>a.id));
 await take('initial');
 for(const id of groups){
  await p.evaluate(id=>focusNode(id),id);
  await p.locator('[data-toggle44="'+id+'"]').first().click();await p.waitForTimeout(300);await take('expanded '+id);
 }
 await p.screenshot({path:'evidence/groups-live.png'});
 const id=groups[1], pub=await p.evaluate(id=>assembly(id).interface.find(x=>x.dir==='in').id,id);
 await p.locator('.binding44[data-trace44="'+id+'/'+pub+'"]').press('Enter');await p.waitForTimeout(200);await take('trace duplicate');
 await p.locator('[data-end44]').click();
 await p.evaluate(id=>focusNode(id),id);await p.locator('[data-toggle44="'+id+'"]').first().press('Enter');
 await p.waitForTimeout(300);await take('collapse duplicate');
 await p.evaluate(id=>focusNode(id),groups[0]);await p.locator('[data-toggle44="'+groups[0]+'"]').first().press('Enter');
 await p.waitForTimeout(300);await take('collapse original');
}catch(e){out.error=e.message}
finally{write('evidence/groups-live.json',JSON.stringify(out,null,2));await browser.close()}
