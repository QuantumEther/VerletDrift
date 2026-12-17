import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), measurements=[];
const snapshot=async(label)=>measurements.push(await p.evaluate(label=>{
 const measure=m=>{if(!m)return null;
  const x=new Float32Array(m.fftSize);m.getFloatTimeDomainData(x);
  const mean=x.reduce((s,v)=>s+v,0)/x.length;
  const rms=Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/x.length);
  const crossing=[];
  for(let i=1;i<x.length;i++)if(x[i-1]<mean&&x[i]>=mean)crossing.push(i-1+(mean-x[i-1])/(x[i]-x[i-1]));
  const fits=[];
  for(let lag=Math.ceil(ctx.sampleRate/600);lag<ctx.sampleRate/55;lag++){
   let dot=0,aa=0,bb=0;
   for(let i=lag;i<x.length;i++){
    const a=x[i]-mean,b=x[i-lag]-mean;dot+=a*b;aa+=a*a;bb+=b*b;
   }
   fits.push([lag,dot/Math.sqrt(aa*bb)]);
  }
  const peaks=fits.filter((q,i)=>i>0&&i<fits.length-1&&q[1]>fits[i-1][1]&&q[1]>=fits[i+1][1]);
  return {rms,peak:Math.max(...x.map(Math.abs)),crossingHz:crossing.length>1?ctx.sampleRate*(crossing.length-1)/(crossing.at(-1)-crossing[0]):null,
   firstStrongPeriod:peaks.find(q=>q[1]>.8)??null,topPeriods:peaks.sort((a,b)=>b[1]-a[1]).slice(0,4)};
 };
 return {label,context:ctx.state,sampleRate:ctx.sampleRate,master:measure(finalMeter),sources:g.nodes.filter(n=>['osc','reedSample'].includes(n.k)).map(n=>({id:n.id,kind:n.k,hz:values.get(n.id),audio:measure(rack.get(n.id)?.meter)}))};
},label));
const add=async(kind)=>{await p.locator('#add').click();await p.locator('[data-choice="'+kind+'-"]').click();return p.evaluate(k=>first(k).id,kind)};
try{
 await p.getByRole('button',{name:'Build',exact:true}).click();
 await p.getByRole('button',{name:/Start empty/}).click();await p.locator('#replace').click();
 const osc=await add('osc'),output=await add('out');
 for(const [id,pin] of [[osc,'out'],[output,'In']])await p.locator('.jack[data-id="'+id+'"][data-port="'+pin+'"]').press('Space');
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>peak(finalMeter)>.01);
 for(let i=0;i<5;i++){await p.waitForTimeout(140);await snapshot('native 220 Hz oscillator '+i);}
 await p.getByRole('button',{name:'Stop all',exact:true}).click();await p.waitForTimeout(540);await snapshot('after Stop all decay');
 await p.locator('#file').setInputFiles('EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
 await p.getByRole('button',{name:'Play notes',exact:true}).click();
 await p.waitForFunction(()=>g.nodes.filter(n=>n.k==='reedSample').every(n=>peaks.get(n.id)>.0001),{},{timeout:20000});
 for(let i=0;i<5;i++){await p.waitForTimeout(140);await snapshot('generated reeds '+i);}
}catch(e){measurements.push({error:e.message});}
finally{write('EVIDENCE/audio.json',JSON.stringify(measurements,null,2));await browser.close();}
