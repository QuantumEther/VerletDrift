import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const add=async kind=>{await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();return p.evaluate(k=>g.nodes.findLast(n=>n.k===k).id,kind)};
const connect=async(a,b,inlet)=>{for(const [id,pin] of [[a,'out'],[b,inlet]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space')};
const num=async(k,value)=>{const a=p.locator('input[type=number][data-field="'+k+'"]');await a.fill(String(value));await a.press('Tab')};
const take=async label=>out.steps.push(await p.evaluate(label=>{let b=new Float32Array(finalMeter.fftSize);finalMeter.getFloatTimeDomainData(b);return {label,
 vals:g.nodes.map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null,parameters:n.p})),
 rms:Math.sqrt(b.reduce((s,v)=>s+v*v,0)/b.length),running}},label));
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const slip=await add('slipTest');await num('slip',.5);
 const abs=await add('absoluteSlip');
 const map=await add('map');
 const ratio=await add('constantRatio');await num('value',.4);
 const multiply=await add('ratioProduct');
 const osc=await add('osc');await num('level',.25);
 const gain=await add('gain');
 const output=await add('out');
 await connect(slip,abs,'Input');await connect(abs,map,'Value');await connect(map,multiply,'A');await connect(ratio,multiply,'B');
 await connect(osc,gain,'In');await connect(multiply,gain,'Level');await connect(gain,output,'In');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForTimeout(800);await take('positive slip half');
 await p.evaluate(id=>showDriveNode(id),slip);await num('slip',-.5);await p.waitForTimeout(800);await take('negative slip half');
 await num('slip',1);await p.waitForTimeout(800);await take('positive slip full');
 await num('slip',0);await p.waitForTimeout(800);await take('zero slip');
 await num('slip',.5);await p.waitForTimeout(500);
 await p.locator('#save').click();let dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/slip-expression.json');
 await p.locator('#file').setInputFiles('projects/slip-expression.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForTimeout(800);await take('reopen half');
}catch(e){out.error=e.message}
finally{write('evidence/slip-expression.json',JSON.stringify(out,null,2));await browser.close()}
