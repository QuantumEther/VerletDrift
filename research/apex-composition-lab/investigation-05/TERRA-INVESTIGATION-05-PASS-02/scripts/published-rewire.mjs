import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(let pass=0;pass<2;pass++){
 const p=await fresh(), out={pass,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,links:structuredClone(g.links),group:structuredClone(g.groups[0]),
  value:values.get('transpose')??null,low:values.get('low')??null,high:values.get('high')??null,history:history9.length,
  status:document.body.innerText.slice(-600)}),label));
 try{
  await p.getByRole('button',{name:'Start engine',exact:true}).click();
  await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
  await p.getByRole('button',{name:'Edit at 100%',exact:true}).click();
  await p.locator('#add').click();await p.locator('[data-choice="constantHz-"]').click();
  const id=await p.evaluate(()=>first('constantHz').id);
  await p.evaluate(()=>focusNode('reeds'));
  await take('initial');
  const jack=port=>p.locator('[data-public-port="'+port+'"]');
  // Semantic focus makes each jack visible in a separate camera position.
  await p.evaluate(id=>focusNode(id),id);await p.locator('.jack[data-id="'+id+'"][data-port="out"]').press('Space');
  await p.evaluate(()=>focusNode('reeds'));await jack('p1').press('Space');
  await p.waitForTimeout(500);await take('constant connected');
  await p.locator('#undo').click();await p.waitForTimeout(300);await take('undo');
  await p.locator('#redo').click();await p.waitForTimeout(300);await take('redo');
  await p.evaluate(()=>focusNode('rpm'));await p.locator('.jack[data-id="rpm"][data-port="out"]').press('Space');
  await p.evaluate(()=>focusNode('reeds'));await jack('p1').press('Space');
  await p.waitForTimeout(300);await take('incompatible replacement');
  if(pass===0){
   await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
   await (await dl).saveAs('projects/published-rewire.json');
   await p.locator('#file').setInputFiles('projects/published-rewire.json');await p.locator('#replace').click();await take('reopen');
  }
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/published-rewire.json',JSON.stringify(all,null,2));await browser.close();
