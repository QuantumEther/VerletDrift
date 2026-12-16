// Immutable prepared takes are session resources. Only the graph owns voices.
const isRegister = (n) => n?.k === 'foundation' || n?.k === 'extension';
const driveSeed =
  Number(new URLSearchParams(location.search).get('seed') ?? crypto.getRandomValues(new Uint32Array(1))[0]) >>>
  0;
const reedSets = new Map();
const factorySource = drivePack
  ? { kind: 'file', name: 'VW · base.wav', digest: drivePack.digest }
  : { kind: 'fixture', name: 'Generated demo' };
const takeBytes = (i) => {
  const s = drivePack.media[i];
  return (Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : bytes(s)).buffer;
};
const decodeTake = (i) => ctx.decodeAudioData(takeBytes(i));
function reedProject() {
  const d = graph(
    'ElectroBayan',
    [
      node('rpm', 'rpm'),
      node('throttle', 'opening'),
      node('coupling', 'resolver'),
      node('foundation', 'low'),
      node('extension', 'high'),
      node('mix', 'hands', { a: 1, b: 1 }),
      node('cabin', 'seat'),
      node('out', 'final')
    ],
    [
      link('rpm', 'resolver', 'RPM'),
      link('opening', 'resolver', 'Throttle'),
      link('resolver', 'low', 'Drive'),
      link('resolver', 'high', 'Drive'),
      link('low', 'hands', 'A'),
      link('high', 'hands', 'B'),
      link('hands', 'seat', 'In'),
      link('seat', 'final', 'In')
    ]
  );
  d.groups = [
    {
      id: 'reeds',
      name: 'ElectroBayan',
      icon: 'wave',
      members: ['resolver', 'low', 'high', 'hands', 'seat'],
      exposed: ['primary', 'fill', 'harmonic', 'centsShift'].map((key) => ({ id: 'resolver', key })),
      x: 238,
      y: 1134
    }
  ];
  arrange(d);
  return d;
}
function originalDrive() {
  const d = reedProject();
  d.name = drivePack ? 'Volkswagen · ElectroBayan' : 'Open road · Generated duet';
  d.driveEdition = 4;
  const car = node('motor', 'car', { source: copy(factorySource), dg: !!drivePack, wired: true });
  d.nodes.unshift(car, node('mix', 'sum', { a: 1, b: 1 }));
  d.links.pop();
  d.links.push(link('rpm', 'car', 'RPM'));
  d.links.push(link('car', 'sum', 'A'), link('seat', 'sum', 'B'), link('sum', 'final', 'In'));
  for (const [id, x, y] of [
    ['car', 238, 947],
    ['sum', 480, 1032],
    ['final', 718, 1044],
    ['rpm', 0, 1010],
    ['opening', 0, 1200]
  ])
    Object.assign(sourceBy(d, id), { x, y });
  return d;
}

function demoReeds() {
  function anchor(f, high) {
    const cycles = Math.ceil(f * 2),
      n = Math.round((ctx.sampleRate * cycles) / f);
    const x = Float32Array.from({ length: n }, (_, i) => {
      const t = (2 * Math.PI * cycles * i) / n;
      return (
        0.084 *
        (Math.sin(t) + 0.46 * Math.sin(2 * t) + 0.3 * Math.sin((high ? 5 : 3) * t)) *
        (1 + 0.08 * Math.sin((12 * Math.PI * i) / n))
      );
    });
    return { f, buffer: buffer(x, ctx.sampleRate), scale: 1 };
  }
  return {
    foundation: EB_DEFS.map((d) => anchor(d.f, false)),
    extension: Array.from({ length: 29 }, (_, i) => anchor(BankFormat.hz(35 + 2 * i), true))
  };
}

