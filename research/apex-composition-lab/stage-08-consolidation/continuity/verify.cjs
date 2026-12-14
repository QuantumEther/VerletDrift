'use strict';

// Recompute acceptance from stored observations, including the destination
// sequence and the output clock. The worklet and the UI use different clocks.
const fs = require('node:fs');
const assert = require('node:assert/strict');

function audit({ timeline, blocks, summary }) {
  const order = [
    'cockpit',
    'studio',
    'mixer',
    'analysis',
    'gallery',
    'library',
    'cockpit',
    'studio',
    'analysis',
    'mixer',
    'studio',
    'library'
  ];
  const count = (predicate) => timeline.filter(predicate).length;
  const doesNotMatch = (row, index) => {
    const expected = order[index % order.length];
    const leavingLibrary = timeline[index - 1]?.actual === 'library';
    return (
      row.index !== index ||
      row.requested !== expected ||
      row.actual !== expected ||
      row.result?.ok !== true ||
      row.ready !== true ||
      row.modal !== (expected === 'library' ? 'soundLibrary' : null) ||
      row.previous !== (leavingLibrary ? 'soundLibrary' : null) ||
      row.recovery !== (leavingLibrary ? 'soundClose' : null)
    );
  };
  const badEdit = (row, index) => {
    if (row.graph?.links !== 3 || row.graph?.name !== 'Continuity bell') return true;
    if (row.graph.nodes !== (index === 0 ? 4 : 5)) return true;
    const phase = index % order.length;
    if (phase === 1 && (!row.edit?.added || row.edit.counts?.join() !== '5,4,5')) return true;
    if (row.actual === 'studio' && row.gain !== (phase === 7 ? 0.32 : 0.64)) return true;
    return row.master !== (phase < 9 ? 0.68 : 0.55);
  };
  const frames = blocks.reduce((total, block) => total + block.frames, 0);
  const seconds = frames / summary.sampleRate;
  const coverage = seconds / summary.wallSeconds;
  const gapFrames = blocks.reduce((n, b) => n + b.gapFrames, 0);
  const reportOffsets = [];
  for (let i = 1; i < blocks.length; i++) {
    const measuredFrames = Math.round((blocks[i].time - blocks[i - 1].time) * summary.sampleRate);
    if (measuredFrames !== blocks[i].frames)
      reportOffsets.push({ index: i, delta: measuredFrames - blocks[i].frames });
  }
  const failedStrikes = count(
    (row) => row.actual === 'studio' && (!Number.isFinite(row.strike) || row.voices < 1)
  );
  const missedBlips = count(
    (row, index) => index % order.length === 6 && !(row.blip?.peakObserved >= 0.3)
  );
  const span = (key) => {
    const values = timeline.map((row) => row[key]);
    return Math.max(...values) - Math.min(...values);
  };
  const checks = {
    fullDuration: summary.seconds === 600 && summary.wallSeconds >= 600,
    navigation: count(doesNotMatch) === 0 && timeline.length >= order.length,
    graph: count(badEdit) === 0 && count((row) => row.edit) > 0,
    variation:
      span('rpm') > 100 &&
      span('throttle') > 0.3 &&
      span('speed') > 0 &&
      span('gear') > 0 &&
      span('voices') > 0 &&
      span('master') > 0.1 &&
      span('spectrumFrames') > 0,
    engine: timeline.every((row) => row.mode === 'running' && row.context === 'running'),
    gestures: !missedBlips && count((row) => row.blip) > 0,
    voices:
      !failedStrikes && !summary.losses.length && count((row) => Number.isFinite(row.strike)) > 0,
    coverage: coverage >= 0.9 && Math.abs(summary.coverage - coverage) < 1e-9,
    sampleClock: !gapFrames && !reportOffsets.length,
    levels: blocks.every(
      (b) =>
        b.clipped === 0 &&
        b.longestSilentFrames <= 0.12 * summary.sampleRate &&
        Number.isFinite(b.rms) &&
        Number.isFinite(b.peak)
    ),
    exceptions: !summary.errors.length && !summary.failure
  };
  return {
    pass: Object.values(checks).every(Boolean),
    checks,
    totalTransitions: timeline.length,
    navigationFailures: count(doesNotMatch),
    badEdits: count(badEdit),
    failedStrikes,
    missedBlips,
    coverage,
    gapFrames,
    flaggedClockWindows: blocks.filter((row) => row.gapFrames > 0).length,
    interReportOffsets: reportOffsets
  };
}

const data = JSON.parse(fs.readFileSync(process.argv[2] || 'results.json', 'utf8'));
const result = audit(data);
console.log(JSON.stringify(result, null, 2));

// Replay the Phase IV failure pattern on a copy. Even a successful API
// response with a stale Library destination must fail this audit.
const previous = data.timeline.findIndex((row) => row.actual === 'library');
if (result.checks.navigation && previous >= 0 && data.timeline.length > previous + 1) {
  for (const corruption of [
    { actual: 'library', modal: 'soundLibrary' },
    { result: { ok: false } },
    { ready: false },
    { recovery: null }
  ]) {
    const simulated = structuredClone(data);
    Object.assign(simulated.timeline[previous + 1], corruption);
    assert.equal(audit(simulated).checks.navigation, false);
  }
}
if (result.checks.graph) {
  const simulated = structuredClone(data);
  simulated.timeline.find((row) => row.edit).edit.counts = [5, 5, 5];
  assert.equal(audit(simulated).checks.graph, false);
}
if (!result.pass) process.exitCode = 1;
