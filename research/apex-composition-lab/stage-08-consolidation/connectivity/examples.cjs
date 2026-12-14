'use strict';
// Summarize compiler witnesses. This makes no claim that a silent, disconnected
// processor produces sound, or that a path through two ports is valid together.
const {nodes,outputs,inputs}=require('./inventory.json');
const {records,cells}=require('./matrix.json');
const changes=new Map(require('./successor.json'));
const fs=require('node:fs');
const stats=nodes.map((n,i)=>({
  id:n.id,
  inputs:inputs.filter(p=>p.node===i).map(p=>p.key),
  outputs:outputs.filter(p=>p.node===i).map(p=>p.key),
  inbound:0,outbound:0,eligibleIn08:0,eligibleOut08:0,
  examples:{}
}));
const witnessed=new Set();
const totals={};
const prefer={A:1,B:2,D:3,C:4};
function remember(stat,key,grade,draft,priority){
  if(stat.examples[key]?.priority<=priority)return;
  stat.examples[key]={grade,draft,priority};
}
for(const [i,key] of cells.entries()){
  if(key<0)continue;
  const row=records[key];
  const a=outputs[Math.floor(i/inputs.length)],b=inputs[i%inputs.length];
  const src=stats[a.node],dst=stats[b.node];
  const scope=nodes[a.node].engine+' → '+nodes[b.node].engine;
  const tally=totals[scope]??={pairs:0,eligible:0,savedDraft:0,eligible08:0,newOptions:0,removedOptions:0,raw:0};
  tally.pairs++;
  if(row.eligible)tally.eligible++;
  if(row.method==='raw')tally.raw++;
  if(changes.has(i))tally[changes.get(i)?'newOptions':'removedOptions']++;
  if(changes.get(i)??row.eligible){
    tally.eligible08++;
    src.eligibleOut08++;
    dst.eligibleIn08++;
  }
  if(!row.saved)continue;
  tally.savedDraft++;
  src.outbound++;
  dst.inbound++;
  witnessed.add(a.id);witnessed.add(b.id);
  const priority=(prefer[row.grade]||5)+(row.method==='raw'?5:0)+(a.node===b.node?20:0)+(row.saturation?3:0);
  const draft={source:src.id,target:dst.id,input:b.key,method:row.method,cell:i};
  remember(src,'out',row.grade,draft,priority);
  remember(dst,'in/'+b.key,row.grade,draft,priority);
}
const stranded=[...inputs,...outputs].filter(p=>!witnessed.has(p.id)).map(p=>p.id);
const isolated=stats.filter(n=>!n.inbound&&!n.outbound).map(n=>n.id);
const summary={totals,stranded,isolated,stats};
fs.writeFileSync(__dirname+'/examples.json',JSON.stringify(summary)+'\n');
console.log({totals,stranded:stranded.length,isolated});
console.log(stranded.slice(0,30));
