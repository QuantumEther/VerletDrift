// Library resources are session-local. A patch stores identifiers and mapping
// settings. Two sampler instances can share these buffers without sharing voices.
const libraryBanks = new Map(),
  libraryEngines = new Map();
let libraryBudget = 256 * 1024 * 1024;
let preferredBank = null,
  preferredEngine = null,
  libraryTask = null,
  auditioner = null;
let libraryReport = { notes: [], pending: [], errors: [], seconds: 0 };
const libraryBytes = () => [...libraryBanks.values()].reduce((sum, b) => sum + b.bytes, 0);
const bytesOf = (b) => b.length * b.numberOfChannels * 4;
const pauseImport = () => new Promise((resolve) => setTimeout(resolve, 0));
const audioWork = (job, task) => {
  if (!task.worker) {
    const url = URL.createObjectURL(new Blob([assets.bankWorker], { type: 'text/javascript' }));
    task.worker = new Worker(url);
    URL.revokeObjectURL(url);
  }
  return new Promise((resolve, reject) => {
    task.worker.onmessage = ({ data }) => (data.error ? reject(Error(data.error)) : resolve(data.value));
    task.worker.onerror = () => reject(Error('Sample analysis worker failed.'));
    task.worker.postMessage(job, [job.pcm.buffer]);
  });
};
const checkImport = (task) => {
  if (task.cancelled) throw Error('Import cancelled.');
};
function strongestChannel(b) {
  let best = null,
    energy = 0;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const x = b.getChannelData(c);
    let e = 0;
    for (let i = 0; i < x.length; i += 17) e += x[i] ** 2;
    e /= Math.ceil(x.length / 17);
    if (e > energy) {
      best = x;
      energy = e;
    }
  }
  if (energy <= 1e-8) throw Error('Silent recording.');
  return best;
}
async function inspectPitch(buffer, embedded, name, task) {
  const x = strongestChannel(buffer);
  const step = Math.max(1, Math.floor(buffer.sampleRate / 8000));
  const length = Math.min(Math.floor(x.length / step), 3200);
  const start = Math.max(0, Math.floor((x.length - length * step) * 0.5));
  const pcm = Float32Array.from({ length }, (_, i) => {
    let a = 0;
    for (let j = 0; j < step; j++) a += x[start + i * step + j];
    return a / step;
  });
  const a = await audioWork({ kind: 'pitch', pcm, sr: buffer.sampleRate / step }, task);
  checkImport(task);
  const n = BankFormat.filename(name);
  if (embedded !== null)
    return {
      root: BankFormat.hz(embedded),
      nominal: BankFormat.hz(Math.round(embedded)),
      source: 'WAV unity note',
      measured: a.root,
      confidence: a.confidence
    };
  if (n !== null) {
    const nominal = BankFormat.hz(n);
    const close = a.root && !a.uncertain && Math.abs(BankFormat.cents(a.root, nominal)) <= 55;
    return {
      root: close ? a.root : nominal,
      nominal,
      source: close ? 'Filename + measured' : 'Filename',
      measured: a.root,
      confidence: a.confidence,
      warning: a.root && !close ? 'Pitch estimate disagrees with filename. Check the root.' : ''
    };
  }
  // Periodicity alone cannot disambiguate a reed whose strongest partial
  // is an octave above the fundamental. Require confirmation for unnamed audio.
  return {
    root: null,
    nominal: null,
    measured: a.root,
    confidence: a.confidence,
    source: 'Needs root',
    warning: 'Confirm the estimate or enter the original pitch.'
  };
}
function ordinaryLoop(b, root) {
  // Select an integer number of periods within the sustain region. Tail
  // crossfade reuses the pre-roll preceding loopStart on every channel.
  if (!BankFormat.validHz(root) || b.duration < 0.35) return null;
  const period = b.sampleRate / root;
  const start = Math.round(b.length * 0.3),
    cycles = Math.floor((b.length * 0.5) / period);
  const end = start + Math.round(cycles * period),
    fade = Math.round(Math.min(b.sampleRate * 0.035, start * 0.5));
  if (cycles < 4 || fade < 4) return null;
  const reference = strongestChannel(b);
  let ab = 0,
    aa = 0,
    bb = 0;
  for (let i = 0; i < fade; i++) {
    const a = reference[start - fade + i],
      z = reference[end - fade + i];
    ab += a * z;
    aa += a * a;
    bb += z * z;
  }
  if (ab / Math.sqrt(Math.max(1e-15, aa * bb)) < 0.7 || aa / fade < 1e-6 || bb / fade < 1e-6) return null;
  const out = ctx.createBuffer(b.numberOfChannels, end, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const x = b.getChannelData(c),
      y = out.getChannelData(c);
    y.set(x.subarray(0, end));
    for (let i = 0; i < fade; i++) {
      const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / (fade - 1));
      y[end - fade + i] = x[end - fade + i] * (1 - w) + x[start - fade + i] * w;
    }
  }
  return { buffer: out, start: start / b.sampleRate, end: end / b.sampleRate };
}
async function readRecording(file, task, maxBytes = 40000000) {
  checkImport(task);
  if (file.size > maxBytes || file.size < 16) throw Error('Recording exceeds size limit or is empty.');
  const bytes = await file.arrayBuffer();
  const id = await BankFormat.digest(bytes);
  rememberHash(file, id);
  const pitch = BankFormat.embedded(bytes);
  checkImport(task);
  return { id, pitch, bytes };
}
async function decodeRecording(source, task) {
  const b = await ctx.decodeAudioData(source.bytes);
  checkImport(task);
  if (!Number.isFinite(b.duration) || b.duration < 0.025 || b.numberOfChannels > 8)
    throw Error('Invalid recording length or channel count.');
  return b;
}
async function identity(kind, keys) {
  return BankFormat.hashText(JSON.stringify([kind, ...keys.slice().sort(BankFormat.order)]));
}
function installBank(bank) {
  if (!libraryBanks.has(bank.id)) {
    if (libraryBytes() + bank.bytes > libraryBudget)
      throw Error('Library memory limit reached. Enable large collections and rescan.');
    libraryBanks.set(bank.id, bank);
  }
  return libraryBanks.get(bank.id);
}
function reportBank(task, bank) {
  task.ready.push(bank);
  task.report.notes.push(
    bank.name +
      ' · ' +
      bank.entries.length +
      ' decoded · ' +
      bank.entries.filter((e) => e.root).length +
      ' pitched'
  );
}
async function ordinaryBank(items, label, task, single = false) {
  if (!items.length || items.length > 512) throw Error('Choose from 1 to 512 recordings per bank.');
  const sources = [];
  for (const { file, path, reference } of items) {
    checkImport(task);
    progressLibrary('Reading ' + file.name);
    try {
      sources.push({ file, path, reference, source: await readRecording(file, task) });
    } catch (e) {
      task.report.errors.push(file.name + ' · ' + e.message);
    }
    // Hash sequentially and drop the read buffer. Decode once identities are known.
    if (sources.length) sources.at(-1).source.bytes = null;
    await pauseImport();
  }
  const id = await identity(single ? 'recording' : 'ordinary', [...new Set(sources.map((x) => x.source.id))]);
  if (libraryBanks.has(id)) return libraryBanks.get(id);
  const bank = { id, kind: single ? 'recording' : 'ordinary', name: label, entries: [], bytes: 0 };
  const seen = new Set();
  for (const { file, path, reference, source } of sources.sort((a, b) => BankFormat.order(a.path, b.path))) {
    checkImport(task);
    if (seen.has(source.id)) continue;
    seen.add(source.id);
    progressLibrary('Decoding ' + file.name);
    try {
      source.bytes = await file.arrayBuffer();
      const raw = await decodeRecording(source, task);
      if (raw.duration > 30) throw Error('Choose ordinary samples up to 30 seconds.');
      const info =
        reference && source.pitch === null
          ? {
              root: reference.root,
              nominal: reference.root,
              source: reference.partial ? 'Reference partial · one shot' : 'Note table',
              measured: null,
              confidence: null
            }
          : await inspectPitch(raw, source.pitch, file.name, task);
      if (reference?.partial) bank.oneShot = true;
      const sustain = reference?.partial ? null : ordinaryLoop(raw, info.root);
      const bytes = bytesOf(raw) + (sustain ? bytesOf(sustain.buffer) : 0);
      if (libraryBytes() + bank.bytes + bytes > libraryBudget) throw Error('Library memory limit reached.');
      bank.bytes += bytes;
      bank.entries.push({
        key: source.id,
        name: file.name.slice(0, 160),
        path: path.slice(0, 320),
        raw,
        sustain,
        ...info,
        ...BankFormat.variant(file.name)
      });
    } catch (e) {
      task.report.errors.push(file.name + ' · ' + e.message);
    } finally {
      source.bytes = null;
    }
    await pauseImport();
  }
  checkImport(task);
  if (!bank.entries.length) throw Error('No usable recordings. Existing banks retained.');
  // Use only decoded sources for identity. This also makes failed replacement
  // and a later successful scan of the same files distinguishable.
  bank.id = await identity(
    bank.kind,
    bank.entries.map((e) => e.key)
  );
  return installBank(bank);
}
async function leftBank(item, task) {
  const source = await readRecording(item.file, task, 140000000);
  const id = await identity('left', [source.id]);
  if (libraryBanks.has(id)) return libraryBanks.get(id);
  const raw = await decodeRecording(source, task);
  if (Math.abs(raw.duration - 502.87) > 1)
    throw Error('Expected the original Bayan take, approximately 502.87 s.');
  const bank = { id, name: 'Bayan · Left hand', kind: 'left', bytes: 0, entries: [] };
  for (const def of EB_DEFS) {
    checkImport(task);
    progressLibrary('Preparing ' + def.n);
    const { buffer } = ebMakeLoop(raw, def);
    bank.bytes += bytesOf(buffer);
    bank.entries.push({
      key: await BankFormat.hashText(source.id + ':' + def.t),
      sourceKeys: [source.id],
      name: item.file.name.slice(0, 160) + ' · ' + def.t + ' s',
      path: item.path.slice(0, 320),
      root: def.f,
      nominal: def.f,
      source: 'Production tonal group',
      raw: buffer,
      sustain: { buffer, start: 0, end: buffer.duration }
    });
    await pauseImport();
  }
  checkImport(task);
  return installBank(bank);
}
async function rightBank(item, paths, task) {
  const manifest = await BankFormat.manifest(item.file);
  const notes = Object.entries(manifest?.notes || {});
  if (!notes.length || notes.length > 128 || Array.isArray(manifest?.notes))
    throw Error('Invalid instrument.json notes.');
  const bank = { name: 'Bayan · Right hand', kind: 'right', bytes: 0, entries: [] };
  for (const [key, n] of notes) {
    checkImport(task);
    progressLibrary('Preparing right hand · MIDI ' + key);
    try {
      const m = Number(key),
        root = Number(n.estimated_hz),
        nominal = BankFormat.hz(m);
      if (
        !Number.isInteger(m) ||
        m < 0 ||
        m > 127 ||
        root < 20 ||
        root > 6000 ||
        !Number.isFinite(root) ||
        Math.abs(BankFormat.cents(root, nominal)) > 80
      )
        throw Error('Invalid manifest pitch.');
      const loop = BankFormat.resolve(paths, item.path, n.selected_loop);
      const purified = BankFormat.resolve(paths, item.path, n.purified);
      const l = await readRecording(loop, task),
        p = await readRecording(purified, task);
      const id = await BankFormat.hashText(JSON.stringify([m, root, l.id, p.id]));
      const shared = [...libraryBanks.values()]
        .flatMap((b) => (b.kind === 'right' ? b.entries : []))
        .find((e) => e.key === id);
      if (shared) {
        bank.entries.push(shared);
        continue;
      }
      const raw = await decodeRecording(l, task),
        clean = loop === purified ? raw : await decodeRecording(p, task);
      if (raw.duration < 0.08 || raw.duration > 10 || clean.duration > 30)
        throw Error('Invalid loop or purified duration.');
      if (rbRMS(raw) <= 0.0001) throw Error('Silent loop.');
      const source = clean.duration * root < 8 ? raw : clean;
      const mono = new Float32Array(source.length);
      const energies = [];
      for (let c = 0; c < source.numberOfChannels; c++) {
        const input = source.getChannelData(c);
        let energy = 0;
        for (let i = 0; i < input.length; i++) {
          mono[i] += input[i] / source.numberOfChannels;
          energy += input[i] ** 2;
        }
        energies.push(energy);
      }
      const max = Math.max(...energies);
      let energy = 0;
      for (const x of mono) energy += x * x;
      if (energy < max * 0.25) mono.set(source.getChannelData(energies.indexOf(max)));
      if (!(max / source.length > 1e-8)) throw Error('Silent purified source.');
      const texture = await audioWork(
        { kind: 'right', pcm: mono, sr: source.sampleRate, root, midi: m },
        task
      );
      const prepared = buffer(texture.pcm, source.sampleRate);
      const bytes = bytesOf(raw) + bytesOf(prepared);
      if (libraryBytes() + bank.bytes + bytes > libraryBudget) throw Error('Library memory limit reached.');
      bank.bytes += bytes;
      bank.entries.push({
        key: id,
        sourceKeys: [l.id, p.id],
        name: loop.name.slice(0, 160),
        path: (BankFormat.parent(item.path) + n.selected_loop).slice(0, 320),
        root,
        nominal,
        source: 'Instrument manifest',
        raw,
        scale: Math.min(4, 0.075 / rbRMS(prepared)),
        sustain: { buffer: prepared, start: 0, end: prepared.duration }
      });
    } catch (e) {
      task.report.errors.push(bank.name + ' · MIDI ' + key + ' · ' + e.message);
    }
    await pauseImport();
  }
  checkImport(task);
  if (!bank.entries.length) throw Error('No complete right-hand notes. Existing bank retained.');
  bank.id = await identity(
    'right',
    bank.entries.map((e) => e.key)
  );
  return installBank(bank);
}
const isBank = (n) => n?.k === 'voice' && n.p.sound === 'Bank';
const bankFor = (n) => libraryBanks.get(n?.p.bankRef?.id);
function bankRef(b) {
  return { id: b.id, name: b.name, path: b.entries[0].path };
}
function applyBank(b, n) {
  n.p.sound = 'Bank';
  n.p.bankRef = bankRef(b);
  n.p.bankRoots = {};
  n.p.bankPitch = Object.fromEntries(
    b.entries
      .filter((e) => e.root)
      .map((e) => [e.key, [e.root, e.nominal || e.root, e.velocity ?? null, e.variation ?? 0]])
  );
  n.p.bankVelocity = 96;
  n.p.bankMode = b.kind === 'recording' || b.oneShot ? 'once' : 'sustain';
  n.p.bankSpan = b.kind === 'left' || b.kind === 'right' ? 1200 * Math.log2(2.2) : 1200;
}
function validateBank(p) {
  const ref = p.bankRef,
    roots = p.bankRoots,
    pitches = p.bankPitch;
  return (
    ref &&
    /^[a-f0-9]{64}$/.test(ref.id) &&
    typeof ref.name === 'string' &&
    ref.name.length <= 160 &&
    typeof ref.path === 'string' &&
    ref.path.length <= 320 &&
    ['once', 'sustain', 'original'].includes(p.bankMode) &&
    Number.isFinite(p.bankSpan) &&
    p.bankSpan >= 0 &&
    p.bankSpan <= 2400 &&
    Number.isInteger(p.bankVelocity) &&
    p.bankVelocity >= 1 &&
    p.bankVelocity <= 127 &&
    roots &&
    typeof roots === 'object' &&
    !Array.isArray(roots) &&
    Object.keys(roots).length <= 512 &&
    Object.entries(roots).every(([key, f]) => /^[a-f0-9]{64}$/.test(key) && BankFormat.validHz(f)) &&
    pitches &&
    typeof pitches === 'object' &&
    !Array.isArray(pitches) &&
    Object.keys(pitches).length <= 512 &&
    Object.entries(pitches).every(
      ([key, pair]) =>
        /^[a-f0-9]{64}$/.test(key) &&
        Array.isArray(pair) &&
        pair.length === 4 &&
        pair.slice(0, 2).every(BankFormat.validHz) &&
        (pair[2] === null || (Number.isInteger(pair[2]) && pair[2] >= 1 && pair[2] <= 127)) &&
        Number.isInteger(pair[3]) &&
        pair[3] >= 0 &&
        pair[3] <= 99999
    )
  );
}
function entriesFor(n, b, r) {
  if (r.mappedBank === b && r.mappedPitch === n.p.bankPitch) return r.mappedEntries;
  if (r.mappedBank === b && JSON.stringify(r.mappedPitch) === JSON.stringify(n.p.bankPitch)) {
    r.mappedPitch = n.p.bankPitch;
    return r.mappedEntries;
  }
  r.mappedBank = b;
  r.mappedPitch = n.p.bankPitch;
  r.mappedEntries = b.entries.map((e) => {
    const saved = n.p.bankPitch[e.key];
    return saved ? { ...e, root: saved[0], nominal: saved[1], velocity: saved[2], variation: saved[3] } : e;
  });
  return r.mappedEntries;
}
function fittedTonic(b, tonic, degrees) {
  const max = ['left', 'right'].includes(b.kind) ? 1200 * Math.log2(2.2) : 1200;
  const roots = b.entries.filter((e) => e.root).map((e) => e.root);
  if (!roots.length) return tonic;
  const distances = (f) =>
    [...degrees, 1200].map((c) => Math.min(...roots.map((root) => Math.abs(BankFormat.cents(f, root) + c))));
  if (distances(tonic).every((d) => d <= max)) return tonic;
  let best = tonic,
    cost = Infinity;
  for (let octave = -4; octave <= 4; octave++) {
    const f = tonic * 2 ** octave;
    if (f < 16 || f > 1600) continue;
    const score = distances(f).reduce((sum, d) => sum + d + (d > max ? 10000 : 0), 0) + Math.abs(octave);
    if (score < cost) {
      cost = score;
      best = f;
    }
  }
  return best;
}
function applyPreferred(G, id) {
  if (['rast', 'hijaz', 'custom', 'live', 'drive'].includes(id) && libraryBanks.has(preferredBank)) {
    const n = G.nodes.find((n) => n.k === 'voice');
    if (n) {
      const b = libraryBanks.get(preferredBank),
        scale = G.nodes.find((x) => x.k === 'scale');
      applyBank(b, n);
      if (scale) scale.p.root = fittedTonic(b, scale.p.root, scale.p.cents);
    }
  }
  const m = G.nodes.find((n) => n.k === 'motor');
  if (m && libraryEngines.has(preferredEngine)) m.p.source = libraryEngines.get(preferredEngine).ref;
  return G;
}
