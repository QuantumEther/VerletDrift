import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out={steps:[],errors:[]};
p.setDefaultTimeout(15000);p.on('pageerror',e=>out.errors.push(e.message));
try{
 const project=await p.evaluate(()=>{
  let patch=pack();
  patch.graph=graph('Capacity fixture',Array.from({length:95},(_,i)=>({...node('constantRatio','q'+i,{value:.5}),x:(i%10)*220,y:Math.floor(i/10)*190})),[]);
  compile(patch.graph);return patch;
 });
 write('projects/capacity-95.json',JSON.stringify(project));
 await p.locator('#file').setInputFiles('projects/capacity-95.json');await p.locator('#replace').click();
 out.steps.push({label:'95 nodes imported',nodes:await p.evaluate(()=>g.nodes.length)});
 await p.locator('#add').click();await p.locator('[data-choice="constantHz-"]').click();
 out.steps.push({label:'96th node added',state:await p.evaluate(()=>({nodes:g.nodes.length,history:history9.length,json:JSON.stringify(g)}))});
 await p.locator('#add').click();
 out.steps.push({label:'at limit palette',data:await p.evaluate(()=>({heading:document.querySelector('#heading').innerText,choices:document.querySelectorAll('#dialogbody [data-choice]').length,text:document.querySelector('#dialogbody').innerText}))});
 await p.locator('#close').click();
 await p.locator('#undo').click();
 out.steps.push({label:'undo',nodes:await p.evaluate(()=>g.nodes.length)});
 await p.locator('#redo').click();
 out.steps.push({label:'redo',nodes:await p.evaluate(()=>g.nodes.length)});
}catch(e){out.error=e.message}
finally{write('evidence/capacity-ui.json',JSON.stringify(out,null,2));await browser.close()}
