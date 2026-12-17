import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.on('pageerror',e=>out.errors.push(e.message));
try{
 await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peak(finalMeter)>.005,{},{timeout:20000});
 await p.evaluate(async()=>{
  window.p2work={samples:[],blocks:[]};
  const source=`class QAProbe extends AudioWorkletProcessor {
   process(inputs, outputs) {
    const data=inputs[0]?.[0]; let sum=0, peak=0;
    if(data){for(let i=0;i<data.length;i++){sum+=data[i]*data[i];peak=Math.max(peak,Math.abs(data[i]))}}
    this.port.postMessage({frame:currentFrame,n:data?.length??0,rms:data?Math.sqrt(sum/data.length):0,peak});
    return true;
   }
  } registerProcessor('qa-observer',QAProbe);`;
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
  const tap=new AudioWorkletNode(ctx,'qa-observer',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
  tap.port.onmessage=e=>p2work.samples.push({...e.data,received:performance.now()});
  const silence=ctx.createGain();silence.gain.value=0;
  finalMeter.connect(tap);tap.connect(silence);silence.connect(ctx.destination);
  const script=ctx.createScriptProcessor(1024,1,1);
  script.onaudioprocess=e=>p2work.blocks.push({at:e.playbackTime,received:performance.now()});
  finalMeter.connect(script);script.connect(silence);
  p2work.tap=tap;p2work.script=script;p2work.silence=silence;
 });
 await p.waitForTimeout(1000);
 for(let i=0;i<4;i++){
  const start=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime}));
  await p.locator('#add').click();await p.locator('[data-choice="constantRatio-"]').click();await p.locator('#undo').click();
  const end=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime}));
  out.steps.push({start,end});await p.waitForTimeout(650);
 }
 await p.waitForTimeout(1000);
 out.capture=await p.evaluate(()=>{
  p2work.tap.disconnect();p2work.script.disconnect();p2work.silence.disconnect();
  return {sampleRate:ctx.sampleRate,samples:p2work.samples,blocks:p2work.blocks,context:ctx.state};
 });
}catch(e){out.error=e.message}
finally{write('evidence/audio-worklet.json',JSON.stringify(out,null,2));await browser.close()}
