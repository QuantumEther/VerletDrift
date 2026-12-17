import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(let pass=0;pass<2;pass++){
 const p=await fresh(), out={pass,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,
  values:g.nodes.filter(n=>['constantHz','map','transpose','reedSample'].includes(n.k)).map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null,
   local:n.p.hz??null,peak:peaks.get(n.id)??null})),links:structuredClone(g.links),master:peak(finalMeter)}),label));
 try{
  await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
  await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForFunction(()=>running&&peak(finalMeter)>.001);
  await p.locator('#add').click();await p.locator('[data-choice="map-"]').click();
  const ids=await p.evaluate(()=>({map:first('map').id,hz:first('constantHz').id,transpose:first('transpose').id}));
  const wire=async(a,b,port)=>{for(const [id,pin] of [[a,'out'],[b,port]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space')};
  await wire(ids.hz,ids.map,'Value');await wire(ids.map,ids.transpose,'Pitch');
  await p.evaluate(id=>showDriveNode(id),ids.map);
  const low=p.locator('input[type=number][data-field=lo]');await low.fill('220');await low.press('Tab');
  const hi=p.locator('input[type=number][data-field=hi]');await hi.fill('440');await hi.press('Tab');
  await p.waitForTimeout(1000);await take('mapped');
  await p.locator('#bypass').selectOption('on');await p.waitForTimeout(1500);await take('bypassed');
  await p.locator('#bypass').selectOption('off');await p.waitForTimeout(1500);await take('restored');
  if(pass===0){await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
   await (await dl).saveAs('projects/bypass-transpose.json')}
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/bypass-transpose.json',JSON.stringify(all,null,2));await browser.close();
