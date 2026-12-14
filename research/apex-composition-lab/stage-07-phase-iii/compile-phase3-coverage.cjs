'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const coverageModule = require('./coverage-solver.js');
const {makeModel} = globalThis.ApexCoverage || coverageModule;
const audit = name => require('../stage-07-modularity-audit/' + name + '.json');
const runtime = {
  'typed-math': 'Low, fixed scalar operations', comparisons: 'Low, fixed scalar operations',
  logic: 'Low, eager scalar selection', state: 'Moderate, state per instance', events: 'Moderate, bounded queue',
  gesture: 'Low, once per tick', collections: 'Variable, bounded by table size',
  tuning: 'Moderate, bounded lookup', acceleration: 'Low, telemetry projection',
  routing: 'Variable, live graph branches', ownership: 'Low per control, timing critical',
  feedback: 'High, rate-dependent stability', simulation: 'High, fixed-step budget',
  'musical-dsp': 'High, voice × block', 'spectral-dsp': 'High, window/hop dependent',
  'spatial-dsp': 'High, channels and convolvers', 'engine-dsp': 'High, sample-rate',
  config: 'Low steady-state, load-time validation', transport: 'Moderate, clocked scheduling',
  resource: 'High asynchronous cost, low audio-thread overhead',
  observability: 'Variable, bounded capture', authoring: 'Low steady-state, blocked edit path'
};
const estimatedEffort = {
  'typed-math': 3, comparisons: 2, logic: 2, state: 4, events: 5, gesture: 3, collections: 4,
  tuning: 4, acceleration: 3, routing: 6, ownership: 6, feedback: 7, simulation: 7,
  'musical-dsp': 8, 'spectral-dsp': 8, 'spatial-dsp': 8, 'engine-dsp': 9,
  config: 4, transport: 6, resource: 6, observability: 4, authoring: 7
};
const source = {
  capsRevision: 'c2c2a56bfcfb48b9a413a6769443aaf31076458f',
  notes: 'Complexity and effort are relative scenario weights, not engineering duration or measured runtime speed.',
  capabilities: audit('capabilities').map(item => ({
    ...item, complexityLabel: item.complexity, complexity: {Low:1, Medium:2, High:3}[item.complexity],
    effort: estimatedEffort[item.id], runtimeEstimate: runtime[item.id],
    reusability: ['typed-math','comparisons','logic','state','events','collections','routing','ownership','resource','observability','authoring','config'].includes(item.id)
      ? 'Cross-domain primitive or infrastructure' : 'Domain-specific reusable capability'
  })),
  behaviors: audit('behaviors'),
  controls: audit('controls').filter(row => row.kind === 'adjustment').map(row => ({id:row.id, behavior:row.behavior, kind:row.kind}))
};
const model = makeModel(source);
const original = model.solve({budget:10});
assert.equal(model.eligible.length, 38);
assert.equal(original.count, 15);
const metrics = model.metrics();
const expected = {'typed-math':33,ownership:30,state:24,resource:21,collections:18,routing:18,comparisons:15,logic:15,events:13};
for (const [id,value] of Object.entries(expected)) {
  assert.equal(metrics.find(row => row.id === id).transitive, value, id);
}

// A different algorithm independently checks every size-10 subset, including non-closed sets.
// In the original unweighted problem, padding a solution to size 10 cannot decrease coverage.
const caps = source.capabilities;
const behaviors = model.eligible.map(row => {
  const need = new Set(row.missing);
  for (const id of need) for (const prereq of caps.find(cap => cap.id === id).requires) need.add(prereq);
  return [...need].reduce((mask,id) => mask | 1 << caps.findIndex(cap => cap.id === id), 0);
});
let bruteForceCount = 0;
let enumerated = 0;
function enumerate(start, remaining, mask) {
  if (!remaining) {
    enumerated++;
    const better = behaviors.reduce((total, needed) => total + Number((needed & mask) === needed), 0);
    if (better > bruteForceCount) bruteForceCount = better;
    return;
  }
  for (let index = start; index <= caps.length - remaining; index++) enumerate(index + 1, remaining - 1, mask | 1 << index);
}
enumerate(0,10,0);
assert.equal(bruteForceCount, original.count);

const hypothetical = ['typed-math','comparisons','logic'];
const results = {
  eligible: model.eligible.length, original, bruteForce: {enumerated, count:bruteForceCount},
  mixedScenario: {notice:'Treats whole arithmetic/comparison/logic families as free for sensitivity analysis only. It is not a claim of complete production support.',
    available:hypothetical, additionalBudget:10, optimum:model.solve({budget:10,available:hypothetical}),
    onlyAvailable:model.solve({budget:0,available:hypothetical})},
  metrics
};
function save(file, text) {fs.writeFileSync(path.join(__dirname, file), text);}
const json = value => JSON.stringify(value,null,2) + '\n';
function csv(rows) {
  const headers = Object.keys(rows[0]);
  const quote = value => '"' + String(Array.isArray(value) ? value.join(' | ') : value ?? '').replaceAll('"','""') + '"';
  return headers.join(',') + '\n' + rows.map(row => headers.map(key => quote(row[key])).join(',')).join('\n') + '\n';
}
save('coverage-data.js', 'window.apexCoverageData = ' + json(source).trimEnd() + ';\n');
save('coverage-results.json',json(results));
save('coverage-metrics.csv',csv(metrics.map(({bit,requiresMask,...row}) => row)));
console.log(JSON.stringify({original, bruteForce:results.bruteForce, mixedScenario:results.mixedScenario}, null, 2));
