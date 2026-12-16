const $ = (id) => document.getElementById(id),
  all = (s, r = document) => Array.from(r.querySelectorAll(s)),
  copy = structuredClone;
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
  );
const fmt = (x, d = 1) => (Number.isFinite(x) ? String(+x.toFixed(d)) : '—'),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const C1 = 440 * 2 ** (-45 / 12),
  ratio = ApexOperations.compile({ op: 'centsToRatio' }),
  unitRatio = (c) => ratio.evaluate({ a: c });
const templates = {};
for (const [k, v] of Object.entries(assets.patches)) templates[k] = ApexStudioModel.compile(v);
const scales = {};
for (let k of ['rast', 'hijaz', 'custom'])
  scales[k] = templates['maqam-' + k].nodes.get('e3-degree-table').collectionPlan.run({}).array.slice();
const notes = 'Z X C V B H J K L'.split(' '),
  names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
function note(hz) {
  let m = Math.round(69 + 12 * Math.log2(hz / 440));
  return names[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}
const spec = {
  coupling: [
    'Reed coupling',
    'Reeds',
    { RPM: 'RPM', Throttle: 'Ratio', 'Pitch offset': 'cents', 'Level multiplier': 'Ratio' },
    'tune',
    'Firing frequency × harmonic ratio. Sends both pitches and pressure gains every 20 ms or later.'
  ],
  foundation: ['Foundation', 'Audio', { Drive: 'Reeds' }, 'wave', 'Folded left hand · 35 cent anchor hold.'],
  extension: [
    'Extension',
    'Audio',
    { Drive: 'Reeds' },
    'wave',
    'Continuous right hand · calibrated gap fill and 18 cent hold.'
  ],
  cabin: [
    'Reed cabin',
    'Audio',
    { In: 'Audio' },
    'space',
    'Driver perspective and the ignition fade for the combined registers.'
  ],
  motor: [
    'Recorded engine',
    'Audio',
    { RPM: 'RPM' },
    'engine',
    'Original engine playback chain. Driving continues when this source is muted or removed.'
  ],
  mix: [
    'Mix',
    'Audio',
    { A: 'Audio', B: 'Audio' },
    'mix',
    'Blend two audio sources. Listen to either input or the sum.'
  ],
  keys: [
    'Note pads',
    'Degree',
    {},
    'keys',
    'Select a degree with the pads or computer keys. Play scale steps through the full table.'
  ],
  demand: ['Pedal demand', 'Ratio', {}, 'pedal', 'Requested throttle before the vehicle response.'],
  gear: ['Gear', 'Gear', {}, 'mix', 'Selected physical gear. Reverse is −1 and neutral is 0.'],
  throttle: ['Throttle', 'Ratio', {}, 'pedal', 'A continuous pedal from 0 to 100%. Hold W for full throttle.'],
  rpm: ['Engine RPM', 'RPM', {}, 'dial', 'Measured engine speed. Use Test to supply a manual RPM.'],
  speed: [
    'Road speed',
    'km/h',
    {},
    'dial',
    'Simulated road speed. Drag the fader to move through the stereo field.'
  ],
  brake: ['Brake', 'Ratio', {}, 'pedal', 'Simulated brake pressure from 0 to 100%.'],
  clutch: ['Clutch', 'Ratio', {}, 'pedal', 'Simulated clutch travel from 0 to 100%.'],
  map: [
    'Map Range',
    'Auto',
    { Value: 'Number' },
    'map',
    'Scales a control to the destination range. Endpoints can be reversed.'
  ],
  addCents: ['Add offsets', 'cents', { A: 'cents', B: 'cents' }, 'plus', 'Adds two pitch intervals in cents. An empty input contributes zero.'],
  multiplyCents: ['Scale offset', 'cents', { Offset: 'cents', Depth: 'Ratio' }, 'tune', 'Scales a pitch interval by a ratio from 0 to 1. Empty depth uses 1.'],
  scale: [
    'Maqam',
    'Hz',
    { Degree: 'Degree' },
    'tune',
    'Edit intervals in cents. Tap a number to hear it. The octave follows the last degree.'
  ],
  rate: [
    'Rate of change',
    'Rate',
    { Input: 'Ratio' },
    'activity',
    'Signed pedal movement per second. Positive on press, negative on release.'
  ],
  edge: [
    'Threshold',
    'Trigger',
    { Rate: 'Rate' },
    'pulse',
    'Fire once when the rate crosses the threshold. The cooldown prevents double strikes.'
  ],
  voice: [
    'Sampler',
    'Audio',
    { Pitch: 'Hz', Strike: 'Trigger', Level: 'Ratio' },
    'wave',
    'Loops a recorded C1 reed or your own sample. A trigger cable changes it to one-shot playback.'
  ],
  osc: [
    'Oscillator',
    'Audio',
    { Pitch: 'Hz' },
    'sine',
    'Continuous oscillator. Pitch accepts hertz. Use Map Range for a vehicle input.'
  ],
  engine: [
    'Engine tone',
    'Audio',
    { RPM: 'RPM' },
    'engine',
    'A synthetic harmonic engine for testing filter and spatial mappings.'
  ],
  filter: [
    'Low-pass',
    'Audio',
    { In: 'Audio', Cutoff: 'Hz' },
    'filter',
    'Cuts high frequencies. A connected control takes over the cutoff.'
  ],
  gain: [
    'Gain',
    'Audio',
    { In: 'Audio', Level: 'Ratio' },
    'volume',
    'Adjust signal level or connect a control.'
  ],
  pan: [
    'Stereo field',
    'Audio',
    { In: 'Audio', Pan: 'Pan' },
    'space',
    'Stereo position with a short cross-channel reflection. Use headphones for the clearest movement.'
  ],
  out: [
    'Output',
    'Master',
    { In: 'Audio' },
    'volume',
    'Final patch signal. The master fader and safety compressor follow this point.'
  ]
};
const centsBounds = [-2400, 2400];
const centsMath = ['addCents', 'multiplyCents'];
const ranges = {
  cents: centsBounds,
  Ratio: [0, 1],
  Gear: [-1, 6],
  RPM: [930, 6500],
  'km/h': [0, 200],
  Degree: [0, 7],
  Pan: [-1, 1],
  Hz: [65, 520],
  Rate: [0, 10],
  Auto: [0, 1]
};
const kinds = Object.keys(spec),
  pedals = ['throttle', 'rpm', 'speed', 'brake', 'clutch', 'gear', 'demand'],
  sounds = ['voice', 'engine', 'osc', 'motor', 'foundation', 'extension'];
const defaults = {
  coupling: {
    harmonic: 4,
    cylinders: 4,
    centsShift: 0,
    primary: 0.35,
    fill: 0.72,
    fold: true,
    pressure: true,
    notes: false
  },
  foundation: { level: 1, collection: drivePack?.identity || 'generated' },
  extension: { level: 1, collection: drivePack?.identity || 'generated' },
  motor: { level: 1, source: { kind: 'fixture', name: 'Generated demo' } },
  mix: { a: 0.92, b: 0.23, listen: '' },
  scale: { name: 'Rast', root: C1 * 2, cents: scales.rast },
  map: { lo: 0, hi: 1, min: 0, max: 1 },
  voice: { sound: 'Authority', hz: C1 * 2, root: C1, level: 0.76 },
  osc: { hz: 220, wave: 'sine', level: 0.55 },
  engine: { rpm: 1850, level: 0.65 },
  filter: { cut: 4800, q: 0.65 },
  pan: { pan: 0, wet: 0.28 },
  gain: { gain: 0.7 },
  edge: { limit: 2, cool: 0.24, release: false }
};
const limits = {
  harmonic: [1, 8],
  cylinders: [1, 12],
  centsShift: [-100, 100],
  primary: [0, 1],
  fill: [0, 1],
  a: [0, 1],
  b: [0, 1],
  root: [16, 1600],
  hz: [20, 12000],
  level: [0, 1],
  rpm: [930, 6500],
  cut: [40, 16000],
  q: [0.1, 8],
  pan: [-1, 1],
  wet: [0, 1],
  gain: [0, 1],
  limit: [0.1, 100],
  cool: [0.04, 3],
  lo: [-20000, 20000],
  hi: [-20000, 20000],
  min: [-20000, 20000],
  max: [-20000, 20000]
};
const ins = (n) => spec[n.k][2],
  out = (n) => spec[n.k][1],
  cls = (t) => (['Audio', 'Master'].includes(t) ? 'ac' : t === 'Trigger' ? 'ec' : 'cc');
const node = (k, id, p = {}) => ({
  id,
  k,
  p: {
    ...copy(defaults[k] || {}),
    ...(k === 'map' && !Object.keys(p).length ? { autoIn: true, autoOut: true } : {}),
    ...p
  },
  x: 0,
  y: 0,
  mute: false
});
const link = (a, b, i) => ({ a, b, i });
const graph = (name, nodes, links) => ({ name, nodes, links });
function factory(id) {
  if (id === 'live') {
    const G = graph(
      'Live drive',
      [
        node('rpm', 'rpm'),
        node('map', 'steps', { min: 930, max: 5700, lo: 0, hi: 7 }),
        node('scale', 'tune'),
        node('voice', 'reed', { level: 0.65 }),
        node('motor', 'car'),
        node('filter', 'tone', { cut: 2200, q: 0.65 }),
        node('throttle', 'pedal'),
        node('map', 'sweep', { lo: 300, hi: 7000 }),
        node('mix', 'sum'),
        node('out', 'final')
      ],
      [
        link('rpm', 'steps', 'Value'),
        link('steps', 'tune', 'Degree'),
        link('tune', 'reed', 'Pitch'),
        link('pedal', 'sweep', 'Value'),
        link('sweep', 'tone', 'Cutoff'),
        link('car', 'tone', 'In'),
        link('tone', 'sum', 'A'),
        link('reed', 'sum', 'B'),
        link('sum', 'final', 'In')
      ]
    );
    for (const [id, x, y] of [
      ['rpm', 0, 1],
      ['steps', 1, 1],
      ['tune', 2, 1],
      ['reed', 3, 1],
      ['pedal', 0, 0],
      ['sweep', 1, 0],
      ['car', 1, -1],
      ['tone', 2, -0.55],
      ['sum', 4, 0],
      ['final', 5, 0]
    ]) {
      const n = sourceBy(G, id);
      n.x = x * 206;
      n.y = 1000 + y * 139;
    }
    return G;
  }
  if (id === 'drive') {
    const G = build('rpm', 'steps', 0, 7, 'Bayan drive');
    G.nodes.push(
      node('throttle', 'f'),
      node('map', 'h', { lo: 210, hi: 8500 }),
      node('filter', 'i'),
      node('speed', 'j'),
      node('map', 'k', { min: 0, max: 200, lo: -1, hi: 1 }),
      node('pan', 'l')
    );
    G.links = G.links.filter((w) => w.b !== 'e');
    G.links.push(
      link('f', 'h', 'Value'),
      link('h', 'i', 'Cutoff'),
      link('d', 'i', 'In'),
      link('i', 'l', 'In'),
      link('j', 'k', 'Value'),
      link('k', 'l', 'Pan'),
      link('l', 'e', 'In')
    );
    for (const [id, x, y] of [
      ['a', 0, 0],
      ['b', 1, 0],
      ['c', 2, 0],
      ['d', 3, 0],
      ['f', 2, 1],
      ['h', 3, 1],
      ['i', 4, 0],
      ['j', 4, 1],
      ['k', 5, 1],
      ['l', 5, 0],
      ['e', 6, 0]
    ]) {
      let n = sourceBy(G, id);
      n.x = 212 * x;
      n.y = 900 + 174 * y;
    }
    return G;
  }
  if (id === 'blank') return graph('Empty patch', [], []);
  if (['rast', 'hijaz', 'custom'].includes(id)) {
    let title = id[0].toUpperCase() + id.slice(1);
    return graph(
      'Maqam ' + title,
      [
        node('keys', 'a'),
        node('scale', 'b', { name: title, cents: copy(scales[id]) }),
        node('voice', 'c'),
        node('filter', 'd'),
        node('out', 'e')
      ],
      [link('a', 'b', 'Degree'), link('b', 'c', 'Pitch'), link('c', 'd', 'In'), link('d', 'e', 'In')]
    );
  }
  const [src, dest, lo, hi] = recipes[id].slice(2);
  return build(src, dest, lo, hi, recipes[id][0]);
}
const recipes = {
  rast: [
    'Maqam Rast',
    assets.private
      ? 'Play the eight pads with your C1 Bayan recording.'
      : 'Play the eight pads with generated C1 reeds.',
    'keys'
  ],
  live: [
    'Live drive',
    'Start the recorded engine. RPM plays the reeds and throttle opens the filter.',
    'motor'
  ],
  drive: [
    'Bayan drive',
    'Rev through Rast, open the filter and move the reeds across the stereo field.',
    'rpm'
  ],
  hijaz: ['Maqam Hijaz', 'Compare a different second and third on the same voice.', 'keys'],
  custom: ['Maqam Custom', 'Explore the four-degree Phase IV tuning.', 'keys'],
  filter: ['Throttle filter', 'Open a low-pass filter as the engine revs.', 'throttle', 'filter', 200, 8000],
  pitch: ['RPM oscillator', 'Map measured RPM to a 90–740 Hz oscillator.', 'rpm', 'pitch', 90, 740],
  steps: ['RPM Maqam', 'Climb the Rast scale using engine RPM.', 'rpm', 'steps', 0, 7],
  blip: ['Pedal strike', 'Trigger a short sample with a rapid throttle press.', 'throttle', 'strike', 2, 0.24],
  pan: ['Moving reeds', 'Move the Bayan from left to right as speed rises.', 'speed', 'pan', -1, 1],
  lift: ['Clutch release', 'Play a sample on a quick clutch release.', 'clutch', 'release', 2, 0.24]
};
const targets = {
  filter: ['Filter cutoff', 'Hz', 200, 8000],
  pitch: ['Oscillator pitch', 'Hz', 90, 740],
  steps: ['Maqam degree', 'degrees', 0, 7],
  pan: ['Stereo position', 'pan', -1, 1],
  level: ['Bayan level', 'gain', 0, 1],
  strike: ['Strike on press', 'per second', 2, 0.24],
  release: ['Strike on release', 'per second', 2, 0.24]
};
function build(src, dest, lo, hi, name) {
  const ev = ['strike', 'release'].includes(dest);
  if (ev && !['throttle', 'clutch', 'brake'].includes(src))
    throw Error('Choose throttle, brake or clutch for a gesture.');
  const [min, max] = ranges[spec[src][1]];
  let g = graph(
    name || spec[src][0] + ' → ' + targets[dest][0],
    [node(src, 'a'), ev ? node('rate', 'b') : node('map', 'b', { min, max, lo, hi })],
    [link('a', 'b', ev ? 'Input' : 'Value')]
  );
  let add = (k, id, p) => g.nodes.push(node(k, id, p)),
    wire = (a, b, i) => g.links.push(link(a, b, i));
  if (ev) {
    add('edge', 'c', { limit: lo, cool: hi, release: dest === 'release' });
    add('voice', 'd', { sound: 'Blip', hz: C1 });
    wire('b', 'c', 'Rate');
    wire('c', 'd', 'Strike');
  } else if (dest === 'steps') {
    add('scale', 'c');
    add('voice', 'd');
    wire('b', 'c', 'Degree');
    wire('c', 'd', 'Pitch');
  } else if (dest === 'pitch') {
    add('osc', 'd', { wave: 'triangle' });
    wire('b', 'd', 'Pitch');
  } else {
    add(dest === 'filter' ? 'engine' : 'voice', 'c');
    add(dest === 'level' ? 'gain' : dest, 'd');
    wire('c', 'd', 'In');
    wire('b', 'd', dest === 'filter' ? 'Cutoff' : dest === 'level' ? 'Level' : 'Pan');
  }
  add('out', 'e');
  wire('d', 'e', 'In');
  return g;
}
let g,
  plan,
  selected,
  wireSel = null,
  history9 = [],
  future = [],
  solo = null,
  userSample = null,
  uid = 0;
const by = (id) => g.nodes.find((n) => n.id === id),
  first = (k) => g.nodes.find((n) => n.k === k),
  srcOf = (id, i) => by(g.links.find((l) => l.b === id && l.i === i)?.a);
const sourceBy = (G, id) => G.nodes.find((n) => n.id === id);
function endpoint(G, n, seen = new Set()) {
  if (n.k !== 'map') return out(n);
  if (seen.has(n.id)) return 'Auto';
  seen.add(n.id);
  const destinations = G.links
    .filter((l) => l.a === n.id)
    .map((l) => {
      let t = sourceBy(G, l.b);
      return t.k === 'map' ? 'Number' : ins(t)[l.i];
    });
  const types = [...new Set([n.p.unit, ...destinations].filter((v) => v && v !== 'Number'))];
  if (types.length > 1) throw Error('Map output units disagree. Match the destination or use a separate Map Range.');
  return types[0] || 'Auto';
}
function compile(G) {
  const fail = (msg) => {
    throw Error(msg);
  };
  if (
    !G ||
    !Array.isArray(G.nodes) ||
    !Array.isArray(G.links) ||
    G.nodes.length > 96 ||
    G.links.length > 192 ||
    typeof G.name !== 'string' ||
    G.name.length > 72 ||
    !G.name.trim()
  )
    fail('Choose a valid Stage 09 patch with up to 96 nodes.');
  const index = new Map(),
    ports = new Set(),
    order = [],
    seen = new Set(),
    stack = new Set(),
    paths = new Set(),
    ops = new Map(),
    types = new Map();
  for (const n of G.nodes) {
    if (n && ['motor', ...pedals].includes(n.k) && [...index.values()].some((a) => a.k === n.k))
      fail('This instrument supports one ' + n.k + ' source.');
    if (
      !n ||
      !kinds.includes(n.k) ||
      typeof n.id !== 'string' ||
      !/^[a-z][a-z0-9]{0,18}$/.test(n.id) ||
      index.has(n.id) ||
      ![n.x, n.y].every((x) => Number.isFinite(x) && Math.abs(x) <= 50000) ||
      typeof n.mute !== 'boolean' ||
      !n.p
    )
      fail('Invalid node or duplicate identifier.');
    if (n.k === 'out' && order.includes('out')) fail('One master output per patch.');
    if (n.k === 'out') order.push('out');
    index.set(n.id, n);
    if (typeof n.p !== 'object' || Array.isArray(n.p)) fail('Invalid parameters.');
    if (pedals.includes(n.k) && n.p.test !== undefined) {
      const [lo, hi] = testRange(n);
      if (!Number.isFinite(n.p.test) || n.p.test < lo || n.p.test > hi) fail('Invalid Test value.');
    }
    for (const k of Object.keys(defaults[n.k] || {})) {
      const v = n.p[k];
      if (limits[k] && (!Number.isFinite(v) || v < limits[k][0] || v > limits[k][1]))
        fail('Check the range for ' + k + '.');
    }
    const p = n.p;
    if (n.k === 'coupling') ops.set(n.id, {});
    if (
      n.k === 'coupling' &&
      (!Number.isInteger(p.cylinders) ||
        ['pressure', 'fold', 'notes'].some((key) => typeof p[key] !== 'boolean'))
    )
      fail('Invalid reed settings.');
    if (
      ['foundation', 'extension'].includes(n.k) &&
      p.collection !== 'generated' &&
      !/^[a-f0-9]{64}$/.test(p.collection)
    )
      fail('Unknown drive collection.');
    if (n.k === 'motor') {
      const s = p.source;
      if (
        !s ||
        typeof s.name !== 'string' ||
        s.name.length > 120 ||
        !(
          (s.kind === 'fixture' && s.name === 'Generated demo' && !s.digest) ||
          (s.kind === 'file' && /^[a-f0-9]{64}$/.test(s.digest))
        )
      )
        fail('Missing engine reference. Reopen a saved Live drive patch.');
    }
    if (n.k === 'mix' && !['', 'a', 'b'].includes(p.listen)) fail('Unknown monitor mode.');
    if (n.k === 'edge' && typeof p.release !== 'boolean') fail('Unknown trigger direction.');
    if (
      n.k === 'map' &&
      (['autoIn', 'autoOut'].some((k) => p[k] !== undefined && typeof p[k] !== 'boolean') ||
        (p.rateMode !== undefined && !Object.hasOwn(rateModes, p.rateMode)))
    )
      fail('Invalid mapping options.');
    if ((n.k === 'map' || centsMath.includes(n.k)) && p.bypass !== undefined && typeof p.bypass !== 'boolean')
      fail('Invalid bypass setting.');
    if (n.k === 'coupling' && p.pitchBypass !== undefined && typeof p.pitchBypass !== 'boolean')
      fail('Invalid pitch bypass setting.');
    if (n.k === 'map' && p.unit !== undefined && !['cents', 'Ratio', 'RPM'].includes(p.unit))
      fail('Unknown map output unit.');
    if (n.k === 'map' && p.min === p.max) fail('Input endpoints must differ.');
    if (n.k === 'osc' && !['sine', 'triangle', 'square', 'sawtooth'].includes(p.wave))
      fail('Unsupported oscillator.');
    if (n.k === 'voice' && !['Authority', 'Natural', 'Blip', 'Local', 'Bank'].includes(p.sound))
      fail('Unknown sound.');
    if (isBank(n) && !validateBank(p)) fail('Invalid bank reference or sample settings.');
    if (n.k === 'scale') {
      if (
        !Array.isArray(p.cents) ||
        p.cents.length > 8 ||
        p.cents.length < 2 ||
        p.cents.some(
          (x, i) => !Number.isFinite(x) || x < 0 || x >= 1200 || (i === 0 ? x !== 0 : x <= p.cents[i - 1])
        ) ||
        typeof p.name !== 'string' ||
        p.name.length > 32
      )
        fail('Scale must ascend from 0 to below 1,200 cents.');
      const table = ApexCollections.compile('editableTable', {
        version: 1,
        element: { unit: 'cents', quantity: 'Pitch interval' },
        values: p.cents
      }).run({}).array;
      ops.set(
        n.id,
        [...table, 1200].map((c) => p.root * unitRatio(c))
      );
    }
    if (n.k === 'rate')
      ops.set(n.id, ApexTemporal.create({ op: 'rate', unit: 'ratio', quantity: 'Proportion' }));
    if (n.k === 'edge') ops.set(n.id, ApexTemporal.create({ op: 'cooldown', seconds: p.cool }));
  }
  order.length = 0;
  for (let l of G.links) {
    const a = index.get(l.a),
      b = index.get(l.b);
    if (!a || !b || !Object.hasOwn(ins(b), l.i)) fail('Unknown connection.');
    if (ports.has(l.b + '/' + l.i)) fail('An input accepts one source.');
    ports.add(l.b + '/' + l.i);
    let t = endpoint(G, a),
      want = ins(b)[l.i];
    if ((want === 'Reeds' || t === 'Reeds') && (want !== t || a.k !== 'coupling'))
      fail('Drive needs the complete Reed coupling signal.');
    if (t !== want && !(want === 'Number' && cls(t) === 'cc' && t !== 'Reeds'))
      fail(
        spec[a.k][0] +
          ' sends ' +
          t +
          '. ' +
          spec[b.k][0] +
          ' needs ' +
          want +
          '. ' +
          (cls(t) === 'cc' && cls(want) === 'cc' ? 'Insert Map Range.' : 'Choose a matching socket.')
      );
  }
  function visit(n) {
    if (stack.has(n.id)) fail('That cable creates a feedback loop. Use a forward path.');
    if (seen.has(n.id)) return;
    stack.add(n.id);
    G.links.filter((l) => l.b === n.id).forEach((l) => visit(index.get(l.a)));
    stack.delete(n.id);
    seen.add(n.id);
    order.push(n);
    types.set(n.id, endpoint(G, n));
  }
  const master = G.nodes.find((n) => n.k === 'out');
  if (master) {
    visit(master);
    for (const id of seen) paths.add(id);
  }
  G.nodes.forEach(visit);
  validateAssemblies(G, index);
  return { order, index, paths, ops, types, master, music: musicalRoutes(G, paths) };
}
function arrange(G) {
  const p = compile(G),
    level = new Map(),
    groups = [];
  for (let n of p.order) {
    let depth = Math.max(0, ...G.links.filter((l) => l.b === n.id).map((l) => level.get(l.a) + 1));
    level.set(n.id, depth);
    (groups[depth] ??= []).push(n);
  }
  groups.forEach((group, i) =>
    group.forEach((n, j) => {
      n.x = i * 226;
      n.y = (j - (group.length - 1) / 2) * 164 + 1000;
    })
  );
}
function snapshot() {
  return JSON.stringify({ g, selected, loop, room });
}
function push(before, refresh = true) {
  if (before === snapshot()) return;
  history9.push(before);
  if (history9.length > 60) history9.shift();
  future = [];
  if (refresh) buttons();
}
function undo(redo = false) {
  let a = redo ? future : history9,
    b = redo ? history9 : future;
  if (!a.length) return;
  b.push(snapshot());
  let t = JSON.parse(a.pop());
  const previous = g;
  g = t.g;
  selected = t.selected;
  if (t.room !== room) {
    room = t.room;
    rootView = null;
  }
  loop = t.loop;
  installGraph(compile(g), previous, true);
}
// Preserve the temporal state only when the entire upstream input is identical.
function installGraph(next, old, fit) {
  function signature(G, id) {
    const n = sourceBy(G, id);
    if (!n) return '';
    return JSON.stringify([
      n.id,
      n.k,
      n.p,
      G.links.filter((l) => l.b === id).map((l) => [l.i, signature(G, l.a)])
    ]);
  }
  for (const n of next.order)
    if (['edge', 'rate', 'coupling'].includes(n.k)) {
      if (plan.ops.has(n.id) && signature(old, n.id) === signature(g, n.id))
        next.ops.set(n.id, plan.ops.get(n.id));
      else gates.delete(n.id);
    }
  const prior = plan;
  plan = next;
  reconcilePads(old, prior);
  if (soloSource) solo = by(soloSource) ? processedExit(soloSource) : null;
  if (!by(solo)) solo = soloSource = null;
  wireSel = pending = null;
  selection.clear();
  if (!assembly(room)) room = null;
  if (room && !assembly(room).members.includes(selected)) selected = assembly(room).members[0];
  if (!by(selected) && !assembly(selected)) selected = visibleNodes()[0]?.id;
  if (!room && containerOf(selected)) selected = containerOf(selected).id;
  values.clear();
  syncRack();
  render(fit);
}
function change(fn, fit = false) {
  const before = snapshot(),
    prev = JSON.parse(before);
  let next;
  try {
    fn();
    if (first('motor')) g.engine = copy(first('motor').p.source);
    next = compile(g);
  } catch (e) {
    g = prev.g;
    selected = prev.selected;
    room = prev.room;
    installGraph(compile(g), prev.g, false);
    warn(e.message);
    return false;
  }
  push(before, false);
  installGraph(next, prev.g, fit);
  return true;
}
function replaceGraph(G) {
  alertTime = 0;
  let p = compile(G);
  if (G.nodes.every((n) => !n.x && !n.y)) arrange(G);
  stop();
  history9 = [];
  future = [];
  g = G;
  plan = p;
  reconcilePads();
  if (first('motor')) g.engine = copy(first('motor').p.source);
  room = rootView = null;
  selection.clear();
  tray = '';
  document.body.classList.remove('full', 'fold');
  selected = (first('motor') || activeScale() || first('map') || first('edge') || g.nodes[0])?.id;
  if (containerOf(selected)) selected = containerOf(selected).id;
  wireSel = pending = null;
  resetControls();
  render(true);
}
const rateModes = { signed: 'Signed', press: 'Press only', release: 'Release only', magnitude: 'Magnitude' };
const rateUnit = 'ratio/s';
function unitLabel(type) {
  return type === 'Rate' ? rateUnit : type === 'Ratio' ? 'ratio' : type === 'Auto' ? 'number' : type;
}
function mapRate(value, mode) {
  if (mode === 'release') return Math.max(0, -value);
  if (mode === 'press') return Math.max(0, value);
  if (mode === 'magnitude') return Math.abs(value);
  return value;
}
const mappedValue = (p, v) => wireMapValue({ fromLow: p.min, fromHigh: p.max, toLow: p.lo, toHigh: p.hi }, v);
const pitchRange = [16, 12000];
const socketBounds = {
  'Pitch offset': { suggested: [0, 700], permitted: centsBounds },
  Offset: { suggested: [0, 700], permitted: centsBounds },
  Pitch: { suggested: [90, 740], permitted: pitchRange },
  Cutoff: { suggested: [200, 8000], permitted: limits.cut },
  RPM: { suggested: ranges.RPM, permitted: limits.rpm },
  Level: { suggested: ranges.Ratio, permitted: limits.level },
  Pan: { suggested: ranges.Pan, permitted: limits.pan }
};
const socketRange = (n, i, kind) =>
  i === 'Degree' ? [0, n.p.cents.length] : socketBounds[i]?.[kind] || ranges[ins(n)[i]] || [0, 1];
function rangeOf(n, rateMode = 'signed') {
  if (n.k === 'rpm' && first('motor')?.p.extended) return [930, 10000];
  if (n.k === 'scale') return [n.p.root, n.p.root * 2];
  if (n.k === 'rate') return rateMode === 'signed' ? [-10, 10] : [0, 10];
  if (n.k === 'keys')
    return [
      0,
      Math.max(
        7,
        ...g.links.filter((l) => l.a === n.id && by(l.b).k === 'scale').map((l) => by(l.b).p.cents.length)
      )
    ];
  if (n.k === 'map') return [Math.min(n.p.lo, n.p.hi), Math.max(n.p.lo, n.p.hi)];
  return ranges[plan.types.get(n.id)] || ranges[out(n)] || [0, 1];
}
const destRange = (n, i) => socketRange(n, i, 'suggested');
function fitMapInput(map, source) {
  [map.p.min, map.p.max] = rangeOf(source, map.p.rateMode);
  if (map.p.min === map.p.max) map.p.min -= 1;
  if (source.k === 'rate') map.p.rateMode ??= 'signed';
}
function connect(a, b, i) {
  let A = by(a),
    B = by(b);
  if (!A || !B) return;
  let from = plan.types.get(a),
    to = ins(B)[i];
  if (a === b) {
    warn('A node cannot feed itself.');
    return;
  }
  if ((from === 'Reeds' || to === 'Reeds') && from !== to) {
    warn('Connect Reed coupling directly to a register Drive input.');
    return;
  }
  if ((to === 'cents' || from === 'cents' || centsMath.includes(B.k)) && from !== to &&
      !(A.k === 'map' && from === 'Auto') && to !== 'Number') {
    warn('Cannot connect ' + unitLabel(from) + ' to ' + unitLabel(to) + '. Use an explicit Map Range.');
    return;
  }
  const insert = from !== to && to !== 'Number' && cls(from) === 'cc' && cls(to) === 'cc' && A.k !== 'map';
  const ok = change(() => {
    releaseAutomation(b);
    releaseAutomation(a);
    g.links = g.links.filter((l) => l.b !== b || l.i !== i);
    if (insert) {
      const id = newid(),
        [min, max] = rangeOf(A),
        [lo, hi] = destRange(B, i);
      g.nodes.push(
        node('map', id, {
          min,
          max,
          lo,
          hi,
          autoIn: true,
          autoOut: true,
          ...(A.k === 'rate' ? { rateMode: 'signed' } : {})
        })
      );
      g.links.push(link(a, id, 'Value'), link(id, b, i));
      selected = id;
      const m = by(id);
      placeControl(m, (A.x + B.x) / 2, Math.max(A.y, B.y) + 170);
      if (room) assembly(room).members.push(id);
    } else {
      if (B.k === 'map' && B.p.autoIn) fitMapInput(B, A);
      if (A.k === 'map' && A.p.autoOut && !g.links.some((l) => l.a === a)) [A.p.lo, A.p.hi] = destRange(B, i);
      g.links.push(link(a, b, i));
      selected = A.k === 'map' ? a : b;
    }
  }, insert);
  if (ok && insert)
    warn('Inserted Map Range for ' + from + ' → ' + to + '. Edit the endpoints in the inspector.', false);
}
function newid() {
  let id;
  do {
    id = 'n' + ++uid;
  } while (by(id) || assembly(id));
  return id;
}
