'use strict';
const fs=require('node:fs'),path=require('node:path');
const input=require('../../stage-07-phase-iii/maqam-operations.json');
const assert=require('node:assert/strict');
const {graphs}=require('../../stage-07-modularity-audit/maqam-graph.json');
for(const [name,graph] of Object.entries(graphs)){
  const counted=new Map();
  function visit(value){
    if(!value||typeof value!=='object')return;
    if(value.op)counted.set(value.op,(counted.get(value.op)??0)+1);
    Object.values(value).forEach(visit);
  }
  visit(graph);
  assert.equal(counted.size,input.rows.filter(row=>row[name]).length);
  for(const row of input.rows)assert.equal(counted.get(row.operation)??0,row[name],name+' '+row.operation);
}
const typed={
  array:'Editable Table supports homogeneous numbers and Booleans. Mixed payload objects and array construction from arbitrary scalar sockets remain incomplete.',
  at:'At implements checked zero-based access. Missing and noninteger inputs produce explicit invalid output.',
  concat:'Concatenate supports equal element types and rejects combined length over 128.',
  map:'Map supports one prepared stateless typed scalar body with auxiliary scalar inputs. Arbitrary nested closures and distinct returned records are absent.',
  nearest:'Nearest value and index support bounded typed scan and optional periodic search. Arbitrary record metrics remain isolated.',
  reverse:'Reverse supports checked collection element contracts.',
  size:'Length returns the active element count.',
  slice:'Slice supports half-open nonnegative integral bounds and clamps them to current length.',
  sum:'Sum reduces checked numeric arrays. This covers the numeric reduction. Voice allocation and list-valued payload state stay separate.'
};
const rows=input.rows.map(({operation,...row})=>({
  operation,v7Uses:row.v7,v6Uses:row.v6,phaseIII:operation==='group'?'Organizational':row.status,
  phaseIV:operation==='group'?'Organizational':typed[operation]?'Native typed collection (scoped)':row.status,
  notes:typed[operation]??row.limits
}));
const census={};
for(const key of ['v7Uses','v6Uses']){
  const used=rows.filter(r=>r[key]>0);
  const count=(phase)=>Object.fromEntries([...new Set(used.map(r=>r[phase]))].map(label=>[label,used.filter(r=>r[phase]===label).length]));
  census[key]={identifiers:used.length,computational:used.filter(r=>r.operation!=='group').length,
    phaseIII:count('phaseIII'),phaseIV:count('phaseIV')};
}
const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
const fields=Object.keys(rows[0]);
const root=path.join(__dirname,'..');
fs.writeFileSync(path.join(root,'maqam-operation-comparison.json'),JSON.stringify({census,rows},null,2)+'\n');
fs.writeFileSync(path.join(root,'maqam-operation-comparison.csv'),[fields.join(','),...rows.map(row=>fields.map(k=>quote(row[k])).join(','))].join('\n')+'\n');
console.log(JSON.stringify(census,null,2));
