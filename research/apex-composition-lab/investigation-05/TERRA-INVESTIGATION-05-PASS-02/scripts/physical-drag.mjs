import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(const [file,port] of [['dual-out.json','unfolded'],['dual-unfolded.json','out']]){
 const p=await fresh(), out={file,port,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 try{
  await p.locator('#file').setInputFiles('projects/'+file);await p.locator('#replace').click();
  await p.evaluate(()=>{zoom=1;ox=100;oy=-860;transform()});
  const ids=await p.evaluate(()=>({oct:first('octave').id,transpose:first('transpose').id}));
  const src=p.locator('.jack[data-id="'+ids.oct+'"][data-port="'+port+'"]');
  const dst=p.locator('.jack[data-id="'+ids.transpose+'"][data-port="Pitch"]');
  const a=await src.boundingBox(),b=await dst.boundingBox();
  out.coordinates={a,b,viewport:await p.locator('#viewport').boundingBox()};
  if(!a||!b)throw Error('Missing socket geometry');
  const before=await p.evaluate(()=>structuredClone(g.links));
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:18});await p.mouse.up();
  await p.waitForTimeout(300);
  const after=await p.evaluate(()=>structuredClone(g.links));out.steps.push({label:'drag replacement',before,after});
  await p.screenshot({path:'evidence/drag-'+port+'.png'});
  await p.locator('#undo').click();out.steps.push({label:'undo',links:await p.evaluate(()=>structuredClone(g.links))});
  await p.locator('#redo').click();out.steps.push({label:'redo',links:await p.evaluate(()=>structuredClone(g.links))});
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/physical-drag.json',JSON.stringify(all,null,2));await browser.close();