function bankOf(n) {
  const library = libraryBanks.get(n.p.collection);
  if (library && !reedSets.has(n.p.collection)) {
    const bank = compatibleReeds(library).map((e) => ({
      f: e.root,
      buffer: e.sustain.buffer,
      scale: e.scale ?? 1,
      start: e.sustain.start,
      end: e.sustain.end
    }));
    reedSets.set(n.p.collection, { foundation: bank, extension: bank });
  }
  const banks = reedSets.get(n.p.collection);
  return banks?.[n.k] || [];
}
function textureInput(source) {
  const x = new Float32Array(source.length);
  let strongest,
    max = 0,
    e = 0;
  for (let c = 0; c < source.numberOfChannels; c++) {
    const a = source.getChannelData(c);
    let energy = 0;
    for (let i = 0; i < a.length; i++) {
      x[i] += a[i] / source.numberOfChannels;
      energy += a[i] * a[i];
    }
    if (energy > max) {
      strongest = a;
      max = energy;
    }
  }
  if (!max) throw Error('Silent purified recording');
  for (const v of x) e += v * v;
  return e < max * 0.25 ? strongest.slice() : x;
}
let preparingReeds;
async function prepareReeds() {
  if (!reedSets.has('generated')) reedSets.set('generated', demoReeds());
  if (!drivePack || reedSets.has(drivePack.identity)) return;
  return (preparingReeds ??= buildTextures().finally(() => {
    preparingReeds = null;
  }));
}
async function buildTextures() {
  const task = {},
    foundation = [],
    extension = [];
  let role = 'Left long take';
  try {
    if (busy) {
      busy = 'Left hand…';
      buttons();
    }
    const left = await decodeTake(drivePack.left);
    if (Math.abs(left.duration - 502.87) > 1) throw Error('Unexpected duration');
    for (const [i, d] of EB_DEFS.entries()) {
      const base = ebMakeLoop(left, d);
      const { pcm } = await audioWork(
        {
          kind: 'left',
          root: d.f,
          pcm: base.source,
          sr: ctx.sampleRate,
          seed: (driveSeed + Math.imul(i + 1, 2654435761)) >>> 0
        },
        task
      );
      foundation.push({ f: d.f, base: base.buffer, buffer: buffer(pcm, ctx.sampleRate), scale: 1 });
    }
    role = 'Extension';
    const queue = drivePack.notes.slice();
    async function prepareRight(worker) {
      while (queue.length) {
        const [m, f, loop, pur] = queue.shift();
        const noteRole = 'Right hand · MIDI ' + m;
        try {
          const b = await decodeTake(loop),
            p = await decodeTake(pur);
          if (b.duration < 0.08 || b.duration > 10 || rbRMS(b) <= 0.0001) throw Error('Invalid selected loop');
          const x = textureInput(p.duration * f < 8 ? b : p);
          const { pcm } = await audioWork(
            { kind: 'right', root: f, midi: m, pcm: x, sr: ctx.sampleRate },
            worker
          );
          const take = buffer(pcm, ctx.sampleRate);
          extension.push({ f, buffer: take, scale: Math.min(4, 0.075 / rbRMS(take)) });
        } catch (e) {
          throw Error(noteRole + ' · ' + e.message);
        }
        if (busy && extension.length % 4 === 0) {
          busy = 'Reeds ' + extension.length + ' / 57';
          buttons();
        }
      }
    }
    const workers = [task, {}, {}];
    try {
      const results = await Promise.allSettled(workers.map(prepareRight));
      const error = results.find((x) => x.status === 'rejected');
      if (error) throw error.reason;
    } finally {
      for (const w of workers) w.worker?.terminate();
    }
    extension.sort((a, b) => a.f - b.f);
    reedSets.set(drivePack.identity, { foundation, extension });
  } catch (e) {
    throw Error(role + ' · ' + e.message + '. Rebuild from the original master.');
  } finally {
    task.worker?.terminate();
  }
}

const boundedControl = (value, fallback, low, high) =>
  Number.isFinite(value) ? clamp(value, low, high) : fallback;

