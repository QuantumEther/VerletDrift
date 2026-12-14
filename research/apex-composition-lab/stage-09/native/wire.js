function wireSlew(prior,goal,ms,dt){
 return ms&&prior!==undefined?prior+(goal-prior)*(1-Math.exp(-dt*1000/ms)):goal;
}
function wireMapValue(n,value){
 return n.toLow+clamp((value-n.fromLow)/(n.fromHigh-n.fromLow),0,1)*(n.toHigh-n.toLow);
}
function wireEvaluateNode(node,links,dt,values=WIRE19.values){
 if(node.kind==='temporal')return wireTemporalStep(node,links,dt,values);
 if(node.kind==='foundation')return wireEvaluateFoundation(node,links,values);
 const inputs=new Map(),terms=[];
 for(const link of links){
  const raw=values.get(link.source);
  if(link.muted||raw===undefined)continue;
  const value=link.scale===undefined?raw:raw*link.scale;
  if(link.port==='terms')terms.push(value);else inputs.set(link.port,value);
 }
 const a=inputs.get('a')??node.a,b=inputs.get('b')??node.b,signal=inputs.get('in');
 node.inputs=inputs;node.terms=terms;
 let result;
 switch(node.kind){
  case 'typedRate':
   if(node.sampleMode!==STATE.mode){
    node.sampleMode=STATE.mode;
    node.previous=node.output=node.sampleElapsed=node.sampleStatus=undefined;
   }
   return window.ApexQuantities.sampleDerivative(node,node.muted?undefined:signal,dt);
  case 'magnitude':
   node.output=Number.isFinite(signal)?signal:undefined;
   return node.output;
  case 'constant':result=node.value;break;
  case 'rate':{
   if(signal===undefined){
    node.previous=undefined;node.rate=undefined;node.output=undefined;return undefined;
   }
   if(node.previous===undefined||dt>.25){
    node.previous=signal;node.rate=0;
   }else if(dt>0){
    const speed=(signal-node.previous)/dt;
    node.previous=signal;node.rate=wireSlew(node.rate,speed,node.slew,dt);
   }
   result=node.mode==='magnitude'?Math.abs(node.rate):node.rate;
   break;
  }
  case 'map':
   if(signal===undefined){node.output=undefined;return undefined}
   result=wireMapValue(node,signal);break;
  case 'units':result=node.low+clamp(signal??0,0,1)*(node.high-node.low);break;
  case 'subtract':result=a-b;break;
  case 'multiply':result=a*b;break;
  case 'multiplyAdd':result=a*b+(inputs.get('c')??node.c);break;
  case 'divide':result=b===0?0:a/b;break;
  case 'sum':result=wireCombine('sum',terms);break;
  case 'shape':
   if(signal===undefined){node.output=undefined;node.gate=false;return undefined}
   result=wireSlew(node.output,wireShape(signal,node)*node.depth,node.slew,dt);break;
  case 'smooth':{
   const prior=node.output??0,goal=signal??0;
   result=wireSlew(prior,goal,Math.abs(goal)>Math.abs(prior)?node.attack:node.release,dt);break;
  }
  case 'legacy':{
   const goal=wireCombine(node.rule,terms),prior=node.envelope??0;
   node.envelope=wireSlew(prior,goal,goal>prior?node.attack:node.release,dt);
   result=wireManual(node.control)+node.envelope;break;
  }
 }
 node.output=Number.isFinite(result)?result:0;
 return node.output;
}
