'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const run=require('./browser.cjs');
const write=(file,value)=>fs.writeFileSync(__dirname+'/'+file,JSON.stringify(value)+'\n');
const load=file=>fs.readFileSync(__dirname+'/'+file,'utf8');

function checkBatch([start,stop,successor]){
  const {nodes,outputs,inputs}=matrixFixture;
  const {scene,restore}=matrixTools;
  const results=[];
  function verifyBlip(a,b,source,destination){
    const eligible=b.accepted.includes(a.accepted[0]);
    const data={version:1,name:'Audit',nodes:[{...source.config,id:'out'},{...destination.config,id:'in',links:{[b.key]:'out'}}]};
    try{
      const prepared=ApexBlip.compile(data);
      const restored=ApexBlip.compile(JSON.parse(JSON.stringify(data)));
      return {quantity:eligible?'exact':'class',accepted:true,eligible,saved:Boolean(restored&&prepared),method:'blip'};
    }catch(e){return {quantity:'class',accepted:false,eligible,error:e.message,method:'blip'};}
  }
  function verify(a,b){
    const source=nodes[a.node],destination=nodes[b.node];
    if(source.engine==='Blip'||destination.engine==='Blip'){
      if(source.engine!==destination.engine)return null;
      const blip=verifyBlip(a,b,source,destination);
      return successor?blip.eligible:blip;
    }
    scene(a,b);
    const s=a.endpoint,t=b.endpoint,p=b.key;
    const error=canvasProbe.eligible(s,t,p);
    if(successor)return !error;
    const {compatibility:quantity,potential}=ApexQuantities.classify(a,b);
    const row={quantity,eligible:!error,accepted:false,saved:false};
    if(potential)row.saturation=true;
    if(error)row.error=error;
    try{
      const studio=qa.studio.isCustom(s,t);
      const draft=studio?studioProbe.draft(s,t,p):canvasProbe.plan(s,t,p);
      const compile=studio?patch=>qa.studio.prepare(patch).data.links:patch=>qa.wirePrepareGraph(patch).routes;
      const edges=compile(draft);
      row.accepted=true;
      row.method=edges.length===2?draft.nodes.at(-1).kind:
        !studio&&destination.config?.kind==='rate'&&draft.nodes.at(-1).inputUnit!==destination.config.inputUnit?'inferred rate':
        edges[0].binding?.kind??'native';
      const copy=compile(JSON.parse(JSON.stringify(draft)));
      row.saved=copy.length===edges.length&&copy.some(e=>e.source===s)&&copy.some(e=>e.target===t);
    }catch(e){
      if(row.error&&row.error!==e.message)row.compileError=e.message;
      else row.error=e.message;
    }
    return row;
  }
  try{
    qa.WIRE19.routes=[];
    for(const a of outputs.slice(start,stop)){
      for(const b of inputs)results.push(verify(a,b));
    }
  }finally{restore();}
  return results;
}
function classify(row,origin,target){
  if(row.accepted!==row.eligible||row.accepted&&!row.saved)return 'U';
  if(row.accepted){
    if(['map','units'].includes(row.method))return 'C';
    if(row.method==='unit')return 'B';
    if(row.method==='inferred rate')return 'D';
    if(row.quantity==='class')return 'G';
    return 'A';
  }
  if(row.quantity==='class'||origin.host&&origin.host===target.host)return 'H';
  if(row.quantity==='unknown')return 'U';
  if(origin.engine==='Studio'&&target.engine==='WIRE19')return ['exact','convertible','magnitude'].includes(row.quantity)?'E':'H';
  if(row.quantity==='exact'||row.quantity==='convertible')return 'U';
  return 'H';
}

const successor=process.argv.includes('--successor');
run(successor?'08':'07',async frame=>{
  let inventory;
  if(successor){
    const current=await frame.evaluate(()=>{
      document.querySelector('#wireToolbarAdd').click();
      const menu=Array.from(document.querySelector('#wireQuickResults').options,o=>[o.value,o.textContent]);
      document.querySelector('#wireQuickCancel').click();
      return menu;
    });
    write('menu-08.json',current);
    inventory=JSON.parse(load('inventory.json'));
    await frame.evaluate(data=>window.legacyMenu=data.menu,inventory);
  }
  const script=load('inventory.js');
  await frame.evaluate(successor?script.replace(/const menu=Array.from.*?;/,'const menu=window.legacyMenu;'):script);
  const candidate=await frame.evaluate(()=>matrixFixture);
  if(successor){
    for(const key of ['inputs','outputs']){
      assert.deepEqual(candidate[key].map(p=>p.id),inventory[key].map(p=>p.id));
    }
  }
  inventory=candidate;
  const {nodes,inputs,outputs}=inventory;
  if(!successor)write('inventory.json',inventory);
  const base=successor?JSON.parse(load('matrix.json')):null;
  const records=[],keys=new Map(),cells=[],counts={},diffs=[];
  let total=0;
  console.log(nodes.length,outputs.length,inputs.length);
  for(let i=0;i<outputs.length;i+=8){
    const rows=await frame.evaluate(checkBatch,[i,i+8,successor]);
    for(const [offset,row] of rows.entries()){
      const idx=i*inputs.length+offset;
      if(row===null){cells.push(-1);continue;}
      const a=outputs[Math.floor(idx/inputs.length)],b=inputs[idx%inputs.length];
      if(successor){
        const previous=base.records[base.cells[idx]];
        if(previous.eligible!==row)diffs.push([idx,row]);
        continue;
      }
      row.grade=classify(row,nodes[a.node],nodes[b.node]);
      const signature=JSON.stringify(row);
      if(!keys.has(signature)){
        keys.set(signature,records.length);
        records.push(row);
      }
      counts[row.grade]=(counts[row.grade]??0)+1;
      cells.push(keys.get(signature));
      total++;
    }
    await new Promise(resolve=>setTimeout(resolve,46));
  }
  if(successor){
    console.log(diffs.length,'eligibility changes');
    write('successor.json',diffs);
    return;
  }
  assert.equal(cells.length,inputs.length*outputs.length);
  console.log({total,counts,records:records.length});
  write('matrix.json',{total,counts,records,cells});
}).catch(error=>{console.error(error);process.exitCode=1;});
