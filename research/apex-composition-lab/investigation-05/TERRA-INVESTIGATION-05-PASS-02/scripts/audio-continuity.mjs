import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
try{
 await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peak(finalMeter)>.005,{},{timeout:20000});
 await p.evaluate(()=>{
  window.p2audio={chunks:[],edits:[]};
  const tap=ctx.createScriptProcessor(1024,1,1);
  tap.onaudioprocess=e=>{
   const data=e.inputBuffer.getChannelData(0);let sum=0,peak=0;
   for(const v of data){sum+=v*v;peak=Math.max(peak,Math.abs(v))}
   window.p2audio.chunks.push({at:e.playbackTime,rms:Math.sqrt(sum/data.length),peak,wall:performance.now()});
  };
  finalMeter.connect(tap);tap.connect(ctx.destination);
  window.p2audio.tap=tap;
 });
 await p.waitForTimeout(1200);
 for(let i=0;i<4;i++){
  const start=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime}));
  await p.locator('#add').click();await p.locator('[data-choice="constantRatio-"]').click();
  await p.locator('#undo').click();
  const end=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime}));
  out.steps.push({start,end});
  await p.waitForTimeout(650);
 }
 await p.waitForTimeout(1200);
 out.capture=await p.evaluate(()=>{p2audio.tap.disconnect();return {sampleRate:ctx.sampleRate,chunks:p2audio.chunks,running,context:ctx.state}});
}catch(e){out.error=e.message}
finally{write('evidence/audio-continuity.json',JSON.stringify(out,null,2));await browser.close()}
