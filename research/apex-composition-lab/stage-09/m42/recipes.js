function builder42(title) {
  const d = graph(title, [], []);
  const add = (kind, id, p) => { d.nodes.push(node(kind, id, p)); return id; };
  const wire = (a, b, i, o) => d.links.push(link(a, b, i, o));
  return { d, add, wire };
}
function addPublish42(a, dir, n, port, label) {
  const bindings = a.interface ??= [];
  const existing = new Set(bindings.map(p => p.id));
  const history = Number.isSafeInteger(a.portSerial) && a.portSerial >= 0 && a.portSerial < 1e9 ? a.portSerial : 0;
  let last = Math.max(history, ...bindings.map(p => Number(p.id.slice(1))).filter(Number.isSafeInteger));
  if (last >= Number.MAX_SAFE_INTEGER) throw Error('Published socket ID limit reached.');
  while (existing.has('p' + (last + 1))) last++;
  a.portSerial = last + 1;
  const id = 'p' + a.portSerial;
  bindings.push({id, dir, n, port, label});
  return id;
}
function driveReeds42(b, suffix, name) {
  const start = b.d.nodes.length;
  const add = (kind, id, params) => b.add(kind, id + suffix, params);
  const wire = b.wire;
  const trans = add('transpose', 'transpose');
  const octave = add('octave', 'octave');
  const noteLo = add('noteMode', 'noteleft'), noteHi = add('noteMode', 'noteright');
  const pitchLo = add('transpose', 'fineleft'), pitchHi = add('transpose', 'fineright');
  const gain = add('ratioProduct', 'primary', {gain: .35});
  const left = add('roots', 'leftbank'), right = add('roots', 'rightbank', {profile: 'extension'});
  const fill = add('reedFill', 'weight'), gainHi = add('ratioProduct', 'highgain');
  const lo = add('reedSample', 'low'), hi = add('reedSample', 'high', {profile: 'extension'});
  const sum = add('mix', 'hands', {a: 1, b: 1});
  wire(trans, octave, 'Pitch');
  wire(octave, noteLo, 'Pitch'); wire(octave, noteHi, 'Pitch', 'unfolded');
  wire(noteLo, pitchLo, 'Pitch'); wire(noteHi, pitchHi, 'Pitch');
  wire(pitchLo, lo, 'Pitch'); wire(pitchHi, hi, 'Pitch');
  wire(gain, lo, 'Gain'); wire(gainHi, hi, 'Gain');
  wire(left, lo, 'Bank'); wire(right, hi, 'Bank');
  wire(left, fill, 'Bank'); wire(pitchHi, fill, 'Pitch');
  wire(gain, gainHi, 'A'); wire(fill, gainHi, 'B');
  wire(lo, sum, 'A'); wire(hi, sum, 'B');
  const group = {
    id: 'reeds' + suffix, name, icon: 'wave', x: 540, y: 1070,
    members: b.d.nodes.slice(start).map((n) => n.id),
    exposed: [{id:gain,key:'gain'}, {id:fill,key:'fill'}], interface: []
  };
  (b.d.groups ??= []).push(group);
  addPublish42(group, 'in', trans, 'Pitch', 'Pitch');
  addPublish42(group, 'in', trans, 'Interval', 'Transpose');
  addPublish42(group, 'in', gain, 'A', 'Expression');
  addPublish42(group, 'in', gain, 'B', 'Level');
  group.mainOut = addPublish42(group, 'out', sum, 'out', 'Mix');
  return { trans, octave, pitchLo, pitchHi, gain, gainHi, lo, hi, sum, group };
}
function layout42(d) {
  arrange(d);
  const depth = new Map(), count = new Map();
  const groupAt = (id) => d.groups?.find((a) => a.members.includes(id))?.id || id;
  const visible = [...d.nodes.filter((n) => groupAt(n.id) === n.id), ...(d.groups || [])];
  for (const n of compile(d).order) {
    const id = groupAt(n.id);
    const incoming = d.links.filter((l) => groupAt(l.b) === id && groupAt(l.a) !== id);
    depth.set(id, Math.max(0, ...incoming.map((l) => (depth.get(groupAt(l.a)) ?? -1) + 1)));
  }
  for (const n of visible) {
    const x = depth.get(n.id);
    const row = count.get(x) || 0;
    n.x = x * 220;
    n.y = 800 + row * 205;
    count.set(x, row + 1);
  }
  return d;
}
function six42() {
  const b=builder42('Six-node Bayan'), {d,add,wire}=b;
  add('constantHz','pitch',{hz:600}); add('octave','octave');
  add('reedSample','low'); add('reedSample','high',{profile:'extension',gain:.12});
  add('mix','hands',{a:1,b:1}); add('out','final');
  wire('pitch','octave','Pitch'); wire('octave','low','Pitch'); wire('octave','high','Pitch','unfolded');
  wire('low','hands','A'); wire('high','hands','B'); wire('hands','final','In');
  return layout42(d);
}
function drive42(mode = 'drive') {
  if (mode === 'six') return six42();
  const names = {
    drive: drivePack ? 'Volkswagen · ElectroBayan' : 'Open road · ElectroBayan',
    pair: 'Two Bayans · RPM and road', shared:'Two Bayans · shared controllers', offset: 'One Bayan · RPM plus road',
    manual: 'Bayan without a car', slip: 'Slip-driven Bayan · manual test',
    third: 'Third register · independent voice', instrument: 'Bayan · musical inputs'
  };
  const b = builder42(names[mode]), {d, add, wire} = b;
  const reeds = driveReeds42(b, '', 'ElectroBayan');
  const {trans, gain, sum, group} = reeds;
  const output = add('out', 'final');
  if (mode === 'instrument') {
    // A disconnected Pitch visibly falls back to a local pitch source after insertion.
    const hz = add('constantHz', 'pitch');
    wire(hz, trans, 'Pitch');
    wire(sum, output, 'In');
    return layout42(d);
  }
  if (['manual', 'slip', 'third'].includes(mode)) {
    if (mode === 'slip') {
      const test = add('slipTest', 'slip');
      const abs = add('absoluteSlip', 'magnitude');
      const hz = add('map', 'slippitch', {min: 0, max: .3, lo: 110, hi: 440, unit: 'Hz'});
      const level = add('map', 'sliplevel', {min: 0, max: .3, lo: 0, hi: 1, unit: 'Ratio'});
      wire(test, abs, 'Input');
      wire(abs, hz, 'Value'); wire(hz, trans, 'Pitch');
      wire(abs, level, 'Value'); wire(level, gain, 'A');
    } else {
      const base = add('constantHz', 'pitch', {hz: 220});
      const expression = add('constantRatio', 'expression', {value: .62});
      wire(base, trans, 'Pitch'); wire(expression, gain, 'A');
    }
    let end = sum;
    if (mode === 'third') {
      const newPitch = add('transpose', 'fifth', {interval: 701.955});
      const third = add('reedSample', 'third', {profile: 'extension', gain: .12});
      const blend = add('mix', 'blend', {a: 1, b: .65});
      group.members.push(newPitch, third, blend);
      wire(reeds.pitchLo, newPitch, 'Pitch'); wire(newPitch, third, 'Pitch');
      wire(sum, blend, 'A'); wire(third, blend, 'B');
      group.interface.find((p) => p.dir === 'out').n = blend;
      addPublish42(group, 'out', third, 'out', 'Third register tap');
      end = blend;
    }
    wire(end, output, 'In');
    return layout42(d);
  }
  d.driveEdition = 4;
  const motor = add('motor', 'car', {source: copy(factorySource), dg: !!drivePack, wired: true});
  const rpm = add('rpm', 'rpm'), ignition = add('ignition', 'running');
  const firing = add('firing', 'fire'), throttle = add('throttle', 'opening');
  const pressure = add('pressureCurve', 'pressure');
  const cabin = add('cabin', 'seat'), mix = add('mix', 'sum', {a: 1, b: 1});
  wire(rpm, firing, 'RPM'); wire(ignition, firing, 'Enable'); wire(rpm, motor, 'RPM');
  wire(firing, trans, 'Pitch'); wire(throttle, pressure, 'Input'); wire(pressure, gain, 'A');
  group.members.push(cabin);
  group.interface.find(p => p.id === group.mainOut).n = cabin;
  wire(sum, cabin, 'In'); wire(cabin, mix, 'B'); wire(motor, mix, 'A');
  let end = mix;
  if (['pair','offset','shared'].includes(mode)) {
    const speed = mode === 'shared' ? null : add('speed', 'speed');
    if (mode === 'offset') {
      const map = add('map', 'roadcents', {min:0, max:200, lo:0, hi:700, unit:'cents'});
      wire(speed, map, 'Value'); wire(map, trans, 'Interval');
    } else {
      const other = driveReeds42(b, 'road', 'Road Bayan');
      let fire = firing;
      if (mode !== 'shared') {
        const map = add('map', 'roadrpm', {min:0, max:200, lo:930, hi:6500, unit:'RPM'});
        fire = add('firing', 'roadfire');
        wire(speed,map,'Value'); wire(map,fire,'RPM'); wire(ignition,fire,'Enable');
      }
      const roadCabin = add('cabin', 'roadseat');
      end = add('mix', 'roadmix', {a:1,b:.32});
      wire(fire, other.trans, 'Pitch'); wire(pressure, other.gain, 'A');
      other.group.members.push(roadCabin);
      other.group.interface.find(p => p.id === other.group.mainOut).n = roadCabin;
      wire(other.sum, roadCabin, 'In'); wire(mix, end, 'A'); wire(roadCabin, end, 'B');
    }
  }
  wire(end, output, 'In');
  return layout42(d);
}
const examples42 = {
  six: ['Six-node Bayan','A constant, two separately pitched reeds, a mix and Output.'],
  shared: ['Two Bayans · shared controllers','Both follow the same pitch and expression, with independent processing.'],
  manual: ['Bayan without a car', 'Play notes with the engine off. Edit pitch and expression.'],
  drive: ['Original VW drive', 'Follow the firing frequency and pressure curve through the graph.'],
  slip: ['Slip-driven Bayan', 'Signed manual test → absolute slip → pitch and level.'],
  third: ['Third register', 'A separately transposed voice and a published tap.'],
  pair: ['Two Bayans · RPM and road', 'Hear two independent Bayans with the restored drive.'],
  offset: ['One Bayan · RPM plus road', 'Add speed-controlled transposition to the driving patch.']
};
function open42(id) {
  const d = drive42(id);
  confirmProject(examples42[id][0], () => {
    stop(); home();
    change(() => {g = d; selected = d.groups?.[0]?.id || d.nodes[0].id;}, true);
  }, d);
}
