import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={samples:[],errors:[],operations:[]};
p.on('pageerror',e=>out.errors.push(e.message));
try{
 await p.locator('#file').setInputFiles('projects/beating-oscillators.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peak(finalMeter)>.001);
 for(let i=0;i<32;i++){
  const sample=await p.evaluate(()=>{const meter=finalMeter,b=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(b);
   return {wall:performance.now(),audio:ctx.currentTime,context:ctx.state,running,
    rms:Math.sqrt(b.reduce((sum,v)=>sum+v*v,0)/b.length),clip:Math.max(...b.map(Math.abs)),
    rack:rack.size,nodes:g.nodes.length,links:g.links.length,
    heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null}});
  out.samples.push(sample);
  if(i===5||i===15||i===25){
   await p.locator('#add').click();await p.locator('[data-choice="constantRatio-"]').click();
   await p.locator('#undo').click();await p.locator('#redo').click();await p.locator('#undo').click();
   out.operations.push({i,completed:true});
  }
  await p.waitForTimeout(1000);
 }
}catch(e){out.error=e.message}
finally{write('evidence/long-session.json',JSON.stringify(out,null,2));await browser.close()}
