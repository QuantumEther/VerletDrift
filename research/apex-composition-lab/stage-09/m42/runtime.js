// M4.2 uses the Stage 09 evaluator, rack and editor with named source ports.
const prototypeSpecs = {
  constantHz: ['Pitch constant', 'Hz', {}, 'dial', 'A locally set musical frequency.'],
  constantRatio: ['Ratio constant', 'Ratio', {}, 'dial', 'A locally set value from zero to one.'],
  slipTest: ['Slip test · manual', 'Slip ratio', {}, 'pedal', 'Signed manual test signal. This is not vehicle telemetry.'],
  absoluteSlip: ['Absolute slip', 'Slip ratio', { Input: 'Slip ratio' }, 'map', 'Converts signed slip into magnitude.'],
  ignition: ['Engine running', 'Gate', {}, 'engine', 'Opens when the driving simulation reaches Running.'],
  firing: ['Firing frequency', 'Hz', { RPM: 'RPM', Enable: 'Gate' }, 'engine', 'RPM × synthesis cylinders ÷ 120 × harmonic.'],
  transpose: ['Transpose pitch', 'Hz', { Pitch: 'Hz', Interval: 'cents' }, 'tune', 'Multiplies pitch by 2 raised to cents / 1,200. A cable takes over the local interval.'],
  octave: ['Octave fold', 'Hz', { Pitch: 'Hz' }, 'map', 'Sends a folded pitch and an independent, unmodified pitch.'],
  noteMode: ['Note tracking', 'Hz', { Pitch: 'Hz' }, 'tune', 'Continuous or historical equal-tempered tracking with note retention.'],
  pressureCurve: ['Pressure curve', 'Ratio', { Input: 'Ratio' }, 'map', 'Floor + (ceiling − floor) × input raised to exponent.'],
  ratioProduct: ['Multiply ratios', 'Ratio', { A: 'Ratio', B: 'Ratio' }, 'mix', 'Multiplies two ratios and the local trim.'],
  roots: ['Sustain bank reference', 'Roots', {}, 'bank', 'Names the bank supplying the weighting reference. This socket carries no audio.'],
  reedFill: ['Extension weight', 'Ratio', { Pitch: 'Hz', Bank: 'Roots' }, 'tune', 'The historical frequency-dependent fill law with an explicit bank reference.'],
  reedSample: ['Reed sampler', 'Audio', { Pitch: 'Hz', Gain: 'Ratio', Bank: 'Roots' }, 'wave', 'Sustained bank playback with anchor retention, calibrated texture gain and smooth voice handover.']
};
const prototypeDefaults = {
  constantHz: { hz: 220 }, constantRatio: { value: .62 }, slipTest: { slip: .1 },
  firing: { cylinders: 4, harmonic: 4 },
  transpose: { interval: 0, hz: 220 }, octave: { fold: true, pivot: 196 }, noteMode: { notes: false },
  pressureCurve: { minimum: .24, maximum: 1, exponent: .5, bypass: false },
  ratioProduct: { a: 1, b: 1, gain: 1 },
  roots: { profile: 'foundation' },
  reedFill: { fill: .72 },
  reedSample: { profile: 'foundation', hz: 220, gain: .2, level: 1 }
};
const prototypeLimits = {
  value: [0, 1], slip: [-1, 1], interval: [-2400, 2400], pivot: [40, 1000],
  minimum: [0, 1], maximum: [0, 1], exponent: [.15, 4]
};
const sourcePort = (l) => l.o ?? 'out';
const inputLink42 = (id, port) => g.links.find((l) => l.b === id && l.i === port);
const isOutput42 = (port) => port === 'out' || port === 'unfolded';
const outputs42 = (n) => n.k === 'out' ? [] : n.k === 'octave' ? ['out', 'unfolded'] : ['out'];
const value42 = (id, port = 'out') => values.get(port === 'out' ? id : id + '/' + port);
function from42(n, key, fallback) {
  const l = inputLink42(n.id, key);
  return (l && value42(l.a, sourcePort(l))) ?? fallback;
}
function titlePort42(n, port) {
  if (n.k === 'octave' && isOutput42(port)) return port === 'out' ? 'Folded' : 'Unfolded';
  return isOutput42(port) ? 'Output' : port;
}
function format42(value, type) {
  if (type === 'Roots') return Array.isArray(value) && value.length ? value.length + ' anchors' : 'No usable anchors';
  if (type === 'Gate') return value ? 'Open' : 'Closed';
  if (type === 'Audio') return 'Audio';
  if (!Number.isFinite(value)) return 'Unavailable';
  return fmt(value, 4) + ' ' + unitLabel(type);
}
function validateNode42(n, fail) {
  const {k, p} = n;
  if (k === 'firing' && !Number.isInteger(p.cylinders)) fail('Use a whole cylinder count.');
  if (['roots', 'reedSample'].includes(k) &&
      (!['foundation', 'extension'].includes(p.profile) || typeof p.collection !== 'string' ||
       !/^(?:generated|[a-f0-9]{64})$/.test(p.collection))) fail('Choose a valid sustain bank and register profile.');
  for (const field of ['fold', 'notes', 'bypass']) {
    if (Object.hasOwn(prototypeDefaults[k] || {}, field) && typeof p[field] !== 'boolean')
      fail('Invalid ' + field + ' setting.');
  }
}
const collection42 = () => drivePack?.identity || 'generated';
const bank42 = (n) => bankOf({k: n.p.profile, p: n.p});
const positive42 = (x) => Number.isFinite(x) && x > 0;
function eval42(n) {
  const {p} = n;
  const x = (port, standby) => from42(n, port, standby);
  const pitch = x('Pitch', undefined);
  switch (n.k) {
    case 'constantHz': return p.hz;
    case 'constantRatio': return p.value;
    case 'slipTest': return p.slip;
    case 'absoluteSlip': return Math.abs(x('Input', 0));
    case 'ignition': return vehicle.mode === 'running';
    case 'firing': {
      const rpm = x('RPM', 0);
      return x('Enable', true) === true && positive42(rpm) ? (rpm * p.cylinders / 120) * p.harmonic : undefined;
    }
    case 'transpose': {
      const hz = inputLink42(n.id, 'Pitch') ? pitch : p.hz;
      return positive42(hz) ? hz * 2 ** (boundedControl(x('Interval', p.interval), p.interval, ...centsBounds) / 1200) : undefined;
    }
    case 'octave':
      values.set(n.id + '/unfolded', pitch);
      return positive42(pitch) && p.fold ? pitch * 2 ** -Math.floor(Math.log2(pitch / p.pivot)) : pitch;
    case 'noteMode': {
      const state = plan.ops.get(n.id);
      if (!positive42(pitch)) { state.q = null; return; }
      const result = extensionTarget(pitch, p.notes ? 'notes' : 'track', state.q ?? null);
      state.q = result.q;
      return result.f;
    }
    case 'pressureCurve':
      return p.bypass ? 1 : clamp(p.minimum + (p.maximum - p.minimum) * clamp(x('Input', 0), 0, 1) ** p.exponent, 0, 1);
    case 'ratioProduct':
      return clamp(x('A', p.a), 0, 1) * clamp(x('B', p.b), 0, 1) * p.gain;
    case 'roots': return bank42(n);
    case 'reedFill':
      return positive42(pitch) ? extensionGain(pitch, x('Bank', []), p.fill) : 0;
    case 'reedSample': return inputLink42(n.id, 'Pitch') ? pitch : p.hz;
  }
}
function sample42(n) {
  return resolveBank42(n).anchors;
}
function tick42(n, r, now, quiet) {
  const hz = values.get(n.id);
  const gain = from42(n, 'Gain', n.p.gain);
  const target = !quiet && positive42(hz) && plan.paths.has(n.id) ? { hz, gain } : null;
  renderRegisterTarget(n, r, now, n.p.profile === 'extension', target, sample42(n), true);
}
function warm42() {
  if (!g.nodes.some((n) => n.k === 'reedSample') || reedSets.has(collection42())) return;
  if (warm42.pending) return;
  warm42.pending = prepareReeds().then(() => {
    if (running) compute();
    if (!live()) warn('Reed banks ready', false);
  }).catch((error) => warn(error.message)).finally(() => { warm42.pending = null; });
  if (!live()) warn('Preparing reed banks…', false);
}
function diagnose42(n) {
  if (n.k !== 'reedSample') return '';
  if (!plan.paths.has(n.id)) return 'Unrouted audio output';
  if (n.mute) return 'Muted';
  if (!positive42(values.get(n.id))) return 'Pitch unavailable · inspect the input or engine gate';
  if (!sample42(n).length) return warm42.pending ? 'Preparing reed bank' : 'Missing or unprepared reed bank';
  if (from42(n, 'Gain', n.p.gain) === 0 || n.p.level === 0) return 'Zero gain';
  if (!running || notesStopped) return 'Play notes';
  return '';
}

