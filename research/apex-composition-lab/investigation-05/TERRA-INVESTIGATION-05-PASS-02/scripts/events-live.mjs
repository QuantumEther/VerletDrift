import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const add=async kind=>{await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();return p.evaluate(k=>g.nodes.findLast(n=>n.k===k).id,kind)};
const connect=async(a,b,inlet)=>{for(const [id,pin] of [[a,'out'],[b,inlet]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space')};
const num=async(k,value)=>{const a=p.locator('input[type=number][data-field="'+k+'"]');await a.fill(String(value));await a.press('Tab')};
const take=async label=>out.steps.push(await p.evaluate(label=>({label,running,pulseCount,values:g.nodes.map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null})),master:peak(finalMeter),now:performance.now()}),label));
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const a=await add('constantRatio');await num('value',0);
 const b=await add('rate'),c=await add('edge'),v=await add('voice'),output=await add('out');
 await connect(a,b,'Input');await connect(b,c,'Rate');await connect(c,v,'Strike');await connect(v,output,'In');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForTimeout(1000);await take('primed zero');
 await p.evaluate(id=>showDriveNode(id),a);
 await num('value',1);await take('first rise');await p.waitForTimeout(70);await take('70ms after rise');
 await p.waitForTimeout(600);await take('held high');
 await num('value',0);await take('release');await p.waitForTimeout(400);
 await num('value',1);await take('second rise');await p.waitForTimeout(80);await take('80ms after second rise');
 await p.locator('#undo').click();await take('undo second rise');await p.locator('#redo').click();await take('redo second rise');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/threshold-gesture.json');
}catch(e){out.error=e.message}
finally{write('evidence/events-live.json',JSON.stringify(out,null,2));await browser.close()}
