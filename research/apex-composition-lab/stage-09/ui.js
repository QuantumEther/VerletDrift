const icons = {
  mix: 'M5 3v9m0 4v5M12 3v3m0 4v11M19 3v11m0 4v3M2 12h6v4H2zM9 6h6v4H9zM16 14h6v4h-6z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  down: 'm6 9 6 6 6-6',
  plus: 'M5 12h14M12 5v14',
  bank: 'M4 4h16v16H4z M7 9h2v6H7z M12 7v10 M16 9v6',
  record: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 13h6 M9 16h6',
  undo: 'M8 4 3 9l5 5M3 9h12a6 6 0 0 1 0 12h-4',
  redo: 'M16 4l5 5-5 5M21 9H9a6 6 0 0 0 0 12h4',
  folder: 'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v10H2zM3 11h18',
  save: 'M4 3h13l4 4v14H3V3zM8 3v7h8V3M8 21v-7h8v7',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
  list: 'M3 18h4v-4h5v-4h5V6h4',
  loop: 'M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3m4 4v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3',
  stop: 'M5 5h14v14H5z',
  go: 'M6 4 20 12 6 20Z',
  arrange: 'M3 8h5v8H3zM16 3h5v6h-5zM16 15h5v6h-5zM8 12h4V6h4m-4 6v6h4',
  expand: 'M4 10V4h6m10 10v6h-6M4 4l6 6m10 10-6-6',
  fit: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  activity: 'M2 12h5l3-9 4 18 3-9h5',
  pulse: 'M2 18h5V6h8v12h7',
  wave: 'M2 10v4M6 6v12m4-15v18m4-14v10m4-12v14m4-10v6',
  keys: 'M2 4h20v16H2zM7 4v10M12 4v16M17 4v10',
  tune: 'M2 7h4m4 0h12M2 17h12m4 0h4M8 4v6m8 4v6',
  pedal: 'M4 21 11 3h9l-7 18zM10 9l4 3m-6 1 4 3',
  dial: 'M3 17a10 10 0 1 1 18 0M12 14l5-6M10 16h4',
  map: 'M4 3v17h17M7 16 18 6M13 6h5v5',
  sine: 'M2 12q5-17 10 0t10 0',
  filter: 'M2 5h7c7 0 6 15 13 15M10 10v2m0 4v2',
  volume: 'M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8m3-11q6 7 0 14',
  engine: 'M2 9v8h5l3 3h8v-4h4V9h-4V6H7v3zM8 3h7',
  space: 'M8 6a6 6 0 1 0 0 12A6 6 0 0 0 8 6m8 0a6 6 0 1 0 0 12 6 6 0 0 0 0-12'
};
const icon = (k, size = 16) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="' +
  (['go', 'stop'].includes(k) ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[k] +
  '"/></svg>';
all('[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)));
let pending = null,
  zoom = 1,
  ox = 0,
  oy = 0,
  drag = null,
  alertTime = 0,
  frame = 0,
  plot = [],
  wasFull = false;
function progress(el) {
  el.style.setProperty('--progress', (100 * (+el.value - el.min)) / (el.max - el.min) + '%');
}
function warn(msg, bad = true) {
  $('guidance').textContent = msg;
  $('guidance').classList.toggle('alert', bad);
  alertTime = performance.now() + 5700;
}
function buttons() {
  if (!g) return;
  $('sweep').hidden = live() || !(first('rpm') && first('speed') && first('throttle'));
  $('sweep').textContent = driveStart === null ? 'Drive phrase' : 'Take control';
  $('sweep').classList.toggle('on', driveStart !== null);
  $('undo').disabled = !history9.length;
  $('redo').disabled = !future.length;
  $('go').innerHTML =
    icon('go') +
    (running
      ? eventVoice()
        ? 'Test hit'
        : first('scale')
          ? 'Play note'
          : 'Restart'
      : eventVoice()
        ? 'Arm'
        : 'Play' + (first('scale') ? ' note' : ''));
  $('go').disabled = !g?.nodes.length || !!busy;
  if (live())
    $('go').innerHTML =
      icon('engine') + (busy || (running ? 'Engine details' : missing() ? 'Relink WAV' : 'Start engine'));
  $('go').classList.toggle('mint', !keyable() || live());
  $('sequence').classList.toggle('mint', keyable() && !playing);
  $('sequence').classList.toggle('on', playing);
  $('loop').classList.toggle('on', loop);
  $('unsolo').hidden = !solo;
}
function keyable() {
  if (live()) return false;
  let s = first('scale');
  return !!s && (!srcOf(s.id, 'Degree') || srcOf(s.id, 'Degree').k === 'keys');
}
function renderedKeys() {
  const n = first('scale');
  $('keys').innerHTML = !keyable()
    ? ''
    : [...n.p.cents, 1200]
        .map(
          (v, i) =>
            '<button data-pad="' +
            i +
            '" class="pad" title="Play degree ' +
            (i + 1) +
            '"><kbd>' +
            notes[i] +
            '</kbd><b>' +
            String(i + 1).padStart(2, '0') +
            '</b><span>' +
            v +
            ' ¢</span></button>'
        )
        .join('');
  all('.pad').forEach((b) => (b.onclick = () => one(+b.dataset.pad)));
  $('sequence').hidden = $('loop').hidden = !keyable();
}
function render(fit = false) {
  compute();
  $('patchname').textContent = g.name;
  $('title').textContent = g.name;
  $('counter').textContent = g.nodes.length + ' nodes';
  renderedKeys();
  const sources = pedals.filter((k) => first(k));
  $('controls').innerHTML = sources
    .map((k) => {
      let [min, max] = ranges[out(first(k))];
      return (
        '<label><div class="split">' +
        spec[k][0] +
        '<output id="dv-' +
        k +
        '"></output></div><input type="range" aria-label="' +
        spec[k][0] +
        '" id="d-' +
        k +
        '" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        (max === 1 ? 0.001 : 1) +
        '" value="' +
        drive[k] +
        '"></label>'
      );
    })
    .join('');
  for (let k of sources) {
    let el = $('d-' + k);
    progress(el);
    el.oninput = () => setDrive(k, +el.value);
  }
  $('hint').textContent =
    first('rpm') && first('throttle') && first('speed')
      ? 'Move a fader to take control'
      : keyable()
        ? 'A – ' +
          notes[first('scale').p.cents.length] +
          '  ·  Play pads  /  ' +
          (first('throttle') || first('rpm') ? 'W  ·  Rev' : 'Space  ·  Play / stop')
        : first('throttle') || first('rpm')
          ? 'Hold W to rev  ·  Space to play or stop'
          : 'Space  ·  Play / stop';
  if (live()) driverPanel();
  if (!keyable()) {
    clearTimeout(seq);
    playing = false;
  }
  drawGraph();
  inspect();
  buttons();
  if (fit) fitGraph();
  paint();
}
function val(n) {
  let v = values.get(n.id),
    t = plan.types.get(n.id);
  if (n.mute) return 'Muted';
  if (n.k === 'mix') return n.p.listen ? 'Input ' + n.p.listen.toUpperCase() : 'A + B';
  if (n.k === 'motor') return vehicle.mode === 'off' ? 'Stopped' : fmt(vehicle.rpm, 0) + ' RPM';
  if (n.k === 'out') return levelDB(peaks.get(n.id));
  if (t === 'Trigger') return performance.now() - (lastPulse.get(n.id) ?? -1000) < 200 ? 'Hit' : 'Ready';
  if (v === undefined) return 'No input';
  if (t === 'Degree') return 'Degree ' + (v + 1);
  if (t === 'Ratio' || n.k === 'gain') return fmt(v * 100, 1) + '%';
  if (t === 'Rate') return fmt(v, 2) + ' /s';
  if (n.k === 'engine' || t === 'RPM') return fmt(v, 0) + ' RPM';
  if (t === 'km/h') return fmt(v) + ' km/h';
  if (n.k === 'pan' || t === 'Pan')
    return v === 0 ? 'Center' : fmt(Math.abs(v) * 100, 0) + (v < 0 ? '% L' : '% R');
  if (t === 'Auto') return fmt(v, 3);
  return fmt(v, 2) + ' Hz';
}
function graphTitle(n) {
  return n.k === 'scale'
    ? 'Maqam · ' + n.p.name
    : n.k === 'voice'
      ? n.p.sound === 'Blip'
        ? 'Blip sample'
        : n.p.sound === 'Local' || bankFor(n)?.kind === 'recording'
          ? 'Local sample'
          : 'Bayan'
      : spec[n.k][0];
}
function jack(n, i) {
  let input = i !== 'out',
    t = input ? ins(n)[i] : plan.types.get(n.id),
    label = input ? i : t === 'Ratio' ? '0 – 1' : t === 'Auto' ? 'Value' : t;
  return (
    '<button data-port="' +
    i +
    '" data-id="' +
    n.id +
    '" aria-label="' +
    esc(graphTitle(n)) +
    ' ' +
    (input ? 'input ' : 'output ') +
    label +
    '" class="jack ' +
    cls(t) +
    ' ' +
    (input ? 'in' : 'out') +
    (g.links.some((l) => (input ? l.b === n.id && l.i === i : l.a === n.id)) ? ' used' : '') +
    '">' +
    label +
    '</button>'
  );
}
function drawGraph() {
  $('nodes').innerHTML = g.nodes
    .map((n) => {
      let ports = Object.keys(ins(n));
      if (!ports.length) ports = [''];
      return (
        '<div tabindex="0" class="node ' +
        cls(out(n)) +
        (n.id === selected ? ' selected' : '') +
        (n.mute ? ' off' : '') +
        '" data-node="' +
        n.id +
        '" style="left:' +
        n.x +
        'px;top:' +
        n.y +
        'px"><div class="title">' +
        icon(spec[n.k][3], 17) +
        esc(graphTitle(n)) +
        '</div>' +
        ports
          .map(
            (i, j) =>
              '<div class="jackrow">' +
              (i ? jack(n, i) : '') +
              (j === 0 && n.k !== 'out' ? jack(n, 'out') : '') +
              '</div>'
          )
          .join('') +
        '<div class="nval"><span id="v-' +
        n.id +
        '"></span>' +
        (cls(out(n)) === 'ac' ? '<span class="bar"><s id="m-' + n.id + '"></s></span>' : '') +
        '</div></div>'
      );
    })
    .join('');
  $('empty').innerHTML = g.nodes.length
    ? ''
    : '<h2>Start with a sound</h2><p>Add an oscillator, then connect Audio to Output.</p><button id="starter">Add oscillator</button>';
  if ($('starter')) $('starter').onclick = () => addNode('osc');
  drawLines();
}
function coord(id, i) {
  const n = by(id);
  return [n.x + (i === 'out' ? 168 : 0), n.y + 56 + (i === 'out' ? 0 : 30 * Object.keys(ins(n)).indexOf(i))];
}
function curvePath([a, b], [c, d]) {
  let dx = Math.max(28, Math.abs(c - a) * 0.51);
  return 'M' + a + ',' + b + ' C' + (a + dx) + ',' + b + ' ' + (c - dx) + ',' + d + ' ' + c + ',' + d;
}
function drawLines() {
  $('lines').innerHTML =
    g.links
      .map((l, i) => {
        let path = curvePath(coord(l.a, 'out'), coord(l.b, l.i));
        return (
          '<path class="hit" data-wire="' +
          i +
          '" d="' +
          path +
          '"/><path class="wire ' +
          cls(out(by(l.a))) +
          (wireSel === l ? ' active' : '') +
          '" d="' +
          path +
          '"/>'
        );
      })
      .join('') + '<path id="draft" class="wire cc active"/>';
}
function moveCables(id) {
  const paths = $('lines').children;
  g.links.forEach((l, i) => {
    if (l.a !== id && l.b !== id) return;
    const d = curvePath(coord(l.a, 'out'), coord(l.b, l.i));
    paths[2 * i].setAttribute('d', d);
    paths[2 * i + 1].setAttribute('d', d);
  });
}
function transform() {
  $('world').style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + zoom + ')';
}
function fitGraph() {
  if (!g.nodes.length) return;
  const blocks = all('.node'),
    xs = g.nodes.map((n) => n.x),
    ys = g.nodes.map((n) => n.y),
    x = Math.min(...xs),
    y = Math.min(...ys);
  const w = Math.max(...xs) + 168 - x,
    h = Math.max(...g.nodes.map((n, i) => n.y + blocks[i].offsetHeight)) - y;
  const area = $('viewport');
  zoom = clamp(Math.min((area.clientWidth - 54) / w, (area.clientHeight - 32) / h), 0.28, 1.22);
  ox = (area.clientWidth - w * zoom) / 2 - x * zoom;
  oy = (area.clientHeight - h * zoom) / 2 - y * zoom;
  transform();
}
function select(id, w = null) {
  if (selected !== id || w !== wireSel) $('inside').scrollTop = 0;
  selected = id;
  wireSel = w;
  all('.node').forEach((el) => el.classList.toggle('selected', el.dataset.node === id));
  drawLines();
  inspect();
}
function cancelLink() {
  pending = null;
  all('.pending').forEach((x) => x.classList.remove('pending'));
  $('draft')?.removeAttribute('d');
}
function plug(el) {
  const { id, port } = el.dataset;
  if (!pending) {
    pending = { id, port };
    el.classList.add('pending');
    return;
  }
  let a = pending;
  cancelLink();
  if (a.port === 'out' && port !== 'out') connect(a.id, id, port);
  else if (a.port !== 'out' && port === 'out') connect(id, a.id, a.port);
  else if (a.id !== id || a.port !== port) warn('Connect one output on the right to an input on the left.');
}
const viewport = $('viewport');
viewport.onpointerdown = (e) => {
  if (e.button !== 0 || e.target.closest('#empty')) return;
  let b = e.target.closest('.jack'),
    n = e.target.closest('.node'),
    l = e.target.dataset.wire;
  if (l != null) {
    let w = g.links[+l];
    select(w.a, w);
    return;
  }
  if (b) {
    e.preventDefault();
    let fresh = !pending;
    plug(b);
    if (fresh) drag = { port: b, sx: e.clientX, sy: e.clientY };
    return;
  }
  cancelLink();
  let item = n ? by(n.dataset.node) : null;
  if (item) select(item.id);
  drag = {
    item,
    before: snapshot(),
    sx: e.clientX,
    sy: e.clientY,
    x: item?.x ?? ox,
    y: item?.y ?? oy,
    el: n
  };
  viewport.setPointerCapture(e.pointerId);
};
viewport.onkeydown = (e) => {
  if (e.key === 'Enter' && e.target.dataset.node) select(e.target.dataset.node);
};
viewport.onclick = (e) => {
  let b = e.target.closest('.jack');
  if (b && e.detail === 0) plug(b);
};
document.addEventListener('pointermove', (e) => {
  if (pending && $('draft') && by(pending.id)) {
    let rc = viewport.getBoundingClientRect(),
      p = [(e.clientX - rc.left - ox) / zoom, (e.clientY - rc.top - oy) / zoom],
      q = coord(pending.id, pending.port);
    $('draft').setAttribute('d', pending.port === 'out' ? curvePath(q, p) : curvePath(p, q));
  }
  if (!drag || drag.port) return;
  let d = drag,
    x = e.clientX - d.sx,
    y = e.clientY - d.sy;
  if (d.item) {
    d.item.x = d.x + x / zoom;
    d.item.y = d.y + y / zoom;
    d.el.style.left = d.item.x + 'px';
    d.el.style.top = d.item.y + 'px';
    moveCables(d.item.id);
  } else {
    ox = d.x + x;
    oy = d.y + y;
    transform();
  }
});
function endDrag(e) {
  if (!drag) return;
  let d = drag;
  drag = null;
  if (d.port && pending && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) {
    let b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.jack');
    if (b && b !== d.port) plug(b);
    else if (viewport.contains(document.elementFromPoint(e.clientX, e.clientY))) palette({ ...pending });
    else cancelLink();
  } else if (d.item) push(d.before);
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', () => {
  drag = null;
  cancelLink();
});
viewport.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const b = viewport.getBoundingClientRect(),
      x = e.clientX - b.left,
      y = e.clientY - b.top,
      z = clamp(zoom * Math.exp(-e.deltaY * 0.0018), 0.24, 2);
    ox = x - ((x - ox) * z) / zoom;
    oy = y - ((y - oy) * z) / zoom;
    zoom = z;
    transform();
  },
  { passive: false }
);
function dispInfo() {
  if (live()) {
    refreshDriver();
    return;
  }
  let s = first('scale'),
    v = first('voice'),
    a = v || first('osc') || first('engine'),
    f = first('filter');
  $('tag').textContent = v
    ? ['Natural', 'Authority'].includes(v.p.sound)
      ? (assets.private ? 'ElectroBayan   /   ' : 'Generated reed   /   ') + v.p.sound
      : v.p.sound === 'Blip'
        ? 'Generated   /   Blip'
        : isBank(v)
          ? 'Bank   /   ' + v.p.bankRef.name
          : 'Sample   /   Local'
    : a
      ? spec[a.k][0] + '   /   Synth'
      : 'Stage 09   /   Workbench';
  $('desc').textContent = !$('sweep').hidden
    ? 'RPM → degree   /   Throttle → filter   /   Speed → pan'
    : s
      ? note(s.p.root) + ' root · ' + fmt(s.p.root, 2) + ' Hz   /   ' + s.p.cents.length + ' degrees'
      : a
        ? first('edge')
          ? 'Trigger a sample with a fast pedal gesture.'
          : first('map')
            ? 'Move the ' +
              spec[pedals.find((k) => first(k)) || 'throttle'][0].toLowerCase() +
              ' control while playing.'
            : 'Select a node to adjust its sound.'
        : 'Build a signal path below.';
  $('readout').textContent = s ? val(s) : f ? val(f) : a ? val(a) : '';
}
function plotWave(canvas, samples, colour, wide) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  let x0 = wide ? w * (w < 600 ? 0.64 : 0.43) : 0,
    width = w - x0 - (wide ? 18 : 0),
    mid = h / 2;
  c.strokeStyle = '#89ecd316';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = x0; i < w; i += 24) {
    c.moveTo(i, 0);
    c.lineTo(i, h);
  }
  for (let y = mid % 20; y < h; y += 20) {
    c.moveTo(x0, y);
    c.lineTo(w, y);
  }
  c.stroke();
  c.strokeStyle = colour;
  c.beginPath();
  let peak = 0;
  for (let a of samples) peak = Math.max(peak, Math.abs(a));
  let factor = (h * (wide ? 0.31 : 0.43)) / Math.max(0.016, peak);
  if (samples.length > 5000) {
    for (let i = 0; i < width; i += 3) {
      let offset = Math.floor((i / width) * samples.length),
        n = 0;
      for (let j = 0; j < 160; j++) n = Math.max(n, Math.abs(samples[offset + j] || 0));
      c.moveTo(x0 + i, mid - n * factor);
      c.lineTo(x0 + i, mid + n * factor);
    }
    c.lineWidth = 1.65;
  } else {
    for (let i = 0; i < width; i++) {
      let v = samples[Math.floor((i * samples.length) / width)] || 0;
      c.lineTo(x0 + i, mid - v * factor);
    }
    c.lineWidth = 1.6;
    c.shadowColor = colour;
    c.shadowBlur = 5;
  }
  c.stroke();
  c.shadowBlur = 0;
}
function paint() {
  let t = performance.now(),
    peakMaster = peak(finalMeter);
  for (let n of g.nodes) {
    let x = $('v-' + n.id);
    if (x) x.textContent = val(n);
    let bar = $('m-' + n.id);
    if (bar) {
      let p = peak(rack.get(n.id)?.meter);
      peaks.set(n.id, p);
      bar.style.width = clamp(p * 220, 0, 100) + '%';
    }
    if ($('dv-' + n.k)) $('dv-' + n.k).textContent = val(n);
  }
  for (let el of all('.pad')) {
    let active = +el.dataset.pad === degree;
    el.classList.toggle('sel', active);
    el.classList.toggle('sounding', active && running);
  }
  dispInfo();
  let s = first('voice')?.p.sound,
    arr = running
      ? finalMeter?.buf
      : s === 'Bank'
        ? bankFor(first('voice'))?.entries[0]?.raw.getChannelData(0)
        : pcm[s];
  $('plotlabel').textContent = running ? 'Live output' : arr ? 'Source waveform' : 'Output · idle';
  if (!running && arr) {
    if (plot !== arr) {
      plot = arr;
      plotWave($('scope'), arr, '#5dd5b6', true);
    }
  } else {
    plot = null;
    plotWave($('scope'), arr || [], '#6af1c9', true);
  }
  let issue = silence(),
    msg = !volume
      ? 'Master muted · raise the volume.'
      : issue ||
        (!running
          ? 'Ready · ' + (keyable() ? 'press Play scale or a pad.' : 'press Play to listen.')
          : ctx.state !== 'running'
            ? 'Audio suspended · click Play.'
            : peakMaster < 0.0001
              ? 'No signal at output · check Trace.'
              : solo
                ? 'Solo · ' + graphTitle(by(solo))
                : 'Signal at output');
  if ($('status').textContent !== msg) $('status').textContent = msg;
  $('led').classList.toggle('live', peakMaster > 0.0001);
  $('db').textContent = levelDB(peakMaster);
  let c = $('meter').getContext('2d');
  for (let i = 0; i < 23; i++) {
    c.fillStyle =
      i < 23 * (1 + (20 * Math.log10(peakMaster || 1e-6)) / 60)
        ? i > 20
          ? '#ff997a'
          : i > 17
            ? '#f7be75'
            : '#61dcb9'
        : '#343e47';
    c.fillRect(i * 6, 1, 4, 12);
  }
  if (pending || t > alertTime) {
    $('guidance').classList.remove('alert');
    $('guidance').textContent = pending
      ? 'Choose the opposite socket, or press Esc to cancel.'
      : 'Select a node to edit  ·  Drag between sockets to connect  ·  Click a cable to inspect  ·  Scroll to zoom';
  }
  updateInspector();
}
function animate(now) {
  if (now - frame > 40 && g) {
    frame = now;
    if (driveStart !== null) {
      let u = clamp((now - driveStart) / 8600, 0, 1);
      let demand = clamp(0.18 + 0.7 * Math.sin(Math.PI * u) + 0.17 * Math.sin(8 * Math.PI * u), 0, 1);
      let rise = clamp(u < 0.55 ? u / 0.55 : (1 - u) / 0.45, 0, 1);
      setDrive('throttle', demand, true);
      setDrive('rpm', 930 + 5570 * rise, true);
      setDrive('speed', 100 - 92 * Math.cos(2 * Math.PI * u), true);
      if (u === 1) stop();
    }
    if (!live() || !running) compute(now < prevTime ? performance.now() : now);
    paint();
  }
  requestAnimationFrame(animate);
}