// One coherent control packet per resolver. Never treat the packet as a scalar.
function reedControl(rpm, throttle, p, left, state, offset = 0, level = 1) {
  if (!(rpm > 0 && Number.isFinite(rpm))) {
    state.low = state.high = null;
    return null;
  }
  const base = ((rpm * p.cylinders) / 120) * p.harmonic;
  offset = boundedControl(offset, 0, ...centsBounds);
  level = boundedControl(level, 1, 0, 1);
  const raw = base * 2 ** (offset / 1200);
  const folded = p.fold ? raw * 2 ** -Math.floor(Math.log2(raw / 196)) : raw;
  const mode = p.notes ? 'notes' : 'track';
  const lo = extensionTarget(folded, mode, state.low ?? null);
  const hi = extensionTarget(raw, mode, state.high ?? null);
  state.low = lo.q;
  state.high = hi.q;
  const detune = 2 ** (p.centsShift / 1200),
    f = hi.f * detune;
  const expression = p.pressure ? 0.24 + 0.76 * Math.sqrt(clamp(throttle, 0, 1)) : 1;
  const gain = p.primary * expression * level,
    weight = extensionGain(f, left, p.fill);
  return {
    expression,
    weight,
    base,
    offset,
    level,
    nominalGain: p.primary * expression,
    foundation: { hz: lo.f * detune, gain },
    extension: { hz: f, gain: gain * weight }
  };
}
function couplingTick(n, now) {
  const state = plan.ops.get(n.id);
  if (vehicle.mode !== 'running' || !from(n, 'RPM', 0)) {
    state.low = state.high = state.packet = null;
    return null;
  }
  if (state.packet && now - state.time < 20) return state.packet;
  const left = g.nodes.find((a) => a.k === 'foundation' && srcOf(a.id, 'Drive') === n);
  state.time = now;
  state.packet = reedControl(
    from(n, 'RPM', 0), from(n, 'Throttle', 0), n.p, left ? bankOf(left) : [], state,
    n.p.pitchBypass ? 0 : from(n, 'Pitch offset', 0), from(n, 'Level multiplier', 1)
  );
  return state.packet;
}
function selectReed(bank, hz, previous, right) {
  if (!bank.length || !(hz > 0)) return null;
  const distance = (a) => Math.abs(1200 * Math.log2(hz / a.f));
  let a = bank.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  if (bank.includes(previous) && distance(previous) < distance(a) + (right ? 18 : 35)) a = previous;
  const rate = hz / a.f;
  if (!right && (rate < 0.45 || rate > 2.2)) return null;
  return { a, rate: clamp(rate, 0.45, 2.2) };
}
// The extension reuses fading anchors on quick returns. Retirement is on the
// audio clock, never a wall timer (offline renders and suspended tabs differ).
function releaseReed(r, v, t, right, off = false) {
  if (right) {
    v.g.gain.setTargetAtTime(0, t, off ? 0.045 : 0.03);
    if (t - v.last > (off ? 0.35 : 0.2)) {
      v.src.stop();
      r.voices.delete(v);
    }
  } else {
    v.g.gain.cancelScheduledValues(t);
    v.g.gain.setTargetAtTime(0, t, 0.035);
    v.src.stop(t + 0.22);
  }
  if (r.current === v) r.current = null;
}
function reedVoice(r, selection, t, right) {
  const { a, rate } = selection;
  if (right) {
    for (const v of r.voices) if (v.a !== a) releaseReed(r, v, t, true);
  }
  if (r.current?.a !== a) {
    if (r.current) releaseReed(r, r.current, t, right);
    const prior = right && [...r.voices].find((v) => v.a === a);
    if (prior) {
      r.current = prior;
    } else {
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = a.buffer;
      src.loop = true;
      src.loopStart = a.start || 0;
      src.loopEnd = a.end || a.buffer.duration;
      src.playbackRate.value = rate;
      gain.gain.value = 0;
      src.connect(gain).connect(r.input);
      const offset = r.random() * a.buffer.duration;
      const v = { src, g: gain, a, offset, rate };
      src.onended = () => {
        src.disconnect();
        gain.disconnect();
        r.voices.delete(v);
        if (r.current === v) r.current = null;
      };
      src.start(t, offset);
      r.voices.add(v);
      r.current = v;
    }
    if (!right) r.current.g.gain.setTargetAtTime(1, t, 0.035);
  }
  if (right) r.current.g.gain.setTargetAtTime(a.scale, t, 0.035);
  r.current.last = t;
  r.current.rate = rate;
  r.current.src.playbackRate.setTargetAtTime(rate, t, 0.025);
}
function registerTick(n, r, now) {
  const right = n.k === 'extension',
    t = ctx.currentTime;
  const packet = plan.paths.has(n.id) ? from(n, 'Drive', null) : null;
  const target = packet?.[n.k];
  if (target && now - r.lastControl < 20) return;
  r.lastControl = now;
  r.voices ??= new Set();
  r.random ??= eb5Rng([...n.id].reduce((s, c) => Math.imul(s, 31) + c.charCodeAt(0), driveSeed));
  const choice = target && (!right || target.gain > 0 ||
    (packet.level === 0 && packet.weight > 0 && packet.nominalGain > 0)) && selectReed(bankOf(n), target.hz, r.current?.a, right);
  if (!choice) {
    if (right) {
      for (const v of r.voices) releaseReed(r, v, t, true, true);
    } else if (r.current) releaseReed(r, r.current, t, false);
    r.input.gain.setTargetAtTime(0, t, right ? 0.045 : 0.035);
    return;
  }
  reedVoice(r, choice, t, right);
  r.input.gain.setTargetAtTime(target.gain * n.p.level, t, right ? 0.045 : 0.04);
}
function connectCabins() {
  if (!engineFrame?.audio.master) return;
  for (const r of rack.values())
    if (r.kind === 'cabin' && !r.disposeCabin) {
      r.input.disconnect(r.exit);
      r.disposeCabin = engineSession.cabin(r.input, r.exit);
    }
}
function closeDriveDevice(r) {
  if (r.motor && engineFrame) {
    engineFrame.audio.attached = false;
    engineFrame.audio.dg?.park(true);
  }
  r.disposeCabin?.();
  for (const v of r.voices || []) v.src.stop();
}

