import {browser,fresh} from './common.mjs';
import {writeFileSync as write} from 'node:fs';
const p=await fresh(), out=[];
try{
 for(const seed of [1705,777,202609,43041]){
  await p.locator('#file').setInputFiles('/workspace/Investigation05/EXAMPLE-PROJECTS/two-register-tuned.json');await p.locator('#replace').click();
  out.push(await p.evaluate(seed=>{
   let r=seed, counter=0;
   const rand=n=>((r=(Math.imul(r,1664525)+1013904223)>>>0)>>>8)%n;
   const report={seed,attempted:0,applied:0,rejected:0,undone:0,redone:0,roundtrips:0,violations:[],operations:{}};
   const snapshotG=()=>JSON.stringify(g);
   const audit=(i,operation)=>{
    try{
     const p=compile(g),destinations=new Set();
     for(const l of g.links){
      const k=l.b+'/'+l.i;
      if(destinations.has(k))throw Error('duplicate destination');
      destinations.add(k);
      if(p.order.findIndex(n=>n.id===l.a)>=p.order.findIndex(n=>n.id===l.b))throw Error('invalid evaluation order');
     }
    }catch(e){report.violations.push({i,operation,error:e.message})}
   };
   for(let i=0;i<120;i++){
    const op=rand(7),before=snapshotG();report.attempted++;
    let ok=false;
    if(op<3){
     const n=g.nodes.filter(n=>n.k==='constantHz'||n.k==='transpose'||n.k==='reedSample')[rand(4)];
     if(n){let key=n.k==='constantHz'?'hz':n.k==='transpose'?'interval':'gain';
      let v=key==='hz'?100+rand(900):key==='interval'?-1200+rand(2401):rand(101)/100;
      ok=change(()=>{by(n.id).p[key]=v});
     }
    }else if(op===3){
     let sources=g.nodes.filter(n=>['constantHz','transpose','reedSample','osc'].includes(n.k));
     let targets=g.nodes.filter(n=>['transpose','reedSample','out','mix'].includes(n.k));
     let a=sources[rand(sources.length)],b=targets[rand(targets.length)];
     if(a&&b){let port=Object.keys(ins(b))[rand(Object.keys(ins(b)).length)];
      const result=candidate42(()=>wireCandidate42(a.id,b.id,port,'out'));
      if(!result.error)ok=applyCandidate42(result);
     }
    }else if(op===4){
     const n=node('constantRatio',newid(),{value:rand(100)/100});
     ok=change(()=>{g.nodes.push(n)});
    }else if(op===5){
     const n=g.nodes.filter(n=>n.k==='constantRatio').at(-1);
     if(n)ok=change(()=>removeNodes([n.id]));
    }else{
     const packed=JSON.stringify(pack()),parsed=JSON.parse(packed);
     try{compile(parsed.graph);report.roundtrips++}catch(e){report.violations.push({i,operation:'pack',error:e.message})}
    }
    const label=['parameter','parameter','parameter','wire','add','remove','pack'][op];
    report.operations[label]=(report.operations[label]||0)+1;
    if(ok){
     report.applied++;const after=snapshotG();
     if(after!==before && rand(3)===0){
      undo();report.undone++;
      if(snapshotG()!==before)report.violations.push({i,operation:label,error:'undo differs'});
      undo(true);report.redone++;
      if(snapshotG()!==after)report.violations.push({i,operation:label,error:'redo differs'});
     }
    } else if(op!==6){report.rejected++; if(snapshotG()!==before)report.violations.push({i,operation:label,error:'failed edit changed graph'})}
    audit(i,label);
   }
   return report;
  },seed));
 }
}catch(e){out.push({error:e.message})}
finally{write('evidence/sequence.json',JSON.stringify(out,null,2));await browser.close()}
