let driveStart = null;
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
  drive = { throttle: 0, speed: 0, rpm: live() ? 0 : 930, brake: 0, clutch: 0 };
  degree = 0;
  prevTime = 0;
  values.clear();
  lastPulse.clear();
  gates.clear();
  pulseCount = 0;
  solo = null;
  compute();
}
const from = (n, key, fallback) => values.get(srcOf(n.id, key)?.id) ?? fallback;
function compute(now = performance.now()) {
  if (!g) return;
  const dt = Math.max(0.0001, (now - prevTime) / 1000);
  prevTime = now;
  for (const n of plan.order) {
    const { id, k, p } = n;
    let v;
    if (pedals.includes(k)) v = drive[k];
    if (k === 'keys') v = degree;
    if (k === 'motor') v = vehicle.rpm;
    if (k === 'mix') v = p.listen || 'both';
    if (k === 'map') {
      const s = srcOf(id, 'Value');
      if (s) {
        v = wireEvaluateNode(
          { kind: 'map', fromLow: p.min, fromHigh: p.max, toLow: p.lo, toHigh: p.hi },
          [{ source: s.id, port: 'in' }],
          dt,
          values
        );
        if (plan.types.get(id) === 'Degree' && v != null) v = Math.round(v);
      }
    }
    if (k === 'scale') {
      let idx = clamp(Math.round(from(n, 'Degree', degree)), 0, p.cents.length);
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
    if (k === 'voice' || k === 'osc') v = clamp(from(n, 'Pitch', p.hz), 16, 12000);
    if (k === 'engine') v = clamp(from(n, 'RPM', p.rpm), 930, 6500);
    if (k === 'filter') v = clamp(from(n, 'Cutoff', p.cut), 40, 16000);
    if (k === 'gain') v = clamp(from(n, 'Level', p.gain), 0, 1);
    if (k === 'pan') v = clamp(from(n, 'Pan', p.pan), -1, 1);
    values.set(id, v);
    const r = rack.get(id);
    if (!r || !running) continue;
    target(r.exit.gain, n.mute ? 0 : 1, 0.006);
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
      target(r.input.gain, p.level);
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
    if (r.voice === src) r.voice = null;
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
  if (topology() !== rackKey) rebuild();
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
function rebuild() {
  if (!running) return;
  haltRack();
  rackKey = topology();
  gates.clear();
  for (const op of plan.ops.values()) op.reset?.();
  compute();
  currentBus = ctx.createGain();
  currentBus.gain.value = 0;
  currentBus.gain.setTargetAtTime(1, ctx.currentTime, 0.012);
  currentBus.connect(master);
  for (const n of plan.order) {
    let { k, id, p } = n;
    if (cls(out(n)) !== 'ac') continue;
    const r = { exit: ctx.createGain(), meter: meter(), sound: p.sound };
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
      r.gen.frequency.value = k === 'engine' ? values.get(id) / 30 : values.get(id);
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
    if (k === 'filter') {
      r.input.frequency.value = values.get(id);
      r.input.Q.value = p.q;
    }
    if (k === 'voice' && !isBank(n) && !srcOf(id, 'Strike')) strike(n);
  }
  for (const l of g.links)
    if (ins(by(l.b))[l.i] === 'Audio') {
      const dest = rack.get(l.b);
      rack.get(l.a).meter.connect(l.i === 'In' ? dest.input : dest[l.i.toLowerCase()]);
    }
  monitorNode();
  compute();
}
function stop() {
  stopAudition();
  release();
  if (live() || busy) stopMotor();
  driveStart = null;
  running = false;
  playing = false;
  clearTimeout(seq);
  seq = 0;
  haltRack();
  peaks.clear();
  solo = null;
  buttons();
}
function play() {
  if (live()) {
    if (!running) startMotor();
    return;
  }
  try {
    audioOn();
    if (!running) {
      running = true;
      rebuild();
    }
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
  const t = first('scale');
  if (!t) return;
  degree = clamp(i, 0, t.p.cents.length);
  compute();
  play();
  for (const n of g.nodes)
    if (isBank(n) && n.p.bankMode === 'once' && !srcOf(n.id, 'Strike') && !rack.get(n.id)?.voice) strike(n);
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
    stop();
    return;
  }
  let i = 0;
  playing = true;
  function step() {
    if (!playing || !first('scale')) return;
    if (i > first('scale').p.cents.length) {
      if (loop) i = 0;
      else {
        stop();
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
  if (missing()) return 'Missing WAV · select Recorded engine to relink.';
  if (live() && !running) return 'Stopped · press Start engine.';
  if (live() && vehicle.mode === 'cranking') return 'Starting · recorded ignition sequence.';
  if (live() && vehicle.mode === 'off') return 'Engine stopped · stop the patch and restart.';
  if (!g.nodes.length) return 'Add a sound source and an Output to begin.';
  let n = solo ? by(solo) : plan.master;
  if (!n) return 'No output. Add Output and connect the audio cable.';
  while (n) {
    if (n.mute) return spec[n.k][0] + ' is muted. Select it to unmute.';
    if (n.k === 'mix') {
      const paths = ['a', 'b'].filter((side) => !n.p.listen || side === n.p.listen);
      const failures = paths.map((side) => branchIssue(n, side)).filter(Boolean);
      return failures.join(' · ');
    }
    if (n.k === 'gain' && values.get(n.id) === 0) return 'Gain is zero. Raise the level or its controller.';
    if (sounds.includes(n.k)) {
      if (n.p.level === 0) return spec[n.k][0] + ' level is zero.';
      if (n.k === 'voice' && samplerIssue(n)) return samplerIssue(n);
      if (n.k === 'voice' && srcOf(n.id, 'Strike') && !rack.get(n.id)?.voice) {
        let edge = srcOf(n.id, 'Strike'),
          rate = srcOf(edge.id, 'Rate');
        if (!rate) return 'Connect a Rate of change to Threshold.';
        if (rate.k === 'rate' && !srcOf(rate.id, 'Input')) return 'Connect a pedal to Rate of change.';
        return running
          ? 'Armed · move the pedal quickly or press Test hit.'
          : 'Press Arm, then move the pedal quickly.';
      }
      return '';
    }
    if (!srcOf(n.id, 'In')) return spec[n.k][0] + ' needs an audio input.';
    n = srcOf(n.id, 'In');
  }
  return '';
}
function applied(n) {
  let r = rack.get(n.id);
  if (!r) return 'Press play';
  if (n.k === 'motor') return vehicle.mode + ' · ' + backend;
  if (n.k === 'mix') return fmt(r.a.gain.value, 2) + ' / ' + fmt(r.b.gain.value, 2);
  if (n.k === 'filter') return fmt(r.input.frequency.value) + ' Hz';
  if (isBank(n)) return bankReading(n);
  if (n.k === 'voice') return r.voice ? fmt(r.voice.playbackRate.value, 3) + '× speed' : 'Waiting';
  if (n.k === 'osc' || n.k === 'engine') return fmt(r.gen.frequency.value, 2) + ' Hz';
  if (n.k === 'gain') return fmt(r.input.gain.value, 3);
  if (n.k === 'pan') return fmt(r.input.pan.value, 3);
  return levelDB(peaks.get(n.id));
}
function setDrive(k, v, auto = false) {
  if (live()) return;
  if (!auto && driveStart !== null) {
    driveStart = null;
    buttons();
  }
  drive[k] = v;
  compute();
  let el = $('d-' + k);
  if (el) {
    el.value = v;
    progress(el);
  }
}
