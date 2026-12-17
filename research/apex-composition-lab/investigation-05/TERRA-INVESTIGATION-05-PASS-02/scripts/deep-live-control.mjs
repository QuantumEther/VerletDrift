import {browser,fresh} from './common.mjs';
import {writeFileSync as write,readFileSync} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.setDefaultTimeout(25000);p.on('pageerror',e=>out.errors.push(e.message));
try{
 const original=JSON.parse(readFileSync('projects/reconvergent-11.json','utf8'));
 const project=await p.evaluate(extra=>{
  const project=pack(), names=new Map(extra.graph.nodes.map(n=>[n.id,'zz'+n.id]));
  for(const n of extra.graph.nodes)project.graph.nodes.push({...n,id:names.get(n.id),x:n.x+3000});
  for(const l of extra.graph.links)project.graph.links.push({...l,a:names.get(l.a),b:names.get(l.b)});
  compile(project.graph);return project;
 },original);
 write('projects/default-with-reconvergence.json',JSON.stringify(project));
 await p.locator('#file').setInputFiles('projects/default-with-reconvergence.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Start engine',exact:true}).click();
 await p.waitForFunction(()=>vehicle.mode==='running'&&peak(finalMeter)>.001,{},{timeout:20000});
 await p.evaluate(()=>{
  window.qaControl=[];window.qaCompute=compute;
  compute=function(...args){const result=qaCompute(...args);qaControl.push({time:performance.now(),at:ctx.currentTime,rpm:vehicle.rpm,pitch:values.get('fire')??null});return result};
 });
 await p.keyboard.press('1');await p.keyboard.down('w');await p.waitForTimeout(500);
 await p.locator('#add').click();
 const start=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime,rpm:vehicle.rpm,pitch:values.get('fire')}));
 await p.locator('[data-choice="constantRatio-"]').click();
 const end=await p.evaluate(()=>({wall:performance.now(),at:ctx.currentTime,rpm:vehicle.rpm,pitch:values.get('fire'),running}));
 await p.keyboard.up('w');await p.waitForTimeout(600);
 out.steps.push({label:'add unrelated control while accelerating',start,end});
 out.records=await p.evaluate(()=>qaControl);
}catch(e){out.error=e.message}
finally{write('evidence/deep-live-control.json',JSON.stringify(out,null,2));await browser.close()}
