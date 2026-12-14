(function (root) {
  'use strict';
  const rpm = { unit: 'rpm', quantity: 'Rotational speed' };
  const throttle = { unit: 'ratio', quantity: 'Throttle opening' };
  const gain = { unit: 'ratio', quantity: 'Amplitude gain' };
  const scalar = { unit: 'scalar' };

  function graph(name, make) {
    const nodes = [];
    const links = [];
    const connect = (source, target, port) => links.push({ source, target, port });
    const node = (id, op, settings = {}, inputs = {}) => {
      const key = 'node-example-' + id;
      nodes.push({ id: key, kind: 'foundation', operation: { version: 1, op, ...settings } });
      for (const [port, source] of Object.entries(inputs)) connect(source, key, port);
      return key;
    };
    return { name, output: make(node, connect), graph: { version: 3, nodes, links } };
  }

  const rpmGain = graph('RPM-dependent master gain', (node, connect) => {
    const normalized = node('rpm-normalized', 'mapRange', {
      ports: { a: rpm, fromLow: rpm, fromHigh: rpm, low: scalar, high: scalar },
      defaults: { fromLow: 1000, fromHigh: 6500, low: 0, high: 1 },
      clamp: false
    }, { a: 'rpmRaw' });
    const clamped = node('rpm-clamp', 'clamp', { ports: { a: scalar }, defaults: { low: 0, high: 1 } }, { a: normalized });
    const shape = node('rpm-shape', 'power', { ports: { a: scalar }, defaults: { b: 2 } }, { a: clamped });
    const output = node('rpm-gain', 'mapRange', {
      ports: { a: scalar, low: gain, high: gain },
      defaults: { fromLow: 0, fromHigh: 1, low: .15, high: .55 },
      clamp: true
    }, { a: shape });
    connect(output, 'vol', 'in');
    return output;
  });

  const conditional = graph('RPM and throttle gate master gain', (node, connect) => {
    const highRPM = node('rpm-high', 'gt', { ports: { a: rpm, b: rpm }, defaults: { b: 4000 } }, { a: 'rpmRaw' });
    const openThrottle = node('throttle-open', 'gt', {
      ports: { a: throttle, b: throttle }, defaults: { b: .55 }
    }, { a: 'throttle' });
    const enable = node('both', 'and', {}, { a: highRPM, b: openThrottle });
    const output = node('gain-select', 'select', {
      ports: { yes: gain, no: gain }, defaults: { yes: .8, no: .3 }
    }, { condition: enable });
    connect(output, 'vol', 'in');
    return output;
  });

  const cents = graph('Cents to playback ratio', (node) => {
    const interval = node('pitch-interval', 'constant', { constant: { unit: 'cents', value: 117 } });
    return node('pitch-ratio', 'centsToRatio', {}, { a: interval });
  });

  // Bench-side predictions for comparison with the production evaluation.
  const examples = {
    rpmGain: {
      ...rpmGain,
      expected: ({ rpm }) => .15 + .4 * Math.min(1, Math.max(0, (rpm - 1000) / 5500)) ** 2,
      samples: [{ rpm: 0 }, { rpm: 1000 }, { rpm: 3750 }, { rpm: 6500 }, { rpm: 8500 }]
    },
    conditional: {
      ...conditional,
      expected: ({ rpm, throttle }) => rpm > 4000 && throttle > .55 ? .8 : .3,
      samples: [
        { rpm: 3900, throttle: .9 }, { rpm: 4000, throttle: .9 },
        { rpm: 4800, throttle: .55 }, { rpm: 4800, throttle: .56 }
      ]
    },
    cents: {
      ...cents,
      expected: () => 2 ** (117 / 1200),
      samples: [{ rpm: 0 }]
    }
  };
  root.ApexFoundationExamples = examples;
  if (typeof module !== 'undefined') module.exports = examples;
})(globalThis);
