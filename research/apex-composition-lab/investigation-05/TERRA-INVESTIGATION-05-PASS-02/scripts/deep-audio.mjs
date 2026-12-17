import {browser,fresh} from './common.mjs';
import {writeFileSync as write, readFileSync} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.setDefaultTimeout(25000);p.on('pageerror',e=>out.errors.push(e.message));
try{
 const original=JSON.parse(readFileSync('projects/reconvergent-11.json','utf8'));
 const project=await p.evaluate(project=>{
  let osc=node('osc','tone',{hz:220,level:.25}),output=node('out','final');
  osc.x=2000;output.x=2300;project.graph.nodes.push(osc,output);project.graph.links.push(link('tone','final','In'));compile(project.graph);return project;
 },original);
 write('projects/reconvergent-audio.json',JSON.stringify(project));
 await p.locator('#file').setInputFiles('projects/reconvergent-audio.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>running&&peak(finalMeter)>.001);
 await p.evaluate(async()=>{
  window.qa={data:[]};
  const source=`class QAProbe extends AudioWorkletProcessor {process(inputs){const a=inputs[0]?.[0];let s=0;if(a)for(const v of a)s+=v*v;this.port.postMessage({frame:currentFrame,rms:a?Math.sqrt(s/a.length):0});return true}}registerProcessor('deep-probe',QAProbe)`;
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
  const tap=new AudioWorkletNode(ctx,'deep-probe');tap.port.onmessage=e=>qa.data.push({...e.data,received:performance.now()});
  const zero=ctx.createGain();zero.gain.value=0;finalMeter.connect(tap);tap.connect(zero);zero.connect(ctx.destination);
  qa.tap=tap;qa.zero=zero;
 });
 await p.waitForTimeout(1000);
 await p.locator('#add').click();
 const start=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime}));
 await p.locator('[data-choice="constantRatio-"]').click();
 const end=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime,running,context:ctx.state}));
 out.steps.push({label:'add unrelated control',start,end});
 await p.waitForTimeout(1200);
 out.capture=await p.evaluate(()=>{qa.tap.disconnect();qa.zero.disconnect();return {data:qa.data,sampleRate:ctx.sampleRate}});
}catch(e){out.error=e.message}
finally{write('evidence/deep-audio.json',JSON.stringify(out,null,2));await browser.close()}