function pitchSource42(G, id) {
  const step = (n) => G.links.find((l) => l.b === n && l.i === 'Pitch')?.a;
  let upstream = step(id);
  while (upstream) {
    const k = sourceBy(G,upstream)?.k;
    if (k === 'scale') return upstream;
    if (!['transpose','octave','noteMode'].includes(k)) return;
    upstream = step(upstream);
  }
}

function resolveBank42(n) {
  const l = inputLink42(n.id,'Bank');
  const source = l ? by(l.a) : n;
  const collection = source?.p.collection;
  const actual = l ? value42(l.a,sourcePort(l)) : n.k === 'reedSample' ? bank42(n) : [];
  const anchors = Array.isArray(actual) ? actual : [];
  const label = collection === 'generated' ? 'Generated sustain' :
    collection && collection === drivePack?.identity ? 'Prepared V16' : libraryBanks.get(collection)?.name;
  const status = anchors.length ? anchors.length+' anchors' :
    (warm42.pending || busy) && label ? 'Loading' :
    label ? 'No usable anchors' : n.k === 'reedFill' ? 'Historical empty-bank fallback' : 'Missing bank';
  return {anchors, text:[label,source?.p.profile,status,l ? 'Cable · '+l.a : 'Local'].filter(Boolean).join(' · ')};
}
function driveFailure42(error) {
  const worklet = /worklet|module script|blob:null/i.test(error.message);
  return '</p><p>' + (worklet
    ? 'Chromium could not load an AudioWorklet. Run python3 launch.py from the extracted folder and use the printed local HTTP address.'
    : 'Review the startup error above. Relink a recording in Library if it is unavailable.') + '</p>';
}
function cardHeight42(n) {
  return document.querySelector('[data-node="'+n.id+'"]')?.offsetHeight ||
    110 + 30*(n.k ? Math.max(Object.keys(ins(n)).length,outputs42(n).length) : Math.max(groupPorts(n).inputs.length,groupPorts(n).outputs.length));
}
function cardStride42() { return Math.max(168,...all('#nodes .node').map(n=>n.offsetWidth)) + 58; }
