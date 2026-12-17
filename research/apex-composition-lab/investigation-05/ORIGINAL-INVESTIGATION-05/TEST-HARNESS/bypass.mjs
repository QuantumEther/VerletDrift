import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(),out={snapshots:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const file='EXAMPLE-PROJECTS/vehicle-control-three-register.json';
const snap=async(label)=>out.snapshots.push(await p.evaluate(label=>({label,mode:vehicle.mode,rpm:vehicle.rpm,drive:{...drive},running,ctx:ctx?.state,
 reads:g.nodes.filter(n=>['firing','map','pressureCurve','reedSample','transpose'].includes(n.k)).map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null,peak:peaks.get(n.id)??null,gain:n.k==='reedSample'?from42(n,'Gain',n.p.gain):null})),
 master:typeof finalMeter!=='undefined'?levelDB(peak(finalMeter)):null}),label));
try{
 await p.locator('#file').setInputFiles(file);
 await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peaks.get(first('reedSample').id)!==undefined,{},{timeout:20000});
 const map=p.locator('.node').filter({hasText:'Map Range'}).first();
 await map.locator('.title').click();
 const low=p.locator('input[type=number][data-field=lo]');
 await low.fill('220');await low.press('Tab');
 await p.waitForFunction(()=>values.get(first('map').id)===220&&peaks.get('n4')>0);
 await snap('audible mapped branch before bypass');
 await p.locator('#bypass').selectOption('on');
 await p.waitForFunction(()=>values.get('n4')===undefined&&peaks.get('n4')<.00001);
 await snap('bypass silences connected reed');
 await p.screenshot({path:'EVIDENCE/map-bypass.png'});
 await p.locator('#bypass').selectOption('off');
 await p.waitForFunction(()=>values.get('n4')===220&&peaks.get('n4')>0);
 await snap('restoring process revives branch');
}catch(e){out.error=e.message;}
finally{write('EVIDENCE/bypass.json',JSON.stringify(out,null,2));await browser.close();}
