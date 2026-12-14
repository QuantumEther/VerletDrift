(function expose(root) {
  'use strict';

  function createDetector({ minimumMs = 30, maximumMs = 230, cooldownMs = 105 } = {}) {
    if (![minimumMs, maximumMs, cooldownMs].every(x => Number.isFinite(x) && x >= 0)
      || minimumMs > maximumMs) throw new RangeError('Invalid gesture timing window');
    let openedAt = null;
    let lastEvent = -Infinity;
    let lastTime = -Infinity;
    let peak = 0;
    let rearm = true;
    return {
      sample({ now, rate, rising, falling, running = true }) {
        if (!Number.isFinite(now) || now <= lastTime) return undefined;
        // A discontinuity may hide either edge. Never synthesize one.
        const brokenClock = now - lastTime > 250;
        lastTime = now;
        if (!running || !Number.isFinite(rate) || brokenClock) {
          openedAt = null;
          peak = 0;
          rearm = true;
          return undefined;
        }
        if (!rising && !falling && Math.abs(rate) < 2) rearm = true;
        if (openedAt !== null) {
          const durationMs = now - openedAt;
          peak = Math.max(peak, rate);
          if (durationMs > maximumMs) {
            openedAt = null;
            rearm = false;
          } else if (falling) {
            openedAt = null;
            rearm = false;
            if (durationMs < minimumMs) return undefined;
            lastEvent = now;
            // Leave audio scheduling and excitation routing outside this experiment.
            return { timestampMs: now, durationMs, peakRise: peak, peakFall: rate,
              intensity: Math.min(1, Math.sqrt(peak * -rate) / 25) };
          }
          return undefined;
        }
        if (rising && rearm && now - lastEvent >= cooldownMs) {
          openedAt = now;
          peak = rate;
          rearm = false;
        }
        return undefined;
      }
    };
  }

  const cases = Object.freeze({
    'Rapid application and lift': t => t >= 60 && t < 170 ? 1 : 0,
    'Gradual application': t => Math.max(0, Math.min(.8, (t - 30) * .0016)),
    'Rapid release after steady hold': t => t < 430 ? .8 : 0,
    'Repeated blips': t => (t >= 50 && t < 125) || (t >= 310 && t < 400) ? .95 : 0,
    'Sustained throttle': t => t >= 100 ? .9 : 0,
    'Threshold oscillation': t => t >= 80 ? .38 + .035 * Math.sin(t / 5) : 0,
    'Pulse lost between frames': t => t >= 8 && t < 26 ? 1 : 0
  });

  function productionCompare(rise, lift) {
    const ops = root.ApexOperations;
    const ratePort = { unit: 'ratio/s', quantity: 'Throttle opening rate' };
    const above = ops.compile({ op: 'gt', ports: { a: ratePort }, defaults: { b: rise } });
    const below = ops.compile({ op: 'lt', ports: { a: ratePort }, defaults: { b: lift } });
    const and = ops.compile({ op: 'and' });
    return (rate, running) => ({
      rising: and.evaluate({ a: above.evaluate({ a: rate }), b: running }),
      falling: and.evaluate({ a: below.evaluate({ a: rate }), b: running })
    });
  }

  function trace({ name, intervals, riseThreshold = 4, liftThreshold = -4,
    compare = productionCompare, gate = () => true, until = 950 }) {
    if (!cases[name]) throw new Error('Unknown input scenario');
    if (!intervals.length || intervals.some(gap => !Number.isFinite(gap) || gap < 1)) {
      throw new RangeError('Supply positive frame intervals of at least 1 ms');
    }
    if (!(riseThreshold > 0) || !(liftThreshold < 0)) throw new RangeError('Thresholds must have opposite signs');
    const decide = compare(riseThreshold, liftThreshold);
    const detector = createDetector();
    const derivative = {};
    const records = [];
    const events = [];
    let opening = 0;
    for (let time = 0, index = 0; time <= until; index++) {
      const interval = intervals[index % intervals.length];
      const elapsed = index === 0 ? .016 : intervals[(index - 1) % intervals.length] / 1000;
      const dt = Math.min(elapsed, .05);
      const demand = cases[name](time);
      const tau = demand > opening ? .045 : .025;
      opening += (demand - opening) * (1 - Math.exp(-dt / tau));
      const rate = root.ApexQuantities.sampleDerivative(derivative, opening, elapsed);
      const running = gate(time);
      const { rising, falling } = decide(rate, running);
      const event = detector.sample({ now: time, rate, rising, falling, running });
      if (event) events.push(event);
      records.push({ time, demand, opening, rate, rising, falling });
      time += interval;
    }
    return { records, events };
  }

  const api = { createDetector, cases, trace, productionCompare };
  root.ApexGestureExperiment = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
