import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const all=[];
for(let pass=0;pass<2;pass++){
 const p=await fresh(), out={pass,steps:[],errors:[]};
 p.on('pageerror',e=>out.errors.push(e.message));
 const take=async label=>out.steps.push(await p.evaluate(label=>({label,slip:first('slipTest').p.slip,
  magnitude:values.get(first('absoluteSlip').id),map:values.get(first('map').id),mapParams:structuredClone(first('map').p),
  gain:values.get(first('gain').id),rms:(()=>{let b=new Float32Array(finalMeter.fftSize);finalMeter.getFloatTimeDomainData(b);return Math.sqrt(b.reduce((s,v)=>s+v*v,0)/b.length)})()}),label));
 const field=async(key,value)=>{let e=p.locator('input[type=number][data-field="'+key+'"]');await e.fill(String(value));await e.press('Tab')};
 try{
  await p.locator('#file').setInputFiles('projects/slip-expression.json');await p.locator('#replace').click();
  await p.getByRole('button',{name:'Play notes',exact:true}).click();
  const ids=await p.evaluate(()=>({slip:first('slipTest').id,map:first('map').id}));
  await p.evaluate(id=>showDriveNode(id),ids.slip);await field('slip',0);await p.waitForTimeout(500);await take('default zero');
  await p.evaluate(id=>showDriveNode(id),ids.map);
  out.suggestion=await p.locator('#inside').innerText();
  await p.locator('#fitInput').click();await p.waitForTimeout(500);await take('fit zero');
  await field('min',0);await p.waitForTimeout(500);await take('manual zero');
  await p.evaluate(id=>showDriveNode(id),ids.slip);await field('slip',.5);await p.waitForTimeout(500);await take('manual half');
  await field('slip',-.5);await p.waitForTimeout(500);await take('manual negative half');
  if(pass===0){await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
   await (await dl).saveAs('projects/slip-expression-corrected.json');await p.locator('#file').setInputFiles('projects/slip-expression-corrected.json');
   await p.locator('#replace').click();await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForTimeout(500);await take('reopen corrected')}
 }catch(e){out.error=e.message}
 all.push(out);await p.close();
}
write('evidence/slip-fit-control.json',JSON.stringify(all,null,2));await browser.close();
