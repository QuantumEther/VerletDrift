'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
require('../stage-07/quantities.js');
require('../stage-07/operations.js');
require('./gesture.js');

const { createDetector, cases, trace } = globalThis.ApexGestureExperiment;
const results = [];
const fast = 'Rapid application and lift';
const repeated = 'Repeated blips';
const cadences = {
  regular: [1000/60],
  slow: [34],
  irregular: [14,80,16,32,220,18],
  gap: [62,12,265,220,220]
};
for (const [clock, intervals] of Object.entries(cadences)) {
  for (const name of Object.keys(cases)) {
    const { records, events } = trace({ name, intervals });
    const sampleCount = records.length;
    const peak = Math.max(...records.map(r => r.rate));
    const trough = Math.min(...records.map(r => r.rate));
    const rise = records.filter(r => r.rising).length;
    const lift = records.filter(r => r.falling).length;
    results.push({ clock, name, intervals, sampleCount, peak, trough, rise, lift, events });
    if (clock === 'regular') {
      assert.equal(events.length, name === fast ? 1 : name === repeated ? 2 : 0, name);
      if (name === 'Gradual application') assert.equal(rise,0);
      if (name === 'Sustained throttle') assert.equal(lift,0);
      if (name === 'Rapid release after steady hold') assert.ok(lift > 0);
    }
    if (clock === 'gap' && name === fast) {
      assert.ok(peak > 1 && trough < 0 && trough > -1);
      assert.deepEqual(events,[]);
    }
    for (const sample of records) {
      assert.equal(sample.rising, sample.rate > 4);
      assert.equal(sample.falling, sample.rate < -4);
    }
  }
}
const disabled = trace({ name:fast, intervals:cadences.regular, gate:()=>false });
assert.ok(disabled.records.every(row => !row.rising && !row.falling));
assert.equal(disabled.events.length,0);
const detector = createDetector();
function sample(now,rate,running=true) {return detector.sample({now,rate,rising:rate>4,falling:rate < -4,running});}
sample(0,0);sample(10,5);
assert.equal(sample(25,-12),undefined,'too short');
sample(40,0);sample(50,5);
assert.equal(sample(50,-12),undefined,'duplicate timestamp');
assert.equal(sample(92,-12).durationMs,42);
sample(120,0);sample(151,5);
assert.equal(sample(192,-12),undefined,'cooldown');
sample(200,0);sample(215,5);sample(225,0,false);
assert.equal(sample(260,-12),undefined,'disabled mid gesture');

if (process.env.APEX_PHASE3_WRITE) fs.writeFileSync('gesture-results.json',JSON.stringify(results,null,2)+'\n');
console.log(`Gesture laboratory passed ${results.length} scenario/cadence combinations and five edge-policy checks`);
