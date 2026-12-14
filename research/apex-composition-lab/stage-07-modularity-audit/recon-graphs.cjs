'use strict';

function builder() {
  const graph = { version: 2, nodes: [], links: [] };
  const connect = (source, target, port) => graph.links.push({ source, target, port });
  const node = (name, kind, params = {}, inputs = {}) => {
    const id = 'node-' + name;
    graph.nodes.push({ id, kind, ...params });
    for (const [port, source] of Object.entries(inputs)) connect(source, id, port);
    return id;
  };
  const remap = (name, source, inputUnit, fromLow, fromHigh, toLow = 0, toHigh = 1) =>
    node(name, 'map', { inputUnit, unit: 'ratio', fromLow, fromHigh, toLow, toHigh }, { in: source });
  const invert = (name, source) => node(name, 'subtract', { a: 1 }, { b: source });
  const mul = (name, a, b) => node(name, 'multiply', typeof b === 'number' ? { b } : {},
    typeof b === 'number' ? { a } : { a, b });
  const sum = (name, terms) => {
    const id = node(name, 'sum');
    terms.forEach(source => connect(source, id, 'terms'));
    return id;
  };
  // SmoothStep(u) = u² + u²(1-u) + u[u(1-u)].
  // Sum takes distinct links, so two algebraically equal terms have separate paths.
  const smoothStep = (label, source, unit, low, high) => {
    const u = remap(label + '-phase', source, unit, low, high);
    const complement = invert(label + '-reverse', u);
    const square = mul(label + '-square', u, u);
    const oneCorrection = mul(label + '-correction-a', square, complement);
    const otherCorrection = mul(label + '-correction-b', u, mul(label + '-near', u, complement));
    return sum(label, [square, oneCorrection, otherCorrection]);
  };
  return { graph, node, connect, remap, invert, mul, sum, smoothStep };
}

function labour() {
  const b = builder();
  const low = b.remap('low-rpm', 'rpmRaw', 'rpm', 930, 2500, 1, 0);
  const shaped = b.node('labour-curve', 'shape', { response: { shape: 'curve', curve: 1.15 } }, { in: low });
  const goal = b.mul('labour-goal', 'engineLoad', shaped);
  b.connect(goal, 'labourDrive', 'in');
  return b.graph;
}

function limiter() {
  const b = builder();
  const band = b.smoothStep('rpm-band', 'rpmRaw', 'rpm', 6500 - 160, 6500 - 18);
  const pedal = b.smoothStep('pedal-gate', 'throttle', 'ratio', .15, .8);
  const cut = b.mul('uncapped-cut', band, pedal);
  b.mul('limiter-cut', b.mul('strength', 'limiterStrength', .85), cut);
  return b.graph;
}

function banks() {
  const b = builder(), windows = [[2800,4500],[4700,6500],[6700,8500]];
  let remainder = b.node('all-weight', 'constant', { unit: 'ratio', value: 1 });
  for (const [i, [low,high]] of windows.entries()) {
    const next = b.smoothStep('handoff-' + i, 'rpmRaw', 'rpm', low, high);
    b.mul('bank-' + i, remainder, b.invert('inverse-' + i, next));
    remainder = b.mul(i === windows.length - 1 ? 'bank-3' : 'tail-' + i, remainder, next);
  }
  return b.graph;
}

function coasting() {
  const b = builder();
  const roll = b.smoothStep('roll', 'speedPhysical', 'm/s', .2 / 3.6, 24 / 3.6);
  const pedal = b.smoothStep('closed-gate', 'throttle', 'ratio', .025, .65);
  const closed = b.invert('closed', pedal);
  const gain = b.node('coast-balance', 'multiplyAdd', { b: .43, c: .32 }, { a: closed });
  b.mul('coast-target', roll, gain);
  return b.graph;
}

module.exports = { labour: labour(), limiter: limiter(), banks: banks(), coasting: coasting() };
