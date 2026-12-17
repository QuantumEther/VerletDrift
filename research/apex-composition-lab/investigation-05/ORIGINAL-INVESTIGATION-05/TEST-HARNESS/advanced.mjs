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
 await p.locator('#file').setInputFiles('EXAMPLE-PROJECTS/vehicle-control-three-register.json');await p.locator('#replace').click();
 const ids=await p.evaluate(()=>Object.fromEntries(['firing','speed','pressureCurve','reedSample','out','throttle'].map(k=>[k,first(k).id])));
 const map=await add('map');
 await wire(ids.speed,map,'Value');
 const trans=await add('transpose');
 await wire(ids.firing,trans,'Pitch');await wire(map,trans,'Interval');await wire(trans,ids.reedSample,'Pitch');
 const gainTarget=await p.evaluate(()=>g.nodes.find(n=>n.k==='reedSample'&&n.id==='n7').id);
 await wire(ids.pressureCurve,gainTarget,'Gain');
 const summed=await p.evaluate(()=>g.links.find(l=>l.b===first('out').id).a);
 const pan=await add('pan');
 const panmap=await add('map');
 await wire(ids.throttle,panmap,'Value');await wire(panmap,pan,'Pan');
 await wire(summed,pan,'In');await wire(pan,ids.out,'In');
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running',{},{timeout:25000});
 const read=()=>p.evaluate(({map,trans,pan,ids,gainTarget})=>({rpm:vehicle.rpm,speed:drive.speed,throttle:drive.throttle,
  basePitch:values.get(ids.firing),speedInterval:values.get(map),combinedPitch:values.get(trans),
  pan:values.get(pan),constantReed:{hz:values.get(gainTarget),gain:from42(by(gainTarget),'Gain',by(gainTarget).p.gain)},peak:peak(finalMeter)}),{map,trans,pan,ids,gainTarget});
 steps.push({action:'compound relationships at idle',reading:await read()});
 await p.keyboard.press('1');await p.keyboard.down('w');
 await p.waitForFunction(()=>drive.speed>15,{},{timeout:10000});
 steps.push({action:'compound relationships moving',reading:await read()});
 await p.keyboard.up('w');
 await save('combined-controllers');
}catch(e){steps.push({error:e.message});console.log(e.message);await p.screenshot({path:'EVIDENCE/construction-last.png'});}
finally{write('EVIDENCE/advanced.json',JSON.stringify({steps,errors},null,2));await browser.close();}
