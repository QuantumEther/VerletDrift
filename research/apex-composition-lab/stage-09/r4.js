// Stage 07's historical Engine worklet, with just the live D/G inputs.
// Coherent loops must close on exact engine cycles even after browser resampling.
function coherentGrid(a, x, rate) {
  const n = Math.round((rate * 120) / a.actual);
  if (x.length === n * a.cycles) return { ...a, n, pcm: x };
  const pcm = new Float32Array(n * a.cycles);
  for (let j = 0; j < pcm.length; j++) {
    const t = (j * x.length) / pcm.length,
      i = Math.floor(t);
    pcm[j] = x[i] * (1 - t + i) + x[(i + 1) % x.length] * (t - i);
  }
  return { ...a, n, pcm };
}

async function loadDG(pack, port) {
  if (!ctx.audioWorklet) throw Error('D/G needs AudioWorklet. Open locally or on localhost.');
  const anchors = [];
  for (const a of pack.anchors) {
    const b = await decodeTake(a.index);
    anchors.push(coherentGrid(a, b.getChannelData(0), ctx.sampleRate));
  }
  const tables = [];
  for (const [rpm, index] of pack.tables)
    tables.push({ rpm, pcm: (await decodeTake(index)).getChannelData(0) });
  anchors.push({ id: 'stationary:G3800', cycles: 38, offset: 0, tables, phaseOffsets: pack.offsets });
  const url = URL.createObjectURL(new Blob([assets.renderer], { type: 'text/javascript' }));
  try {
    await ctx.audioWorklet.addModule(url);
  } finally {
    URL.revokeObjectURL(url);
  }
  const node = new AudioWorkletNode(ctx, 'apex-engine', { numberOfInputs: 0, outputChannelCount: [1] });
  const gate = ctx.createGain();
  gate.gain.value = 0;
  let last = '',
    playing = false,
    parked = true,
    failed = false;
  node.port.postMessage({ type: 'park', value: true });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('D/G bank timeout')), 10000);
    node.onprocessorerror = () => {
      failed = true;
      gate.gain.value = 0;
      warn('D/G processor stopped. Reload the private player.');
      reject(Error('D/G processor stopped'));
    };
    node.port.onmessage = ({ data }) => {
      if (data.ready) {
        clearTimeout(timeout);
        resolve();
      }
      if (data.telemetry && !parked) {
        const { rpm, dgChoice, phase, voices, dgTable } = data.telemetry;
        port.actual = { rpm, dgChoice, phase, voices, dgTable };
        port.report(data.telemetry);
      }
    };
    node.port.postMessage(
      { type: 'bank', anchors },
      anchors.flatMap((a) => (a.tables ? tables.map((t) => t.pcm.buffer) : [a.pcm.buffer]))
    );
  });
  node.connect(gate).connect(port.loop);
  return {
    ready: () => port.enabled && !failed,
    raw: () => node,
    mode: () => 'dg',
    reset() {
      node.port.postMessage({ type: 'reset' });
      last = '';
    },
    park(value) {
      if (parked === value) return;
      parked = value;
      node.port.postMessage({ type: 'park', value });
      if (value) {
        gate.gain.cancelScheduledValues(ctx.currentTime);
        gate.gain.value = 0;
        playing = false;
        port.actual = null;
        last = '';
      }
    },
    sync(data) {
      const go = !!(data.running && data.active && port.attached);
      this.park(!go);
      if (!go) return;
      const rpm = Math.round(clamp(port.rpm, 930, 10000) / 10) * 10;
      const key = [rpm, data.state, data.limiter].join('|');
      if (last !== key) {
        node.port.postMessage({
          rpm,
          inertia: 0.12,
          voices: [],
          mode: 'dg',
          res: 0,
          cut: data.limiter,
          dg: { state: data.state, center: 3800, hyst: 100, fade: 0.035, align: true }
        });
        last = key;
        port.motion = data.state;
      }
      if (!playing) gate.gain.setTargetAtTime(1, ctx.currentTime, 0.04);
      playing = true;
    }
  };
}
