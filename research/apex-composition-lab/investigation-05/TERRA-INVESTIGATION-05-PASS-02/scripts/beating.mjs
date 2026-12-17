import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],samples:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
const add=async kind=>{await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();return p.evaluate(k=>g.nodes.findLast(n=>n.k===k).id,kind)};
const connect=async(a,b,inlet)=>{for(const [id,pin] of [[a,'out'],[b,inlet]])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space')};
const num=async(k,value)=>{const a=p.locator('input[type=number][data-field="'+k+'"]');await a.fill(String(value));await a.press('Tab')};
const sample=async()=>p.evaluate(()=>{
 const m=finalMeter,b=new Float32Array(m.fftSize);m.getFloatTimeDomainData(b);
 return {t:performance.now(),rms:Math.sqrt(b.reduce((s,v)=>s+v*v,0)/b.length),running,context:ctx.state};
});
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const a=await add('osc');await num('hz',220);await num('level',.25);
 const b=await add('osc');await num('hz',221);await num('level',.25);
 const mix=await add('mix');await num('a',.6);await num('b',.6);
 const gain=await add('gain');await num('gain',.4);
 const output=await add('out');
 await connect(a,mix,'A');await connect(b,mix,'B');await connect(mix,gain,'In');await connect(gain,output,'In');
 out.steps.push({label:'created',graph:await p.evaluate(()=>structuredClone(g))});
 await p.getByRole('button',{name:'Play notes',exact:true}).click();await p.waitForFunction(()=>running&&peak(finalMeter)>.001);
 for(let i=0;i<100;i++){out.samples.push(await sample());await p.waitForTimeout(50)}
 await p.locator('#save').click();let dl=p.waitForEvent('download');await p.locator('#download').click();
 await (await dl).saveAs('projects/beating-oscillators.json');
 await p.locator('#file').setInputFiles('projects/beating-oscillators.json');await p.locator('#replace').click();
 out.steps.push({label:'reopened',graph:await p.evaluate(()=>structuredClone(g)),running:await p.evaluate(()=>running)});
}catch(e){out.error=e.message}
finally{write('evidence/beating.json',JSON.stringify(out,null,2));await browser.close()}
