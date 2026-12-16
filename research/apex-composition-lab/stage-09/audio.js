let notesStopped = false;
const releasedPads = new Set();
const endedScales = new Set();
let ctx,
  master,
  limiter,
  finalMeter,
  bank = {},
  running = false,
  playing = false,
  seq = 0,
  loop = false,
  volume = 0.55,
  degree = 0,
  drive = {},
  prevTime = 0;

let values = new Map(),
  rack = new Map(),
  peaks = new Map(),
  lastPulse = new Map(),
  gates = new Map(),
  pulseCount = 0,
  currentBus = null;
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pcm = Object.fromEntries(
  Object.entries(assets.sounds).map(([k, v]) => [
    k,
    Float32Array.from(new Int16Array(bytes(v).buffer), (x) => x / 32768)
  ])
);
// The distributable build contains no recorded reeds. Render two C1
// buffers with different overtone balances through the same sampler.
if (!assets.private) {
  for (const [key, weights] of [
    ['Authority', [1, 0.83, 0.44, 0.74, 0.27, 0.25, 0.19, 0.3, 0.11]],
    ['Natural', [1, 0.63, 0.66, 0.29, 0.12, 0.17, 0.1]]
  ]) {
    const cycle = Float32Array.from({ length: 4096 }, (_, i) =>
      weights.reduce((v, a, j) => v + a * Math.sin(((j + 1) * i * Math.PI) / 2048 + j * j * 0.27), 0)
    );
    pcm[key] = Float32Array.from({ length: 256000 }, (_, i) => {
      const phase = (i / 32000) * C1;
      return (
        0.15 *
        (cycle[Math.floor(phase * 4096) % 4096] + 0.23 * cycle[Math.floor(phase * 4106) % 4096]) *
        (0.94 + 0.06 * Math.sin(i / 12040))
      );
    });
  }
}
// End frames chosen by normalized correlation against the 275 ms preceding the loop start.
const sustainEnd = { Authority: 183259, Natural: 184231 };
function sustain(name, a) {
  const end = sustainEnd[name];
  if (!end) return a;
  const b = a.slice(),
    len = 8800,
    start = 36800;
  for (let j = 0; j < len; j++) {
    const u = (1 - Math.cos((Math.PI * j) / (len - 1))) * 0.5;
    b[end - len + j] = (1 - u) * a[end - len + j] + u * a[start - len + j];
  }
  return b;
}
function buffer(a, sr = 32000) {
  let b = ctx.createBuffer(1, a.length, sr);
  b.copyToChannel(a, 0);
  return b;
}
const levelDB = (x) => (x > 1e-5 ? (20 * Math.log10(x)).toFixed(1) + ' dBFS' : '−∞ dBFS');
function peak(m) {
  if (!m) return 0;
  let a = m.buf || (m.buf = new Float32Array(m.fftSize));
  m.getFloatTimeDomainData(a);
  let val = 0;
  for (const x of a) val = Math.max(val, Math.abs(x));
  return val;
}
function meter() {
  let a = ctx.createAnalyser();
  a.fftSize = 2048;
  return a;
}
function target(param, v, t = 0.013) {
  if (Number.isFinite(v) && param.dest !== v) {
    param.setTargetAtTime(v, ctx.currentTime, t);
    param.dest = v;
  }
}
function audioOn() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    engineFeed = ctx.createGain();
    master = ctx.createGain();
    master.gain.value = volume;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -7;
    limiter.ratio.value = 14;
    limiter.knee.value = 3;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    finalMeter = meter();
    master.connect(limiter).connect(finalMeter).connect(ctx.destination);
    for (const [k, a] of Object.entries(pcm)) bank[k] = buffer(sustain(k, a), k === 'Blip' ? 24000 : 32000);
  }
  if (ctx.state !== 'running') ctx.resume().catch((e) => warn(e.message));
}
function resetControls() {
  drive = { throttle: 0, speed: 0, gear: 0, demand: 0, rpm: 0, brake: 0, clutch: 0 };
  degree = 0;
  prevTime = 0;

  releasedPads.clear();
  endedScales.clear();

  values.clear();
  lastPulse.clear();
  gates.clear();
  pulseCount = 0;
  solo = soloSource = null;
  compute();
}
const voiceLevel = (n) => n.p.level * clamp(from(n, 'Level', 1), 0, 1);
const from = (n, key, fallback) => values.get(srcOf(n.id, key)?.id) ?? fallback;
function compute(now = performance.now()) {
  if (!g) return;
  prevTime = now;
  for (const n of plan.order) {
    const { id, k, p } = n;
    let v;
    if (pedals.includes(k)) v = p.test ?? drive[k];
    if (k === 'keys') v = n.p.degree ?? degree;
    if (k === 'motor') {
      v = vehicle.rpm;
      const port = engineFrame?.audio;
      if (port) {
        port.wired = p.wired || !!srcOf(id, 'RPM');
        port.rpm = from(n, 'RPM', port.wired ? 0 : vehicle.rpm);
        port.attached = plan.paths.has(id) && port.rpm > 0;
        if (!port.attached) port.dg?.park(true);
      }
    }
    if (k === 'coupling') v = couplingTick(n, now);
    if (isRegister(n)) v = from(n, 'Drive', null)?.[k]?.hz;
    if (k === 'cabin') v = peaks.get(id);
    if (k === 'mix') v = p.listen || 'both';
    if (k === 'map') {
      const s = srcOf(id, 'Value');
      if (s && !p.bypass) {
        const incoming = values.get(s.id);
        const mapped = s.k === 'rate' && p.rateMode ? mapRate(incoming, p.rateMode) : incoming;
        if (Number.isFinite(mapped)) v = mappedValue(p, mapped);
        if (plan.types.get(id) === 'Degree' && v != null) v = Math.round(v);
      }
    }
    if (k === 'addCents') {
      const a = from(n, 'A', 0), b = from(n, 'B', 0);
      v = boundedControl(p.bypass ? a : a + b, 0, ...centsBounds);
    }
    if (k === 'multiplyCents') {
      const offset = from(n, 'Offset', 0), depth = boundedControl(from(n, 'Depth', 1), 1, 0, 1);
      v = boundedControl(p.bypass ? offset : offset * depth, 0, ...centsBounds);
    }
    if (k === 'scale') {
      let idx = clamp(Math.round(from(n, 'Degree', p.degree ?? degree)), 0, p.cents.length);
      v = plan.ops.get(id)[idx];
    }
    if (k === 'rate') v = plan.ops.get(id).step(from(n, 'Input', 0), now) ?? 0;
    if (k === 'edge') {
      const above = from(n, 'Rate', 0) * (p.release ? -1 : 1) >= p.limit;
      v = plan.ops.get(id).step(above && !gates.get(id), now);
      gates.set(id, above);
      if (v && running) {
        lastPulse.set(id, now);
        pulseCount++;
      }
    }
    if (k === 'voice' || k === 'osc') v = clamp(from(n, 'Pitch', p.hz), ...pitchRange);
    if (k === 'engine') v = clamp(from(n, 'RPM', p.rpm), 930, 6500);
    if (k === 'filter') v = clamp(from(n, 'Cutoff', p.cut), 40, 16000);
    if (k === 'gain') v = clamp(from(n, 'Level', p.gain), 0, 1);
    if (k === 'pan') v = clamp(from(n, 'Pan', p.pan), -1, 1);
    values.set(id, v);
    const r = rack.get(id);
    if (!r || !running) continue;
    const quiet =
      releasedPads.has(id) ||
      (notesStopped && k !== 'motor' && sounds.includes(k)) ||
      (['voice', 'osc'].includes(k) && endedScales.has(srcOf(n.id, 'Pitch')?.id));
    target(r.exit.gain, n.mute || quiet ? 0 : 1, 0.006);
    if (isRegister(n)) registerTick(n, r, now);
    if (k === 'motor')
      target(
        r.input.gain,
        (!engineFrame?.audio.wired || engineFrame.audio.attached || vehicle.mode === 'cranking') &&
          live() &&
          sameSource(renderingRef, p.source)
          ? p.level
          : 0
      );
    if (quiet) continue;
    if (k === 'voice') {
      if (r.sound !== p.sound) {
        if (r.bankCurrent) releaseBankVoice(r, r.bankCurrent);
        else if (r.voice) {
          r.env.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
          try {
            r.voice.stop(ctx.currentTime + 0.12);
          } catch {}
        }
        r.voice = null;
        r.bankHeld = null;
        r.sound = p.sound;
        if (!isBank(n) && !srcOf(n.id, 'Strike')) strike(n);
      }
      if (isBank(n)) bankTick(n, r, !!from(n, 'Strike', false));
      else {
        if (from(n, 'Strike', false)) strike(n);
        if (r.voice) target(r.voice.playbackRate, playback(n), 0.008);
      }
      target(r.input.gain, voiceLevel(n));
    }
    if (k === 'osc') {
      target(r.gen.frequency, v);
      target(r.input.gain, p.level * 0.38);
      if (r.gen.type !== p.wave) r.gen.type = p.wave;
    }
    if (k === 'engine') {
      target(r.gen.frequency, v / 30, 0.04);
      target(r.input.gain, p.level * 0.47);
    }
    if (k === 'filter') {
      target(r.input.frequency, v);
      target(r.input.Q, p.q);
    }
    if (k === 'gain') target(r.input.gain, v);
    if (k === 'mix') {
      for (const side of ['a', 'b']) target(r[side].gain, p.listen && p.listen !== side ? 0 : p[side], 0.008);
    }
    if (k === 'pan') {
      target(r.input.pan, v);
      target(r.wet.gain, p.wet * 0.55);
    }
  }
}
function playback(n) {
  return clamp(values.get(n.id) / (n.p.sound === 'Blip' ? C1 : n.p.root), 0.05, 32);
}
function strike(n) {
  const r = rack.get(n.id),
    p = n.p;
  if (!r) return;
  if (isBank(n)) {
    bankTick(n, r, true);
    return;
  }
  let b = bank[p.sound];
  if (!b) return;
  let now = ctx.currentTime;
  r.finishedShot = false;
  if (r.voice) {
    r.env.gain.setTargetAtTime(0, now, 0.012);
    try {
      r.voice.stop(now + 0.08);
    } catch {}
  }
  let src = ctx.createBufferSource(),
    env = ctx.createGain(),
    oneShot = !!srcOf(n.id, 'Strike');
  src.buffer = b;
  src.playbackRate.value = playback(n);
  src.playbackRate.dest = src.playbackRate.value;
  src.loop = !oneShot;
  if (!oneShot && ['Natural', 'Authority'].includes(p.sound)) {
    src.loopStart = 36800 / 32000;
    src.loopEnd = sustainEnd[p.sound] / 32000;
  }
  env.gain.value = 0;
  env.gain.linearRampToValueAtTime(1, now + 0.014);
  src.connect(env).connect(r.input);
  r.env = env;
  r.voice = src;
  src.onended = () => {
    src.disconnect();
    env.disconnect();
    if (r.voice === src) {
      r.voice = null;
      r.finishedShot = oneShot;
    }
  };
  src.start(now, ['Authority', 'Natural'].includes(p.sound) ? 0.31 : 0);
}
let rackKey;
function topology() {
  return JSON.stringify([
    g.nodes.filter((n) => cls(out(n)) === 'ac').map((n) => [n.id, n.k, srcOf(n.id, 'Strike')?.id]),
    g.links.filter((l) => ins(by(l.b))[l.i] === 'Audio')
  ]);
}
function monitorNode() {
  if (!currentBus) return;
  for (const [id, r] of rack) {
    const wanted = id === (solo || plan.master?.id);
    if (wanted && !r.listening) r.meter.connect(currentBus);
    if (!wanted && r.listening) r.meter.disconnect(currentBus);
    r.listening = wanted;
  }
}
function syncRack() {
  if (!running) return;
  if (!currentBus || topology() !== rackKey) rebuild();
  else {
    values.clear();
    compute();
    monitorNode();
  }
}
function haltRack() {
  if (!ctx || !currentBus) return;
  let old = rack,
    b = currentBus;
  currentBus = null;
  rack = new Map();
  b.gain.cancelScheduledValues(ctx.currentTime);
  b.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
  for (const r of old.values()) {
    closeDriveDevice(r);
    for (const v of r.bankVoices || []) releaseBankVoice(r, v);
    for (const s of [r.gen, r.voice])
      if (s)
        try {
          s.stop(ctx.currentTime + 0.06);
        } catch {}
  }
  setTimeout(() => {
    b.disconnect();
    for (const r of old.values()) {
      if (r.motor) engineFeed.disconnect(r.input);
      for (const k of Object.values(r)) if (k?.disconnect) k.disconnect();
    }
  }, 140);
}
// Reconcile only changed devices and routes. A mixer insertion moves one
// destination, without recreating the oscillator, held loop or vehicle feed.
function retire(r) {
  closeDriveDevice(r);
  if (r.motor) engineFeed.disconnect(r.input);
  for (const v of r.bankVoices || []) disposeBankVoice(r, v);
  for (const src of [r.gen, r.voice])
    try {
      src?.stop();
    } catch {}
  for (const item of Object.values(r)) item?.disconnect?.();
}
function rebuild() {
  if (!running) return;
  rackKey = topology();
  if (!currentBus) {
    currentBus = ctx.createGain();
    currentBus.gain.value = 0;
    currentBus.gain.setTargetAtTime(1, ctx.currentTime, 0.012);
    currentBus.connect(engineFrame?.audio.split ? engineFrame.audio.master : master);
  }
  for (const [id, r] of rack) {
    const n = by(id);
    if (n?.k !== r.kind || srcOf(id, 'Strike')?.id !== r.trigger) {
      retire(r);
      rack.delete(id);
      peaks.delete(id);
    }
  }
  // Create silent sources, then calculate their initial value in the single control pass.
  for (const n of plan.order) {
    let { k, id, p } = n;
    if (cls(out(n)) !== 'ac' || rack.has(id)) continue;
    const r = {
      kind: k,
      trigger: srcOf(id, 'Strike')?.id,
      routes: new Set(),
      exit: ctx.createGain(),
      meter: meter(),
      sound: p.sound
    };
    rack.set(id, r);
    r.exit.gain.value = n.mute ? 0 : 1;
    r.input =
      k === 'filter' ? ctx.createBiquadFilter() : k === 'pan' ? ctx.createStereoPanner() : ctx.createGain();
    if (k === 'motor') {
      r.motor = true;
      engineFeed.connect(r.input);
    }
    if (k === 'mix')
      for (const side of ['a', 'b']) {
        r[side] = ctx.createGain();
        r[side].gain.value = p.listen && p.listen !== side ? 0 : p[side];
        r[side + 'Meter'] = meter();
        r[side].connect(r[side + 'Meter']).connect(r.input);
      }
    if (k === 'engine' || k === 'osc') {
      r.gen = ctx.createOscillator();
      if (k === 'engine')
        r.gen.setPeriodicWave(
          ctx.createPeriodicWave(
            new Float32Array(21),
            Float32Array.from([
              0, 1, 0.55, 0.38, 0.4, 0.22, 0.19, 0.07, 0.24, 0.08, 0.09, 0.07, 0.11, 0.1, 0.11, 0.05, 0.08,
              0.05, 0.03, 0.04, 0.03
            ])
          )
        );
      else r.gen.type = p.wave;
      r.gen.frequency.value = k === 'engine' ? p.rpm / 30 : p.hz;
      r.input.gain.value = 0;
      r.gen.connect(r.input);
      r.gen.start();
    }
    if (k === 'pan') {
      r.delay = ctx.createDelay(0.25);
      r.delay.delayTime.value = 0.074;
      r.wet = ctx.createGain();
      r.flip = ctx.createChannelSplitter(2);
      r.merge = ctx.createChannelMerger(2);
      r.input.connect(r.flip);
      r.flip.connect(r.merge, 0, 1);
      r.flip.connect(r.merge, 1, 0);
      r.merge.connect(r.delay).connect(r.wet).connect(r.exit);
    }
    r.input.connect(r.exit).connect(r.meter);
    if (isRegister(n)) r.input.gain.value = 0;
    if (k === 'filter') {
      r.input.frequency.value = p.cut;
      r.input.Q.value = p.q;
    }
    if (k === 'voice' && !isBank(n) && !r.trigger) r.sound = null;
    r.fresh = true;
  }
  const routes = new Map(Array.from(rack.keys(), (id) => [id, new Set()]));
  for (const l of g.links)
    if (ins(by(l.b))[l.i] === 'Audio') {
      const dest = rack.get(l.b);
      routes.get(l.a).add(l.i === 'In' ? dest.input : dest[l.i.toLowerCase()]);
    }
  for (const [id, next] of routes) {
    const r = rack.get(id);
    for (const d of r.routes) if (!next.has(d)) r.meter.disconnect(d);
    for (const d of next) if (!r.routes.has(d)) r.meter.connect(d);
    r.routes = next;
  }
  compute();
  for (const [id, r] of rack)
    if (r.fresh) {
      if (r.gen && Number.isFinite(r.gen.frequency.dest))
        r.gen.frequency.setValueAtTime(r.gen.frequency.dest, ctx.currentTime);
      if (r.input.gain?.dest !== undefined) r.input.gain.setValueAtTime(r.input.gain.dest, ctx.currentTime);
      r.fresh = false;
    }
  connectCabins();
  monitorNode();
}
function releaseNote(r) {
  if (r.bankCurrent) releaseBankVoice(r, r.bankCurrent);
  else if (r.voice) {
    r.env.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
    try {
      r.voice.stop(ctx.currentTime + 0.08);
    } catch {}
    r.voice = null;
  }
  r.bankHeld = null;
  r.finishedShot = false;
  r.sound = null;
}
function stopNotes(scale = null) {
  clearTimeout(seq);
  playing = false;
  seq = 0;
  if (scale) endedScales.add(scale.id);
  else notesStopped = true;
  for (const [id, r] of rack)
    if (by(id)?.k === 'voice' && (!scale || srcOf(id, 'Pitch')?.id === scale.id)) {
      releaseNote(r);
    }
  compute();
  buttons();
}
function stop() {
  stopAudition();
  release();
  if (engineSession || busy) stopMotor();
  notesStopped = false;
  endedScales.clear();
  running = false;
  playing = false;
  clearTimeout(seq);
  seq = 0;
  haltRack();
  if (engineFrame?.audio.split) {
    engineSession.resetRoute();
    const port = engineFrame.audio;
    port.split = false;
    port.inlet.disconnect();
    port.inlet.connect(engineFeed);
  }
  peaks.clear();
  solo = soloSource = null;
  buttons();
}
function play(perform = false) {
  if (perform) {
    endedScales.clear();
    releasedPads.clear();
  }
  notesStopped = false;
  try {
    audioOn();
    if (!running) {
      running = true;
      rebuild();
    } else compute();
    buttons();
  } catch (e) {
    stop();
    warn('Audio could not start. ' + e.message);
  }
}
function eventVoice() {
  return g.nodes.find((n) => n.k === 'voice' && srcOf(n.id, 'Strike'));
}
function pad(i) {
  const t = activeScale();
  if (!t) return;
  const before = new Map([...rack].map(([id, r]) => [id, r.bankHeld]));
  const controller = srcOf(t.id, 'Degree');
  const related = playableScales().filter(
    (s) => s === t || (controller && srcOf(s.id, 'Degree') === controller)
  );
  for (const s of related) endedScales.delete(s.id);
  for (const n of playableScales()) {
    const key = srcOf(n.id, 'Degree') || n;
    key.p.degree ??= degree;
  }
  degree = clamp(i, 0, t.p.cents.length);
  const keys = srcOf(t.id, 'Degree');
  (keys || t).p.degree = degree;
  compute();
  play();
  for (const n of g.nodes)
    if (
      isBank(n) &&
      related.includes(srcOf(n.id, 'Pitch')) &&
      n.p.bankMode === 'once' &&
      !srcOf(n.id, 'Strike') &&
      rack.get(n.id)?.bankHeld === before.get(n.id)
    )
      strike(n);
  buttons();
}
function one(i) {
  clearTimeout(seq);
  seq = 0;
  playing = false;
  pad(i);
}
function playScale() {
  if (playing) {
    stopNotes(activeScale());
    return;
  }
  let i = 0;
  playing = true;
  function step() {
    if (!playing || !activeScale()) return;
    if (i > activeScale().p.cents.length) {
      if (loop) i = 0;
      else {
        stopNotes(activeScale());
        return;
      }
    }
    pad(i++);
    seq = setTimeout(step, 480);
  }
  step();
}
function silence() {
  if (busy) return busy;
  const endpoint = by(solo) || plan.master;
  if (!endpoint) return 'Connect a source to Output.';
  return upstreamIssue(endpoint);
}
function applied(n) {
  let r = rack.get(n.id);
  if (!r) return 'Press play';
  if (isRegister(n))
    return r.current
      ? fmt(r.current.a.f, 2) + ' Hz × ' + fmt(r.current.rate, 3) + ' · ' + fmt(r.input.gain.value, 4)
      : 'Released';
  if (n.k === 'motor') return vehicle.mode + ' · ' + backend;
  if (n.k === 'mix') return fmt(r.a.gain.value, 2) + ' / ' + fmt(r.b.gain.value, 2);
  if (n.k === 'filter') return fmt(r.input.frequency.value) + ' Hz';
  if (isBank(n)) return bankReading(n) + ' · level ' + fmt(r.input.gain.value, 4);
  if (n.k === 'voice')
    return r.voice
      ? fmt(r.voice.playbackRate.value, 3) + '× speed · level ' + fmt(r.input.gain.value, 4)
      : 'Waiting';
  if (n.k === 'osc' || n.k === 'engine') return fmt(r.gen.frequency.value, 2) + ' Hz';
  if (n.k === 'gain') return fmt(r.input.gain.value, 3);
  if (n.k === 'pan') return fmt(r.input.pan.value, 3);
  return levelDB(peaks.get(n.id));
}
