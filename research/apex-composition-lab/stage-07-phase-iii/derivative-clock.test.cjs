'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
require('../stage-07/quantities.js');
const { sampleDerivative, derivativeGap } = globalThis.ApexQuantities;
require('./gesture.js');
const { trace } = globalThis.ApexGestureExperiment;

function assertClose(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} does not match ${expected}`);
}

function checkSignal(signal, slope, intervals) {
  const sample = {};
  assert.equal(sampleDerivative(sample, signal(0), .016), 0);
  let now = 0;
  for (const dt of intervals) {
    now += dt;
    assertClose(sampleDerivative(sample, signal(now), dt), slope);
  }
}

const cadence = [1/240, 1/120, 1/60, 1/30, .071, .09, .12, .199, .249, .25, .000001];
checkSignal(() => .5, 0, cadence);
checkSignal(t => .13 + t * .31, .31, cadence);
checkSignal(t => .93 - t * .32, -.32, cadence);

const sample = {};
assert.equal(sampleDerivative(sample, 0, 0), undefined);
assert.equal(sampleDerivative(sample, 0, .016), 0);
assertClose(sampleDerivative(sample, .5, .015), .5/.015);
assertClose(sampleDerivative(sample, .3, .01), -.2/.01);
assertClose(sampleDerivative(sample, .4, .01), .1/.01);
for (const gap of [0,-.01,NaN,Infinity]) assertClose(sampleDerivative(sample, 1, gap), .1/.01);
assertClose(sampleDerivative(sample, .41, .01), .01/.01);
assertClose(sampleDerivative(sample, .91, derivativeGap), .5/derivativeGap);
assert.equal(sampleDerivative(sample, .2, derivativeGap + .000001), 0);
assertClose(sampleDerivative(sample, .6, .01), .4/.01);
assert.equal(sampleDerivative(sample, NaN, .01), undefined);
assert.equal(sampleDerivative(sample, .1, .01), 0);
assertClose(sampleDerivative(sample, .100001, .000001), 1);
assert.equal(sampleDerivative(sample, .2, Number.MIN_VALUE), undefined);
assert.equal(sampleDerivative(sample, .2, .016), 0);

// Alternate edge phases and include a missed release edge after a >250 ms gap.
function comparator(rise, lift) {
  return (rate, running) => ({ rising: running && rate > rise, falling: running && rate < lift });
}
const records = trace({ name: 'Rapid application and lift', intervals: [62, 12, 265, 220, 220],
  compare: comparator }).records;
const peak = Math.max(...records.map(row => row.rate));
const trough = Math.min(...records.map(row => row.rate));
assert.ok(peak > 1);
assert.ok(trough < 0);
assert.ok(trough > -1);
const lostPulse = trace({ name: 'Pulse lost between frames', intervals: [36], compare: comparator });
assert.ok(lostPulse.records.every(row => row.demand === 0 && row.rate === 0));
assert.deepEqual(lostPulse.events, []);

const output = {
  source: 'Phase III modeled host filter, no audio scheduling',
  fps: [240, 120, 60, 30],
  tests: ['constant', 'linear up/down', 'step', 'rapid reversal', 'duplicate and invalid time',
    '1 µs interval', '265 ms RAF gap', '250 ms boundary', 'overflow', 'missing signal', 'unobserved pulse'],
  modeledThresholdMiss: { peak, trough, records }, priorAudit: require('../stage-07-modularity-audit/node-test-reruns.json').liveReleaseDiagnostic,
  realClockTest: 'APEX_RATE_REALTIME=1 node typed-rate-browser.test.cjs'
};
if (process.env.APEX_PHASE3_WRITE) fs.writeFileSync('derivative-clock-results.json', JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify(output,null,2));
