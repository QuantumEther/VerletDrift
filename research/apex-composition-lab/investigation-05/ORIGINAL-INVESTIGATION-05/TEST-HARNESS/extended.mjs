import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh();
const steps=[], errors=[];
p.on('pageerror',e=>errors.push(e.message));
const add=async(kind)=>{
  await p.locator('#add').click();
  await p.locator('[data-choice="'+kind+'-"]').click();
  const id=await p.evaluate(k=>g.nodes.findLast(n=>n.k===k)?.id,kind);
  if(!id)throw Error('Node was not added: '+kind);
  steps.push({action:'palette',kind,id});
  return id;
};
const wire=async(a,b,inlet,port='out')=>{
  // Socket keyboard activation uses the editor's visible click-to-connect pathway.
  const source=p.locator('.jack[data-id="'+a+'"][data-port="'+port+'"]');
  const target=p.locator('.jack[data-id="'+b+'"][data-port="'+inlet+'"]');
  await source.press('Space');await target.press('Space');
  const incoming=await p.evaluate(({b,inlet})=>g.links.find(l=>l.b===b&&l.i===inlet),{b,inlet});
  if(!incoming)throw Error('No connection '+a+' → '+b+'.'+inlet);
  steps.push({action:'wire',source:a,target:b,inlet,actual:incoming});
};
const save=async(name)=>{
 await p.locator('#save').click();
 console.log(await p.locator('dialog[open]').getByRole('button').allTextContents());
 const dl=p.waitForEvent('download');
 await p.locator('#download').click();
 await (await dl).saveAs('EXAMPLE-PROJECTS/'+name+'.json');
};
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();
 await p.getByRole('button',{name:/Start empty/}).click();
 await p.locator('#replace').click();
 steps.push({action:'start empty',initial:await p.evaluate(()=>g.nodes.map(n=>n.k))});
 const a=await add('constantHz'),b=await add('reedSample');
 const out=await p.evaluate(()=>first('out')?.id) || await add('out');
 await wire(a,b,'Pitch');await wire(b,out,'In');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&first('reedSample')&&Number.isFinite(peaks.get(first('reedSample').id))&&peaks.get(first('reedSample').id)>0,{},{timeout:20000});
 steps.push({action:'play single register',reading:await p.evaluate(()=>({mode:vehicle.mode,hz:values.get(first('reedSample').id),masterDB:levelDB(peak(finalMeter)),peak:peaks.get(first('reedSample').id)}))});
 await p.screenshot({path:'EVIDENCE/single-register.png'});
 await save('single-register');
 const b2=await add('reedSample');
 await p.locator('input[type=number][data-field=gain]').fill('0.12');await p.locator('input[type=number][data-field=gain]').press('Tab');
 const shift=await add('transpose');
 await p.locator('input[type=number][data-field=interval]').fill('700');await p.locator('input[type=number][data-field=interval]').press('Tab');
 const mix=await add('mix');
 await wire(a,shift,'Pitch');await wire(shift,b2,'Pitch');
 await wire(b,mix,'A');await wire(b2,mix,'B');await wire(mix,out,'In');
 // Inspect the visible control IDs in case the pitch control is served under a different label.
 steps.push({action:'two register control',fields:await p.locator('#inside select,#inside input').evaluateAll(els=>els.map(e=>({id:e.id,title:e.getAttribute('aria-label')})))});
 await p.screenshot({path:'EVIDENCE/two-register.png'});
 await p.waitForFunction(()=>values.get(first('transpose').id)>320);
 steps.push({action:'two-register live',reading:await p.evaluate(()=>g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,hz:values.get(n.id),gain:n.p.gain,peak:peaks.get(n.id)})))});
 await save('two-register-tuned');
 await p.locator('#file').setInputFiles('EXAMPLE-PROJECTS/two-register-tuned.json');
 await p.locator('#replace').click();
 steps.push({action:'reopen two register',reading:await p.evaluate(()=>({mode:vehicle.mode,running,nodes:g.nodes.length,links:g.links.length}))});
 const b3=await add('reedSample'),c3=await add('constantHz');
 await wire(c3,b3,'Pitch');
 const sum3=await add('mix');await wire(mix,sum3,'A');await wire(b3,sum3,'B');await wire(sum3,out,'In');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>g.nodes.filter(n=>n.k==='reedSample').every(n=>peaks.get(n.id)>0));
 steps.push({action:'three registers',reading:await p.evaluate(()=>g.nodes.filter(n=>n.k==='reedSample').map(n=>({id:n.id,hz:values.get(n.id),peak:peaks.get(n.id)})))});
 await save('three-register');
 const rpm=await add('rpm'),fire=await add('firing');
 await wire(rpm,fire,'RPM');await wire(fire,b,'Pitch');
 const throttle=await add('throttle'),curve=await add('pressureCurve');
 await wire(throttle,curve,'Input');await wire(curve,b,'Gain');
 const speed=await add('speed'),map=await add('map');
 await wire(speed,map,'Value');await wire(map,b2,'Pitch');
 steps.push({action:'controller swaps',reading:await p.evaluate(()=>({mode:vehicle.mode,frequency:values.get(first('firing').id),road:values.get(first('map').id),pressure:values.get(first('pressureCurve').id)}))});
 await save('vehicle-control-three-register');


}catch(e){steps.push({error:e.message});console.log(e.message);await p.screenshot({path:'EVIDENCE/construction-last.png'});}
finally{write('EVIDENCE/extended.json',JSON.stringify({steps,errors},null,2));await browser.close();}
