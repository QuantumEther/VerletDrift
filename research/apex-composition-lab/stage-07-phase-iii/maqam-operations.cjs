'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {graphs} = require('../stage-07-modularity-audit/maqam-graph.json');
const library = require('../stage-07/operations.cjs');
const descriptors = {
  absolute:['Native scalar','absolute','Legacy Rate of Change magnitude is limited to rates.'],
  add:['Native scalar','add','WIRE Sum and Studio Sum already support scoped numeric sums.'],
  and:['Native scalar','and','New Boolean ports and binary composition. Chain to match experimental variadic conjunction.'],
  array:['Isolated only',null,'Retained in collection prototype. No first-class typed list in production scalar ports.'],
  at:['Isolated only',null,'No indexed table port. Fixed-size networks can encode a small fixed number of labels.'],
  clamp:['Native scalar','clamp','Legacy Map Range clamps unit-specific intervals. Dynamic bounds now ordinary sockets.'],
  concat:['Isolated only',null,'Bounded collection length and temporary storage remain experimental.'],
  cos:['Native scalar','cos','Experimental arguments are radians. Correct port units explicitly.'],
  divide:['Native scalar','divide','Existing Divide returns zero on a zero divisor. Foundation diagnoses invalid domain.'],
  equal:['Partial scalar','eq','Experimental strict equality also compares enums and strings. Use scalar comparisons or Boolean composition only for equally typed inputs.'],
  exp:['Native scalar','exp','Natural exponential on finite dimensionless values. Keep exponentials within finite domain.'],
  flatMap:['Isolated only',null,'No variable-length collection output or iteration zone in production.'],
  floor:['Native scalar','floor','Use an explicit magnitude for an integer index. Collection access still missing.'],
  group:['Partial scalar',null,'Existing Studio groups wrap DAG subgraphs, without lexical list locals or group-scoped iteration.'],
  gt:['Native scalar','gt','Operation compares representationally compatible inputs.'],
  gte:['Native scalar','gte','Operation compares representationally compatible inputs.'],
  if:['Partial scalar','select','Eager numerical/Boolean selection for compatible branches. Experimental lazy branches also return arrays, MIDI-null values or structured voice output.'],
  imul:['Unsupported',null,'Experimental deterministic string of integer hash steps uses JS signed 32-bit wrapping multiply. Scalar Multiply does not reproduce overflow semantics.'],
  log2:['Native scalar','log2','Preserve explicit amplitude/frequency ratios before logarithm. Out-of-domain is invalid.'],
  lt:['Native scalar','lt','Operation compares representationally compatible inputs.'],
  map:['Isolated only',null,'Experimental list transformation. Map Range operates on a scalar interval; its name does not imply iteration.'],
  max:['Native scalar','maximum','Binary Maximum can be chained in authored graphs for fixed arity.'],
  min:['Native scalar','minimum','Binary Minimum can be chained in authored graphs for fixed arity.'],
  mod:['Partial scalar','modulo','Research JS remainder has dividend sign and accepts negative divisors. Foundation returns nonnegative result for a positive period. Use only where equivalent, or compose a signed correction.'],
  multiply:['Native scalar','multiply','Existing products are mostly numerical. Foundation supports derived or retained quantities and known compatible dimensions.'],
  nearest:['Isolated only',null,'Requires typed array, explicit stable tie order and bounded argmin/distance metric.'],
  not:['Native scalar','not','Boolean-only port. Experimental truthiness must be encoded explicitly rather than coerced.'],
  or:['Native scalar','or','New Boolean ports and binary composition. Chain for known arity.'],
  power:['Native scalar','power','Explicit dimensionless base/exponent. 2^(cents/1200) has a dedicated centsToRatio node.'],
  reverse:['Isolated only',null,'Requires a first-class collection.'],
  sin:['Native scalar','sin','Experimental vibrato phase is a radian argument. Measure audio-rate phase in actual DSP.'],
  size:['Isolated only',null,'Collection length operator absent.'],
  slice:['Isolated only',null,'No bounded collection slice port.'],
  sqrt:['Native scalar','sqrt','Defined on finite nonnegative dimensionless values.'],
  subtract:['Native scalar','subtract','Legacy Subtract shares ratio sockets. Typed variant distinguishes pitch intervals and other quantities.'],
  sum:['Partial scalar','add','WIRE Sum and chains of Add exact for finite known arity and order. No dynamic array reduction; ordering must remain stable for floating point.'],
  switch:['Partial scalar','select','Cascaded comparisons and Select for known numeric labels and compatible values. Mode names, array outputs and lazy branch suppression are outside scalar support.'],
  unsignedShift:['Unsupported',null,'The 32-bit unsigned bitwise shift in the hash generator has no numerical or Boolean graph equivalent.'],
  xor:['Unsupported',null,'Maqam XOR is signed 32-bit bitwise. Foundation Boolean XOR is a different operation.']
};
const matrix = new Map();
for (const [name,graph] of Object.entries(graphs)) {
  const visit = item => {
    if (!item || typeof item !== 'object') return;
    if (item.op) {
      if (!matrix.has(item.op)) matrix.set(item.op,{operation:item.op,v7:0,v6:0});
      matrix.get(item.op)[name]++;
    }
    Object.values(item).forEach(visit);
  };
  visit(graph);
}
const rows = [...matrix.values()].sort((a,b)=>a.operation.localeCompare(b.operation)).map(row=>{
  assert.ok(descriptors[row.operation],row.operation);
  const [status,equivalent,limits]=descriptors[row.operation];
  if (equivalent) assert.ok(library.operations[equivalent],equivalent);
  const previous = {
    group:'Studio grouping already available for supported graph domains', add:'WIRE19 Sum', subtract:'WIRE19 Subtract',
    multiply:'WIRE19 Multiply', divide:'WIRE19 Divide (distinct zero-divisor fallback)', clamp:'WIRE Map Range with saturation',
    sum:'WIRE19 Sum, finite list of cables'
  };
  return {...row,status,phase3Operation:equivalent,previousSupport:previous[row.operation]??'No exact generic operation identified in the audit',limits};
});
const summary = Object.fromEntries(['v7','v6'].map(name=>{
  const group = rows.filter(row=>row[name]>0);
  return [name,{distinct:group.length,distinctWithoutGroup:group.filter(row=>row.operation!=='group').length,
    classifications:Object.fromEntries(['Native scalar','Partial scalar','Isolated only','Unsupported'].map(status=>[status,group.filter(row=>row.status===status).length]))}];
}));
assert.equal(summary.v7.distinct,39);
assert.equal(summary.v6.distinct,23);
const cols=Object.keys(rows[0]);
fs.writeFileSync(path.join(__dirname,'maqam-operations.json'),JSON.stringify({summary,rows},null,2)+'\n');
fs.writeFileSync(path.join(__dirname,'maqam-operations.csv'),cols.join(',')+'\n'+rows.map(row=>cols.map(col=>'"'+String(row[col]??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
console.log(summary);
