'use strict';
const fs = require('node:fs');
const path = require('node:path');
const operation = require('../../stage-07/operations.cjs');
const q = globalThis.ApexQuantities;
const nodes=[], links=[], positions={};
const add = (short,raw,x,y) => {
  const id='e3-'+short;
  const plan=operation.compile(raw);
  nodes.push({id,kind:'foundation',title:short.replaceAll('-',' '),params:{operation:plan.config},muted:false});
  positions[id]=[x,y];
  return {id,plan};
};
const connect = (source,target,port) => {
  links.push({source:source.id,target:target.id,port,binding:q.author(source.plan.output,target.plan.inputs[port])});
};
const hertz={unit:'Hz',quantity:'Frequency'}, cents={unit:'cents',quantity:'Pitch interval'};
const fixed=add('fixed-tonic',{op:'constant',constant:{...hertz,value:220}},0,0);
const tracked=add('two-cylinder-tracked-tonic',{op:'mapRange',
  ports:{a:{unit:'rpm',quantity:'Rotational speed'},low:hertz},defaults:{a:1800,fromHigh:6000,high:100},clamp:false},0,220);
const floor=add('tonic-floor',{op:'maximum',ports:{a:hertz},defaults:{b:10}},200,220);
connect(tracked,floor,'a');
const root=add('fixed-or-tracked',{op:'select',ports:{yes:hertz},defaults:{condition:true}},435,0);
connect(fixed,root,'yes');
connect(floor,root,'no');
const register=add('register-factor',{op:'power',defaults:{a:2,b:0}},220,450);
const tonic=add('registered-tonic',{op:'multiply',ports:{a:hertz}},660,0);
connect(root,tonic,'a');
connect(register,tonic,'b');
const offsets=[0,117,471,690];
offsets.forEach((c,index)=>{
  const y=index*160;
  const ratio=add('degree-'+index+'-ratio',{op:'centsToRatio',ports:{a:cents},defaults:{a:c}},660,y+205);
  const pitch=add('voice-'+index+'-hz',{op:'multiply',ports:{a:hertz,b:{unit:'factor',quantity:'Frequency ratio'}}},990,y);
  connect(tonic,pitch,'a');
  connect(ratio,pitch,'b');
});
const graph={version:6,name:'Maqam pitch targets · isolated controls',nodes,links,positions,collapsed:[],groups:[],banks:[]};
fs.writeFileSync(path.join(__dirname,'maqam-pitch-studio.json'),JSON.stringify(graph,null,2)+'\n');
