// Browser-only matched component bench. Loaded by compare_drive.py outside the player.
async function compareDrive(ref, musical = false) {
  if (!drivePack) throw Error('Run against your own private edition');
  const sr = ctx.sampleRate,
    count = 360,
    block = 128 * Math.round(sr / 30 / 128),
    frames = count * block;
  const prepared = reedSets.get(drivePack.identity);
  const anchors = [];
  for (const a of drivePack.anchors)
    anchors.push(coherentGrid(a, (await decodeTake(a.index)).getChannelData(0), sr));
  const tables = [];
  for (const [rpm, i] of drivePack.tables) tables.push({ rpm, pcm: (await decodeTake(i)).getChannelData(0) });
  anchors.push({ id: 'stationary:G3800', tables, offset: 0, cycles: 38, phaseOffsets: drivePack.offsets });
  // piecewise linear RPM, throttle, shift fall. Same snapshots in both runs.
  const keys = [
    [0, 930, 0],
    [25, 930, 0],
    [40, 820, 0.6],
    [66, 1470, 0.7],
    [77, 1470, 0.2],
    [84, 3200, 1],
    [97, 1610, 0],
    [110, 1610, 0.4],
    [140, 2940, 0.6],
    [165, 4100, 0.7],
    [180, 4100, 0.6],
    [193, 3650, 0],
    [215, 4800, 0.9],
    [225, 2800, 0.2, 1],
    [235, 2700, 0.6],
    [269, 6050, 1],
    [292, 10000, 1],
    [300, 10000, 1],
    [345, 930, 0],
    [360, 930, 0]
  ];
  if (musical) keys.splice(1, 0, [7, 930, 0], [12, 3000, .85], [19, 1200, 0]);
  const road = [[0, 0], [45, 0], [90, 13], [150, 26], [180, 36], [215, 51],
    [235, 57], [269, 85], [300, 107], [359, 0]];
  function roadSpeed(i) {
    const j = road.findIndex(([time]) => time > i);
    if (j < 1) return 0;
    const [a, near] = road[j - 1], [b, far] = road[j];
    return near + (far - near) * (i - a) / (b - a);
  }
  let slope = 0;
  const trace = Array.from({ length: count }, (_, i) => {
    const j = keys.findIndex((k) => k[0] > i),
      a = keys[j - 1],
      b = keys[j],
      t = (i - a[0]) / (b[0] - a[0]);
    const rpm = a[1] + (b[1] - a[1]) * t,
      throttle = a[2] + (b[2] - a[2]) * t;
    slope += ((((b[1] - a[1]) / (b[0] - a[0])) * sr) / block - slope) * (1 - Math.exp(-block / sr / 0.12));
    return {
      rpm,
      throttle,
      speed: roadSpeed(i),
      state:
        (throttle < 0.04 && rpm > 1030) || a[3] ? 'overrun' : throttle > 0.68 && slope > 700 ? 'rapid' : 'rise'
    };
  });
  function engine(code) {
    let player;
    const clock = { t: 0 };
    new Function(
      'AudioWorkletProcessor',
      'sampleRate',
      'registerProcessor',
      'clock',
      code.replaceAll('currentTime', 'clock.t')
    )(
      class {
        port = { postMessage() {} };
      },
      sr,
      (_, C) => (player = new C()),
      clock
    );
    const send = (data) => player.port.onmessage({ data });
    send({ type: 'bank', anchors });
    const x = new Float32Array(frames),
      choices = [];
    for (const [i, { rpm, state }] of trace.entries()) {
      send({
        rpm: Math.round(clamp(rpm, 930, 10000) / 10) * 10,
        inertia: 0.12,
        voices: [],
        mode: 'dg',
        res: 0,
        cut: rpm > 9880,
        dg: { state, center: 3800, hyst: 100, fade: 0.035, align: true }
      });
      for (let j = i * block; j < (i + 1) * block; j += 128) {
        clock.t = j / sr;
        player.process([], [[x.subarray(j, j + 128)]]);
      }
      choices.push([player.rpm, player.dgChoice, ...player.mix.keys()]);
    }
    return { x, choices };
  }
  const seed = (id) => eb5Rng([...id].reduce((s, c) => Math.imul(s, 31) + c.charCodeAt(0), driveSeed));
  async function render(legacy, type = 'original') {
    const raw = engine(legacy ? ref.worklet : assets.renderer);
    const ac = new OfflineAudioContext(type === 'pair' ? 8 : 6, frames, sr),
      merge = ac.createChannelMerger(type === 'pair' ? 8 : 6);
    const make = () => ac.createGain(),
      low = make(),
      high = make(),
      reeds = make(),
      sum = make();
    low.gain.value = high.gain.value = 0;
    const pair = type === 'pair';
    const channels = pair ? 8 : 6;
    const roadInputs = pair ? [make(), make()] : [];
    for (const tap of roadInputs) tap.gain.value = 0;
    const motor = ac.createBufferSource();
    motor.buffer = ac.createBuffer(1, frames, sr);
    motor.buffer.copyToChannel(raw.x, 0);
    motor.start();
    [motor, low, high].forEach((s, i) => {
      s.connect(merge, 0, i);
      s.connect(sum);
    });
    sum.connect(merge, 0, 3);
    low.connect(reeds);
    high.connect(reeds);
    const master = make(),
      headroom = make(),
      limit = ac.createDynamicsCompressor(),
      split = ac.createChannelSplitter(2);
    const cabin = new Function(ref.cabin + ';return cabinPath')();
    for (const [key, node] of [
      ['engine', motor],
      ['bayan', reeds]
    ])
      cabin(ac, node, node, master, key, 'driver');
    if (pair) {
      const roadReeds = make(), blend = make();
      blend.gain.value = .32;
      roadInputs.forEach((tap, i) => { tap.connect(roadReeds); tap.connect(merge, 0, 6 + i); });
      cabin(ac, roadReeds, roadReeds, blend, 'bayan', 'driver');
      blend.connect(master);
    }
    master.gain.value = 0.7 * 0.65;
    headroom.gain.value = 10 ** (-3 / 20);
    limit.threshold.value = -3;
    limit.knee.value = 3;
    limit.ratio.value = 12;
    limit.attack.value = 0.003;
    limit.release.value = 0.1;
    master.connect(headroom).connect(limit);
    if (musical) {
      const safety = ac.createDynamicsCompressor();
      safety.threshold.value = -7;
      safety.ratio.value = 14;
      safety.knee.value = 3;
      safety.attack.value = .002;
      safety.release.value = .12;
      limit.connect(safety).connect(split);
    } else limit.connect(split);
    split.connect(merge, 0, 4);
    split.connect(merge, 1, 5);
    merge.connect(ac.destination);
    const rng = [seed('low'), seed('high')];
    const old = new Function('AC', 'left', 'right', 'low', 'high', 'rng', ref.control)(
      ac,
      prepared.foundation,
      prepared.extension,
      low,
      high,
      rng
    );
    const register = new Function('ctx', releaseReed.toString() + reedVoice.toString() + ';return reedVoice')(
      ac
    );
    const slots = [low, high].map((input, i) => ({ input, voices: new Set(), random: rng[i] }));
    const q = {}, roadQ = {}, log = [], roadLog = [];
    const roadSlots = roadInputs.map((input, i) => ({ input, voices: new Set(), random: seed('road' + i) }));
    function playTargets(v, bankSlots) {
      const roots = [];
      for (const [j, k] of ['foundation', 'extension'].entries()) {
        const r = bankSlots[j],
          a = selectReed(prepared[k], v[k].hz, r.current?.a, j);
        register(r, a, ac.currentTime, !!j);
        r.input.gain.setTargetAtTime(v[k].gain, ac.currentTime, j ? 0.045 : 0.04);
        roots.push(a.a.f);
      }
      return [v.foundation.hz, v.extension.hz, v.weight, ...roots];
    }
    function step(i) {
      const s = trace[i];
      if (legacy) {
        log.push(old(s, 1000 + ((i * block) / sr) * 1000));
        return;
      }
      const cents = type === 'offset' ? mappedValue({ min: 0, max: 200, lo: 0, hi: 700 }, s.speed) : 0;
      const v = reedControl(s.rpm, s.throttle, defaults.coupling, prepared.foundation, q, cents);
      log.push(playTargets(v, slots));
      if (pair) {
        const rpm = mappedValue({ min: 0, max: 200, lo: 930, hi: 6500 }, s.speed);
        roadLog.push(playTargets(reedControl(rpm, s.throttle, defaults.coupling, prepared.foundation, roadQ), roadSlots));
      }
    }
    step(0);
    const events = trace.slice(1).map((_, i) =>
      ac.suspend(((i + 1) * block + 0.1) / sr).then(() => {
        step(i + 1);
        return ac.resume();
      })
    );
    const result = await ac.startRendering();
    await Promise.all(events);
    return { log, roadLog, choices: raw.choices, pcm: Array.from({ length: channels }, (_, i) => result.getChannelData(i)) };
  }
  if (musical) {
    const original = await render(false);
    const pair = await render(false, 'pair');
    const offset = await render(false, 'offset');
    window.comparison = [original, pair, offset];
    return { sr, frames, block, controls: trace, log: [original.log, pair.log, offset.log, pair.roadLog] };
  }
  const a = await render(true),
    repeat = await render(true),
    b = await render(false);
  window.comparison = [a, repeat, b];
  return {
    sr,
    frames,
    block,
    log: [a.log, b.log],
    match: JSON.stringify(a.choices) === JSON.stringify(b.choices)
  };
}
