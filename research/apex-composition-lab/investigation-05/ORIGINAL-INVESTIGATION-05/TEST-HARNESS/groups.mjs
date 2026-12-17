import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const result=[];
for(let pass=1;pass<=2;pass++){
 const p=await fresh(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const read=()=>p.evaluate(()=>({graph:JSON.stringify(g),view:saveView44(),title:document.querySelector('#inside h2')?.textContent,
  group:g.groups[0].interface,trace:document.querySelector('#traceValue44')?.textContent,
  bound:[...document.querySelectorAll('.binding44')].map(e=>e.innerText),
  dependencies:[...document.querySelectorAll('#inside [data-reveal44]')].map(e=>e.innerText)}));
 const log={pass,errors};
 try{
  await p.getByRole('button',{name:'Edit at 100%',exact:true}).click();
  const before=await read();
  await p.locator('[data-toggle44="reeds"]').click();
  const expanded=await read();
  log.expandedWithoutGraphChanges=before.graph===expanded.graph;
  log.expanded=expanded.view.expanded;
  log.bindings=expanded.bound;
  log.interface=expanded.group;
  const output=expanded.group.find(x=>x.id==='p5');
  await p.locator('.binding44[data-trace44="reeds/'+output.id+'"]').press('Enter');
  const traced=await read();log.outputTrace={title:traced.title,value:traced.trace,listed:traced.dependencies};
  if(pass===1)await p.screenshot({path:'EVIDENCE/expanded-trace.png'});
  const input=expanded.group[0];
  await p.locator('.binding44[data-trace44="reeds/'+input.id+'"]').press('Enter');
  const tracedIn=await read();log.inputTrace={title:tracedIn.title,value:tracedIn.trace,listed:tracedIn.dependencies};
  await p.locator('[data-follow44]').click();
  const inside=await read();log.inside=inside.view.inside;
  log.graphPreserved=inside.graph===before.graph;
  if(pass===1)await p.screenshot({path:'EVIDENCE/inside-trace.png'});
 }catch(e){log.error=e.message;}
 result.push(log);
 await p.close();
}
write('EVIDENCE/groups.json',JSON.stringify(result,null,2));
await browser.close();
