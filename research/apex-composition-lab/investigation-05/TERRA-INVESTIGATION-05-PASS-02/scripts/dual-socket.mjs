import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(const port of ['out','unfolded']){
 const p=await fresh(), out={port,errors:[]};p.on('pageerror',e=>out.errors.push(e.message));
 try{
  await p.getByRole('button',{name:'Build',exact:true}).click();
  await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
  await p.locator('#add').click();await p.locator('[data-choice="octave-"]').click();
  const id=await p.evaluate(()=>first('octave').id);
  await p.locator('#add').click();await p.locator('[data-choice="transpose-"]').click();
  const dest=await p.evaluate(()=>first('transpose').id);
  for(const [a,b] of [[id,port],[dest,'Pitch']])await p.locator('.jack[data-id="'+a+'"][data-port="'+b+'"]').press('Space');
  await p.evaluate(id=>focusNode(id),id);
  out.observed=await p.evaluate(id=>({links:structuredClone(g.links),ports:[...document.querySelectorAll('.jack[data-id="'+id+'"].out')].map(e=>({port:e.dataset.port,used:e.classList.contains('used'),text:e.innerText,title:e.title}))}),id);
  await p.screenshot({path:'evidence/dual-'+port+'.png'});
  await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
  await (await dl).saveAs('projects/dual-'+port+'.json');
  await p.locator('#file').setInputFiles('projects/dual-'+port+'.json');await p.locator('#replace').click();
  await p.evaluate(id=>focusNode(id),id);
  out.reopened=await p.evaluate(id=>({links:structuredClone(g.links),ports:[...document.querySelectorAll('.jack[data-id="'+id+'"].out')].map(e=>({port:e.dataset.port,used:e.classList.contains('used')}))}),id);
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/dual-socket.json',JSON.stringify(all,null,2));await browser.close();
