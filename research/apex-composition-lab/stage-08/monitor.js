const mint = '#65e2c1',
  amber = '#ffbc65',
  ink = '#9baab7';
function surface(canvas) {
  const scale = Math.min(devicePixelRatio, 2);
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  const c = canvas.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, w, h);
  c.font = '11px monospace';
  return { c, w, h };
}
export function dial(canvas, rpm, limit) {
  const { c, w, h } = surface(canvas);
  const r = Math.min(w * 0.47, h * 0.91);
  const max = Math.max(8000, Math.ceil(limit / 1000) * 1000);
  const angle = (n) => Math.PI * (1.03 + (0.94 * n) / max);
  c.translate(w / 2, h * 0.99);
  function arc(rad, a, b, color, width) {
    c.beginPath();
    c.arc(0, 0, rad, angle(a), angle(b));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  arc(r, 0, max, '#34434d', 9);
  arc(r, limit, max, '#a84a39', 9);
  arc(r, 0, Math.min(max, rpm), mint, 9);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 ' + Math.min(17, Math.max(12, r * 0.095)) + 'px monospace';
  for (let i = 0; i <= max; i += 200) {
    const major = i % 1000 === 0;
    const x = Math.cos(angle(i)),
      y = Math.sin(angle(i));
    c.beginPath();
    c.moveTo(x * (r - 10), y * (r - 10));
    c.lineTo(x * (r - (major ? 21 : 14)), y * (r - (major ? 21 : 14)));
    c.lineWidth = major ? 2 : 1;
    c.strokeStyle = i >= limit ? '#ff8267' : ink;
    c.stroke();
    if (major) {
      c.fillStyle = i >= limit ? '#ff8267' : '#dce7ed';
      c.fillText(i / 1000, x * (r - 34), y * (r - 34));
    }
  }
  c.fillStyle = ink;
  c.font = '11px monospace';
  c.fillText('× 1000 RPM', 0, -r * 0.34);
  c.rotate(angle(Math.min(rpm, max)));
  c.fillStyle = amber;
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(r - 12, 0);
  c.lineTo(0, 4);
  c.fill();
  c.beginPath();
  c.arc(0, 0, 10, 0, 2 * Math.PI);
  c.fill();
}

export function monitors({ $, native, host, page, navigate }) {
  $('analysis').innerHTML =
    `<div class="tools"><h1>Analysis</h1><label>Signal <select id="signal"></select></label>
    <button id="hold">Freeze view</button><button id="pause">Pause capture</button>
    <button id="compare">Hold reference</button><button id="full">Classic tools ↗</button></div>
    <div class="tools"><label>Range <select id="zoom"><option value="20000">20 Hz – 20 kHz</option><option value="4000">20 Hz – 4 kHz</option><option value="500">20 Hz – 500 Hz</option></select></label>
    <label>View <select id="trace"><option>Waveform</option><option>Spectral history</option></select></label>
    <output id="marker">Select a frequency on the spectrum to pin it</output><button id="clear">Clear marker</button></div>
    <canvas id="frequency" aria-label="Frequency spectrum"></canvas><canvas id="time" aria-label="Waveform or spectral history"></canvas>
    <div class="strip"><output id="sample"></output><span class="space"></span><span id="reference"></span></div>`;
  const source = $('signal');
  source.add(new Option('Combined mix', 'mix'));
  source.add(new Option('Instrument return', 'studio'));
  for (const item of native('specSource').options)
    if (item.value !== 'diagnostic') source.add(new Option(item.text, item.value));
  const history = document.createElement('canvas');
  history.width = 640;
  history.height = 180;
  const ctx = history.getContext('2d');
  let tap,
    node,
    latest,
    frozen,
    reference,
    paused = false,
    mark = null,
    hover = null;
  function detach() {
    if (node && tap) node.disconnect(tap);
    node = tap = null;
  }
  function reset() {
    detach();
    latest = frozen = null;
    ctx.clearRect(0, 0, 640, 180);
    $('hold').textContent = 'Freeze view';
  }
  source.onchange = reset;
  $('zoom').onchange = () => {
    mark = null;
    ctx.clearRect(0, 0, 640, 180);
  };
  $('pause').onclick = () => {
    paused = !paused;
    $('pause').textContent = paused ? 'Resume capture' : 'Pause capture';
  };
  $('hold').onclick = () => {
    frozen = frozen ? null : latest;
    $('hold').textContent = frozen ? 'Resume view' : 'Freeze view';
    if (frozen) frozen.history = ctx.getImageData(0, 0, 640, 180);
  };
  $('compare').onclick = () => {
    reference = reference ? null : frozen || latest;
    $('compare').textContent = reference ? 'Clear reference' : 'Hold reference';
    $('reference').textContent = reference
      ? 'Amber · ' + reference.name + ' at ' + reference.t.toFixed(2) + ' s'
      : '';
  };
  $('full').onclick = () => {
    navigate('classic');
    native('spectralPanel').scrollIntoView({ block: 'start' });
  };
  $('clear').onclick = () => {
    mark = null;
  };
  const frequency = (x) => 20 * Math.pow(Number($('zoom').value) / 20, x);
  $('frequency').onpointermove = (e) =>
    (hover = Math.min(1, Math.max(0, (e.offsetX - 40) / (e.target.clientWidth - 58))));
  $('frequency').onpointerleave = () => (hover = null);
  $('frequency').onclick = () => (mark = hover);
  const level = (f, hz) => Math.max(-100, f.bins[Math.min(f.bins.length - 1, Math.round(hz / f.step))]);
  function grab(analyser, name) {
    const bins = new Float32Array(analyser.frequencyBinCount),
      wave = new Float32Array(analyser.fftSize);
    analyser.getFloatFrequencyData(bins);
    analyser.getFloatTimeDomainData(wave);
    let peak = 0;
    for (const sample of wave) peak = Math.max(peak, Math.abs(sample));
    return {
      bins,
      wave,
      peak,
      name,
      t: analyser.context.currentTime,
      step: analyser.context.sampleRate / analyser.fftSize
    };
  }
  function spectrum(canvas, frame, detail) {
    const { c, w, h } = surface(canvas);
    const max = detail ? Number($('zoom').value) : 20000;
    const y = (db) => 10 - (Math.max(-100, db) * (h - 36)) / 100;
    c.fillStyle = ink;
    for (let db = 0; db >= -100; db -= 20) {
      c.fillText(db, 7, y(db) + 4);
      c.fillStyle = '#26313a';
      c.fillRect(40, y(db), w - 58, 1);
      c.fillStyle = ink;
    }
    for (const hz of [20, 50, 100, 200, 500, 1000, 2000, 4000, 10000, 20000]) {
      if (hz > max) break;
      const x = 40 + (Math.log(hz / 20) / Math.log(max / 20)) * (w - 58);
      c.fillStyle = '#26313a';
      c.fillRect(x, 10, 1, h - 36);
      c.fillStyle = ink;
      c.fillText(hz < 1000 ? hz : hz / 1000 + 'k', x - 7, h - 7);
    }
    if (!frame) {
      c.fillText(
        detail ? 'Enable audio and select an available source' : 'Audition an instrument or start the engine',
        58,
        h / 2
      );
      return;
    }
    function plot(f, color) {
      c.strokeStyle = color;
      c.lineWidth = 1.6;
      c.beginPath();
      for (let x = 0; x <= w - 58; x++) {
        const hz = 20 * Math.pow(max / 20, x / (w - 58));
        c.lineTo(40 + x, y(level(f, hz)));
      }
      c.stroke();
      if (color === mint) {
        c.lineTo(w - 18, h - 26);
        c.lineTo(40, h - 26);
        c.fillStyle = '#65e2c11c';
        c.fill();
      }
    }
    if (detail && reference) plot(reference, amber);
    plot(frame, mint);
    if (detail) {
      const pos = mark ?? hover;
      $('marker').textContent = 'Select a frequency on the spectrum to pin it';
      if (pos != null) {
        c.fillStyle = amber;
        c.fillRect(40 + pos * (w - 58), 10, 1, h - 36);
        const hz = frequency(pos);
        $('marker').textContent =
          (mark === null ? 'Cursor' : 'Pinned') +
          ' · ' +
          hz.toFixed(1) +
          ' Hz · ' +
          level(frame, hz).toFixed(1) +
          ' dB';
      }
    }
  }
  function tick(snapshot) {
    if (page() === 'cockpit') {
      const analyser = host.channels().get('mix');
      const f = analyser && grab(analyser, 'Mix');
      spectrum($('monitor'), f, false);
      $('peak').textContent = f?.peak ? (20 * Math.log10(f.peak)).toFixed(1) + ' dBFS' : '— dBFS';
      return;
    }
    if (page() !== 'analysis') return;
    if (!paused) {
      const selected = host.channels().get(source.value);
      if (node !== selected) {
        reset();
        if (selected) {
          node = selected;
          tap = node.context.createAnalyser();
          tap.fftSize = 8192;
          tap.smoothingTimeConstant = 0.4;
          node.connect(tap);
        }
      }
      if (tap) {
        latest = grab(tap, source.selectedOptions[0].text);
        latest.rpm = snapshot.rpm;
        ctx.drawImage(history, 0, -1);
        const row = ctx.createImageData(640, 1);
        for (let i = 0; i < 640; i++) {
          const a = Math.min(1, (100 + level(latest, frequency(i / 640))) / 85);
          row.data.set([14 + 240 * a * a, 22 + 208 * a, 30 + 130 * Math.sin(a * 2.7), 255], i * 4);
        }
        ctx.putImageData(row, 0, 179);
      }
    }
    const f = frozen || latest;
    spectrum($('frequency'), f, true);
    const { c, w, h } = surface($('time'));
    $('sample').textContent = f
      ? [
          paused ? 'Paused' : frozen ? 'Frozen · still capturing' : 'Live',
          f.t.toFixed(2) + ' s',
          Math.round(f.rpm) + ' RPM',
          f.step.toFixed(2) + ' Hz/bin'
        ].join('  ·  ')
      : 'Waiting for audio on this bus';
    if (!f) return;
    if ($('trace').value === 'Spectral history') {
      if (frozen?.history) {
        const still = document.createElement('canvas');
        still.width = 640;
        still.height = 180;
        still.getContext('2d').putImageData(frozen.history, 0, 0);
        c.drawImage(still, 40, 0, w - 58, h);
      } else c.drawImage(history, 40, 0, w - 58, h);
    } else {
      c.fillStyle = ink;
      c.fillText('Amplitude ±1  ·  ' + (1000 / f.step).toFixed(1) + ' ms', 16, 20);
      c.strokeStyle = mint;
      c.beginPath();
      f.wave.forEach((n, i) => c.lineTo((w * i) / f.wave.length, h * (0.5 - 0.49 * n)));
      c.stroke();
    }
  }
  return { tick, detach };
}
