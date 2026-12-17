import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const add=async kind=>{await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();return p.evaluate(k=>g.nodes.findLast(n=>n.k===k).id,kind)};
const connect=async(a,b,inlet)=>{for(const [id,pin] of [[a,'out'],[b,inlet]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space')};
const field=async(k,value)=>{const a=p.locator('input[type=number][data-field="'+k+'"]');await a.fill(String(value));await a.press('Tab')};
const take=async label=>out.steps.push(await p.evaluate(label=>({label,values:g.nodes.map(n=>({id:n.id,kind:n.k,value:values.get(n.id)??null,p:n.p})),links:structuredClone(g.links),master:peak(finalMeter)}),label));
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const x=await add('constantHz');await field('hz',100);
 const y=await add('constantHz');await field('hz',200);
 const a=await add('map'),b=await add('map'),sum=await add('addCents'),c=await add('map');
 const osc=await add('osc'),output=await add('out');
 await connect(x,a,'Value');await connect(y,b,'Value');await connect(a,sum,'A');await connect(b,sum,'B');
 await connect(sum,c,'Value');await connect(c,osc,'Pitch');await connect(osc,output,'In');
 for(const id of [a,b,c]){
  await p.evaluate(id=>showDriveNode(id),id);
  await field('min',id===c?16:0);await field('max',id===c?2000:1000);
  await field('lo',id===c?16:0);await field('hi',id===c?2000:1000);
 }
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForTimeout(500);await take('100 plus 200');
 await p.evaluate(id=>showDriveNode(id),x);await field('hz',300);await p.waitForTimeout(500);await take('300 plus 200');
 await field('hz',1000);await p.evaluate(id=>showDriveNode(id),y);await field('hz',1200);
 await p.waitForTimeout(500);await take('second input above its map range');
 await p.locator('#save').click();const dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/sum-via-cents.json');
}catch(e){out.error=e.message}
finally{write('evidence/sum-workaround.json',JSON.stringify(out,null,2));await browser.close()}
