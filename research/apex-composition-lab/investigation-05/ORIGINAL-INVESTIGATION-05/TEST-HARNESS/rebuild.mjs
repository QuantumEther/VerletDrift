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
 const ids={};
 const parts=[
  ['rpm','rpm'],['ignition','ignition'],['firing','firing'],['transpose','transpose'],['octave','octave'],
  ['noteleft','noteMode'],['noteright','noteMode'],['tuneleft','transpose'],['tuneright','transpose'],
  ['throttle','throttle'],['pressure','pressureCurve'],['primary','ratioProduct'],
  ['leftbank','roots'],['rightbank','roots'],['fill','reedFill'],['highgain','ratioProduct'],
  ['low','reedSample'],['high','reedSample'],['sum','mix'],['cabin','cabin'],
  ['motor','motor'],['finalMix','mix'],['out','out']
 ];
 async function field(name,value){
  const el=p.locator('input[type=number][data-field="'+name+'"]');
  await el.fill(String(value));await el.press('Tab');
  steps.push({action:'local parameter',name,value});
 }
 for(const [role,kind] of parts){
  ids[role]=await add(kind);
  if(['rightbank','high'].includes(role)){await p.locator('#profile42').selectOption('extension');steps.push({action:'extension profile',role});}
  if(role==='primary')await field('gain',.35);
  if(role==='sum'){await field('a',1);await field('b',1);}
 }
 const connections=[
 ['rpm','firing','RPM'],['ignition','firing','Enable'],['firing','transpose','Pitch'],['transpose','octave','Pitch'],
 ['octave','noteleft','Pitch'],['octave','noteright','Pitch','unfolded'],
 ['noteleft','tuneleft','Pitch'],['noteright','tuneright','Pitch'],['tuneleft','low','Pitch'],['tuneright','high','Pitch'],
 ['throttle','pressure','Input'],['pressure','primary','A'],['primary','low','Gain'],['highgain','high','Gain'],
 ['leftbank','low','Bank'],['rightbank','high','Bank'],['leftbank','fill','Bank'],['tuneright','fill','Pitch'],
 ['primary','highgain','A'],['fill','highgain','B'],['low','sum','A'],['high','sum','B'],['sum','cabin','In'],
 ['rpm','motor','RPM'],['cabin','finalMix','A'],['motor','finalMix','B'],['finalMix','out','In']
 ];
 for(const [a,b,port,output] of connections)await wire(ids[a],ids[b],port,output);
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>0.001,{},{timeout:25000});
 steps.push({action:'from-scratch live',reading:await p.evaluate(()=>({mode:vehicle.mode,nodes:g.nodes.length,links:g.links.length,
  master:levelDB(peak(finalMeter)),branches:g.nodes.filter(n=>n.k==='reedSample').map(n=>({hz:values.get(n.id),gain:from42(n,'Gain',n.p.gain),peak:peaks.get(n.id)}))}))});
 await save('default-signal-flow-rebuild');
}catch(e){steps.push({error:e.message});console.log(e.message);await p.screenshot({path:'EVIDENCE/construction-last.png'});}
finally{write('EVIDENCE/rebuild.json',JSON.stringify({steps,errors},null,2));await browser.close();}