function driveStrip() {
  const el = $('driveRack');
  const x = el.querySelector('.driveVoices')?.scrollLeft ?? 0;
  const chip = (n, text, label) =>
    '<div class="drivePart"><button data-show="' + n.id + '" title="' + esc(label + ' · Show in graph') + '">' +
    icon(spec[n.k][3], 16) + '<span>' + esc(text) + '<small id="binding-' + n.id + '"></small></span></button>' +
    '<button class="hear" data-hear="' + n.id + '" aria-label="' + esc('Hear alone · ' + label) +
    '" title="Unprocessed tap">S</button></div>';
  const owners = g.nodes.filter((n) => n.k === 'coupling');
  const rows = g.nodes.filter((n) => n.k === 'motor' || (isRegister(n) && !srcOf(n.id, 'Drive')));
  el.innerHTML = '<div class="driveVoices" tabindex="0" aria-label="Driving instruments">' +
    rows.map((n) => chip(n, n.k === 'motor' ? 'Engine' : graphTitle(n), graphTitle(n))).join('') +
    owners.map((c) => {
      const title = reedOwnerLabel(c);
      return '<div class="reedCard"><div class="row reedTitle"><button data-reed="' + c.id +
        '" title="' + esc(title + ' · What controls this sound?') + '">' + icon('tune', 15) + '<span>' + esc(title) +
        '</span></button></div><div class="row reedTaps">' +
        drivenRegisters(c).map((n) => chip(n, graphTitle(n), title + ' · ' + graphTitle(n))).join('') +
        '</div></div>';
    }).join('') + '</div><button id="replaceDrive" title="Recordings, controls and restore">Change sound</button>';
  for (const b of all('[data-hear]', el)) b.onclick = () => isolate(b.dataset.hear);
  for (const b of all('[data-show]', el)) b.onclick = () => showDriveNode(b.dataset.show);
  for (const b of all('[data-reed]', el)) b.onclick = () => driveOptions(b.dataset.reed);
  $('replaceDrive').onclick = () => driveOptions();
  el.querySelector('.driveVoices').scrollLeft = x;
  document.querySelector('.ticks').innerHTML = (
    first('motor')?.p.extended ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4, 5, 6, 7]
  ).map((x) => '<span>' + x + '</span>').join('');
  refreshDriveStrip();
}
function showDriveNode(id) {
  home();
  document.body.classList.remove('fold');
  if (containerOf(id)) enterGroup(containerOf(id).id);
  focusNode(id);
}
function binding(n) {
  if (n.k === 'motor') {
    const port = engineFrame?.audio;
    if (missing()) return 'Missing WAV';
    if (n.p.wired && !srcOf(n.id, 'RPM')) return 'Connect RPM';
    if (n.mute) return 'Muted · ' + n.p.source.name;
    const mode =
      live() && port?.actual
        ? 'R4 ' + port.actual.dgChoice + ' · ' + Math.round(port.actual.rpm)
        : n.p.dg && n.p.source.digest === drivePack?.digest && drivePack
          ? 'R4 · ' + (live() ? 'waiting' : 'bundled')
          : 'V14';
    return n.p.source.name + ' · ' + mode;
  }
  const label =
    n.p.collection === 'generated'
      ? 'Demo'
      : drivePack?.identity === n.p.collection
        ? 'V16'
        : libraryBanks.get(n.p.collection)?.name;
  if (!label) return 'Missing · change sound';
  if (!srcOf(n.id, 'Drive')) return label + ' · connect Drive';
  if (n.mute) return label + ' · muted';
  const bank = bankOf(n);
  if (!bank.length) return label + (busy ? ' · preparing' : ' · bundled');
  const f = values.get(n.id);
  return label + ' · ' + bank.length + (f ? ' · ' + fmt(f, 1) + ' Hz' : ' ready');
}
function refreshDriveStrip() {
  for (const n of g.nodes) {
    const el = $('binding-' + n.id);
    if (!el || !el.closest('.drivePart')) continue;
    const text = binding(n);
    if (el.textContent !== text) el.textContent = el.title = text;
    el.closest('.drivePart').classList.toggle('on', solo === n.id);
  }
}
function drivenRegisters(c) {
  return g.nodes.filter((n) => isRegister(n) && srcOf(n.id, 'Drive') === c);
}
function driveOptions(id) {
  const c = by(id)?.k === 'coupling' ? by(id) : srcOf(id, 'Drive');
  const owners = g.nodes.filter((n) => n.k === 'coupling');
  const items = c ? drivenRegisters(c) : g.nodes.filter((n) => n.k === 'motor' || (isRegister(n) && !srcOf(n.id, 'Drive')));
  const seed = c && drivenRegisters(c).find((n) => processedExit(n.id));
  const isolated = seed && drivenRegisters(c).some((n) => soloSource === n.id);
  show(c ? reedOwnerLabel(c) : 'Driving sound',
    (c
      ? '<div class="row"><button id="controlReeds">Edit pitch, pressure &amp; fill</button><button id="addReedControl">Control existing</button></div>' +
        (seed ? '<button class="wide" id="soloReed">' + (isolated ? 'Return to mix' : 'Hear alone') + '</button>' : '') +
        reedRelationships(c)
      : owners.map((n) => choice(n.id, 'tune', reedOwnerLabel(n), 'ElectroBayan · coupled registers')).join('') +
        (owners.length === 1 ? '<button class="wide" id="controlReeds">Edit pitch, pressure &amp; fill</button>' : '')) +
    items.map((n) => section(graphTitle(n)) + '<p>' + esc(binding(n)) + '</p><div class="row">' +
      '<button data-locate="' + n.id + '">Show in graph</button><button data-listen="' + n.id + '">Hear alone</button></div>' +
      (isRegister(n) ? registerMenu(n) : '<button class="wide" id="swapEngine">Choose engine WAV in Library</button>')
    ).join('') +
    (c ? '<p>Register taps are taken before the shared reed cabin. Instrument Solo monitors its processed exit.</p>' : '') +
    '<button class="wide" id="relinkDrive">Add or relink sample folder</button>' +
    (c ? '' : '<button id="originalDrive" class="wide">Restore original drive</button><p>Replace the graph in one undoable edit. Save a copy to keep the open patch.</p>'));
  if (!c) choose(driveOptions);
  $('relinkDrive').onclick = () => { closeModal(); openLibrary(); };
  if ($('controlReeds')) $('controlReeds').onclick = () => showDriveNode((c || owners[0]).id);
  if ($('addReedControl')) $('addReedControl').onclick = () => controlExisting(c.id);
  if ($('soloReed')) $('soloReed').onclick = () => {
    closeModal();
    isolate(isolated ? soloSource : seed.id, true);
    driveOptions(c.id);
  };
  if ($('swapEngine')) $('swapEngine').onclick = () => { closeModal(); openLibrary(); };
  for (const b of all('[data-locate]', body9)) b.onclick = () => showDriveNode(b.dataset.locate);
  for (const b of all('[data-listen]', body9)) b.onclick = () => {
    closeModal();
    isolate(b.dataset.listen);
  };
  for (const n of items.filter(isRegister)) $('bank' + n.id).onchange = (e) => {
    closeModal();
    change(() => (n.p.collection = e.target.value));
    if (c) driveOptions(c.id);
  };
  if (c) bindReedRelationships(body9);
  if ($('originalDrive')) $('originalDrive').onclick = () => {
    closeModal();
    stop();
    home();
    change(() => {
      g = originalDrive();
      selected = 'car';
      solo = soloSource = null;
    }, true);
  };
}
function registerMenu(n) {
  const choices = { generated: 'Generated reeds' };
  if (drivePack) choices[drivePack.identity] = 'V16 · ' + graphTitle(n);
  for (const b of libraryBanks.values()) if (compatibleReeds(b).length) choices[b.id] = b.name;
  if (!choices[n.p.collection]) choices[n.p.collection] = 'Missing · relink in Library';
  return dropdown('bank' + n.id, 'Sustain bank', choices, n.p.collection);
}
const compatibleReeds = (b) => b.entries.filter((e) => e.root && e.sustain?.buffer);
