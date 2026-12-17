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
 await snap('notes on, vehicle stopped');
 // Select the map card by its visible title and choose the documented bypass option.
 const map=p.locator('.node').filter({hasText:'Map Range'}).first();
 await map.locator('.title').click();
 await p.locator('#bypass').selectOption('on');
 await p.waitForTimeout(1200);
 await snap('map bypass selected');
 await p.screenshot({path:'EVIDENCE/map-bypass.png'});
 await p.locator('#bypass').selectOption('off');
 await p.waitForTimeout(1200);
 await snap('map process restored');
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running',{},{timeout:25000});
 await snap('engine idle');
 await p.keyboard.press('1');await p.keyboard.down('w');
 for(let i=1;i<=3;i++){await p.waitForTimeout(1300);await snap('gear 1 and throttle '+i);}
 await p.keyboard.up('w');
 await p.getByRole('button',{name:'Stop all',exact:true}).click();
 await snap('stop all');
}catch(e){out.error=e.message;}
finally{write('EVIDENCE/runtime.json',JSON.stringify(out,null,2));await browser.close();}
