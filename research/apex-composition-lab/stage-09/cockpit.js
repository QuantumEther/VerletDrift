let tray = '';
const testRange = (n) => (n.k === 'rpm' ? [0, 10000] : ranges[out(n)]);
const pinned = (id, key) => g.pins?.some((p) => p.id === id && p.key === key);
const controlPort = (n, key) => (key === 'level' && n.k === 'voice' ? 'Level' : portFor[key]);
const driver = (id, key) => {
  const port = controlPort(by(id), key);
  return port && srcOf(id, port);
};
const drivingTrim = (id, key) => key === 'level' && by(id).k === 'voice';
const pinHTML = (id, key) =>
  '<button data-pin="' +
  id +
  '-' +
  key +
  '" class="pin ' +
  (pinned(id, key) ? 'on' : '') +
  '" title="' +
  (pinned(id, key) ? 'Unpin' : 'Pin to Cockpit') +
  '" aria-label="' +
  (pinned(id, key) ? 'Unpin ' : 'Pin ') +
  controlLabels[key] +
  '">' +
  icon('pin', 14) +
  '</button>';
function parameterHTML({ id, key }, exposed = false) {
  const n = by(id),
    name =
      (containerOf(id) && groupDisplay(containerOf(id))) ||
      (n.k === 'map' && ownersOf(n).length
        ? ownersOf(n)
            .map(groupDisplay)
            .join(' + ')
        : graphTitle(n)),
    type = plan.types.get(id);
  const [min, max] =
    n.k === 'map'
      ? g.links.find((l) => l.a === id)
        ? socketRange(by(g.links.find((l) => l.a === id).b), g.links.find((l) => l.a === id).i, 'permitted')
        : limits[key]
      : limits[key];
  const step = max >= 100 ? 1 : 0.01;
  const title = (exposed ? '' : name + ' · ') + controlLabels[key],
    driven = driver(id, key);
  return (
    '<div class="parameter"><span>' +
    esc(title) +
    (controlPort(n, key) && Object.hasOwn(ins(n), controlPort(n, key))
      ? ' <small class="small" title="Accepts a cable">↳</small>'
      : '') +
    '</span><output data-reading="' +
    id +
    '-' +
    key +
    '"></output>' +
    pinHTML(id, key) +
    '<input aria-label="' +
    esc(title) +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    n.p[key] +
    '" data-param="' +
    id +
    '-' +
    key +
    '" ' +
    (driven && !drivingTrim(id, key) ? 'disabled' : '') +
    '></div>'
  );
}
function bindParameters(el) {
  for (const b of all('[data-pin]', el))
    b.onclick = () => {
      const [id, key] = b.dataset.pin.split('-');
      change(() => {
        if (pinned(id, key)) g.pins = g.pins.filter((x) => x.id !== id || x.key !== key);
        else (g.pins ??= []).push({ id, key });
      });
    };
  for (const f of all('[data-param]', el)) {
    const [id, key] = f.dataset.param.split('-');
    progress(f);
    let before;
    f.oninput = () => {
      if (driver(id, key) && !drivingTrim(id, key)) return;
      before ??= snapshot();
      by(id).p[key] = +f.value;
      if (by(id).k === 'map') by(id).p.autoOut = false;
      progress(f);
      compute();
      refreshParameters();
      if (selected === id)
        for (const e of all('[data-field="' + key + '"]')) {
          e.value = f.value;
          progress(e);
        }
    };
    f.onchange = () => {
      if (before) push(before);
      before = null;
    };
  }
  refreshParameters();
}
function refreshParameters() {
  for (const f of all('[data-param]')) {
    const [id, key] = f.dataset.param.split('-'),
      n = by(id);
    if (!n) continue;
    const driven = driver(id, key),
      trim = drivingTrim(id, key),
      v = driven && !trim ? values.get(id) : n.p[key];
    if (document.activeElement !== f && Number.isFinite(v) && +f.value !== v) {
      f.value = v;
      progress(f);
    }
    const o = f.parentElement.querySelector('output');
    if (o)
      o.textContent =
        (driven ? (trim ? 'Applied ' + fmt(voiceLevel(n), 3) + ' · trim ' : 'Driven · ') : '') +
        fmt(v, 2) +
        (['cut', 'hz'].includes(key) || (n.k === 'map' && plan.types.get(id) === 'Hz') ? ' Hz' : '');
  }
}
function setTray(name) {
  if (name && name !== tray && document.body.classList.contains('full')) actions.expand();
  tray = name;
  if (tray === 'pads' && !keyable()) tray = '';
  if (tray === 'mix' && !g.nodes.some((n) => sounds.includes(n.k))) tray = '';
  $('pads').hidden = tray !== 'pads';
  $('channels').hidden = tray !== 'mix';
  if (tray === 'mix') refreshSoundStatus();
  $('padToggle').classList.toggle('on', tray === 'pads');
  $('mixToggle').classList.toggle('on', tray === 'mix');
}
// Solo monitors one processed boundary. Node audition chooses a literal tap.
let soloSource = null;
function processedExit(id) {
  const group = containerOf(id);
  if (group) {
    const exits = groupPorts(group).outputs.filter(
      ({ n }) => out(n) === 'Audio' && g.links.some((l) => l.a === n.id)
    );
    if (exits.length !== 1) return null;
    const seen = new Set([exits[0].n.id]);
    for (const v of seen)
      for (const l of g.links)
        if (l.b === v && out(by(l.a)) === 'Audio') {
          if (!group.members.includes(l.a)) return null;
          seen.add(l.a);
        }
    return seen.has(id) ? exits[0].n.id : null;
  }
  // Legacy flat patches retain a private linear filter / pan chain.
  if (by(id)?.k === 'motor') return id;
  let cursor = id;
  while (cursor) {
    const destinations = g.links.filter((l) => l.a === cursor);
    if (destinations.length !== 1) break;
    const n = by(destinations[0].b);
    if (containerOf(n.id) || !['pan', 'filter', 'gain'].includes(n.k)) break;
    cursor = n.id;
  }
  return cursor;
}
function isolate(id, processed = false) {
  const tap = processed ? processedExit(id) : id;
  if (!tap) {
    warn('Solo needs one independent audio exit. Monitor a specific node inside instead.');
    return;
  }
  const off = solo === tap && soloSource === (processed ? id : null);
  solo = off ? null : tap;
  soloSource = !off && processed ? id : null;
  if (!running) play();
  else monitorNode();
  buttons();
  inspect();
  renderPerformance();
}
function renderPerformance() {
  driveStrip();
  const sources = g.nodes.filter((n) => sounds.includes(n.k));
  $('mixToggle').innerHTML =
    icon('mix') + 'Mix · ' + sources.length + '<small id="missingVoices" hidden></small>';
  $('channels').innerHTML = sources
    .map((n) => {
      const other = containerOf(n.id);
      const siblings = other?.members.map(by).filter((m) => sounds.includes(m.k));
      const name = other
        ? groupDisplay(other) + (isRegister(n) ? ' · ' + graphTitle(n) : siblings.length > 1 ? ' · ' + (siblings.indexOf(n) + 1) : '')
        : graphTitle(n);
      return (
        '<div class="channel"><button class="chan" data-reveal="' +
        n.id +
        '">' +
        icon(spec[n.k][3]) +
        '<span>' +
        esc(name) +
        '</span></button><span class="bar"><s id="peak-' +
        n.id +
        '"></s></span><input type="range" aria-label="' +
        esc(name) +
        ' level" data-param="' +
        n.id +
        '-level" min="0" max="1" step=".01" value="' +
        n.p.level +
        '"><button class="' +
        (n.mute ? 'on' : '') +
        '" data-mute="' +
        n.id +
        '" title="Mute ' +
        esc(name) +
        '">M</button><button data-solo="' +
        n.id +
        '" aria-label="' + esc('Solo instrument · ' + name) + '" title="Solo instrument · processed output" class="' +
        (soloSource === n.id ? 'on' : '') +
        '">S</button><small class="channelStatus" data-status="' +
        n.id +
        '"></small></div>'
      );
    })
    .join('');
  for (const b of all('[data-mute]'))
    b.onclick = () =>
      change(() => {
        const n = by(b.dataset.mute);
        n.mute = !n.mute;
      });
  for (const b of all('[data-solo]')) b.onclick = () => isolate(b.dataset.solo, true);
  for (const b of all('[data-reveal]'))
    b.onclick = () => {
      home();
      focusNode(viewId(b.dataset.reveal));
    };
  $('pins').innerHTML = (g.pins || []).map((p) => parameterHTML(p)).join('');
  bindParameters($('channels'));
  bindParameters($('pins'));
  setTray(tray);
}
function enginePath() {
  const m = first('motor');
  if (!m) return 'No engine node';
  if (missing()) return 'Missing WAV';
  if (solo === m.id && !m.mute) return 'Solo · direct';
  if (!plan.paths.has(m.id)) return 'Unplugged';
  if (m.mute || !m.p.level) return 'Muted';
  if (live() && !sameSource(renderingRef, m.p.source)) return 'Restart to apply';
  if (srcOf(plan.master.id, 'In') === m) return 'Direct';
  const l = g.links.find((l) => l.a === m.id && plan.paths.has(l.b));
  return 'Via ' + graphTitle(by(l.b));
}
function refreshDriver() {
  if (!$('gears')) return;
  const s = vehicle;
  $('tag').textContent =
    (busy || (live() ? s.mode : 'Ready')) +
    '   /   ' +
    (missing() ? 'Missing WAV' : choiceSource().name.slice(0, 27)) +
    '   ·   ' +
    enginePath();
  $('tag').title = $('tag').textContent;
  $('hint').textContent =
    s.running && !s.gear
      ? 'Hold A · choose 1 · apply W · release A'
      : 'W throttle · A clutch · S brake · N / 1–6 shift';
  $('rev').textContent = Math.round(s.rpm);
  $('velocity').textContent = fmt(s.speedKmh, 1);
  $('ratio').textContent = s.gear === -1 ? 'R' : s.gear || 'N';
  refreshDriveStrip();
  $('tach').style.setProperty('--rpm', clamp(s.rpm / (first('motor')?.p.extended ? 100 : 70), 0, 100) + '%');
  $('readout').textContent = keyable()
    ? activeScale().p.name + '   /   ' + val(activeScale())
    : 'Opening ' + fmt(100 * s.throttle, 0) + '%';
  $('pedalRead').textContent = fmt(100 * s.rawThrottle, 0) + '%';
  if (heldDrive.has('KeyW')) {
    $('d-demand').value = 1;
    progress($('d-demand'));
  }
  $('brake').classList.toggle('on', s.brake);
  $('clutch').classList.toggle('on', s.clutch > 0.2);
  if (document.activeElement !== $('gears')) $('gears').value = s.gear;
  for (const id of ['gears', 'brake', 'clutch', 'd-demand']) $(id).disabled = !live();
  for (const n of g.nodes) {
    const meter = $('peak-' + n.id);
    if (meter) meter.style.width = clamp((peaks.get(n.id) || 0) * 260, 0, 100) + '%';
  }
  for (const a of g.groups || []) {
    const meter = $('gm-' + a.id);
    if (meter)
      meter.style.width = clamp(Math.max(...a.members.map((i) => peaks.get(i) || 0)) * 250, 0, 100) + '%';
  }
  refreshParameters();
  refreshSoundStatus();
}
function testControl(n) {
  const [min, max] = testRange(n);
  return (
    section('Source · ' + (n.p.test === undefined ? 'Live' : 'Test')) +
    (n.p.test === undefined
      ? '<button id="testPedal" class="wide">Test this input</button>'
      : field('test', 'Test · ' + out(n), n.p.test, min, max, max <= 1 ? 0.001 : 1) +
        '<button id="toLive" class="mint wide">Return to Live</button>')
  );
}
function bindTest(n) {
  if ($('testPedal'))
    $('testPedal').onclick = () =>
      change(() => {
        n.p.test = clamp(drive[n.k], ...testRange(n));
      });
  if ($('toLive'))
    $('toLive').onclick = () =>
      change(() => {
        delete n.p.test;
      });
}
function cockpitHelp() {
  show(
    'Cockpit',
    section('Drive') +
      '<p>Start engine. Hold A, choose 1, apply throttle with W or the slider, then release A. Shift with 2–6. A disengages the clutch and S brakes. N selects neutral. Esc stops everything. Stop notes leaves the vehicle running.</p>' +
      section('ElectroBayan') +
      '<p>Use the S beside Foundation or Extension to hear one hand. Click the name to inspect the active pitch and rate. Change sound opens the pitch controls, bank choices and undoable drive restore. Try a slow sweep through 2,940 RPM.</p>' +
      section('Build while moving') +
      '<p>Instruments adds to your mix. Try RPM oscillator. Change High in the Inspector and use its pin to keep it on the Cockpit. Choose a vehicle input for Test, then return to Live. Mix → S solos the processed instrument. Inside, audition the source or monitor any processor. Return to mix restores normal listening.</p>' +
      section('Play') +
      '<p>Add a Bayan. Play the pads with Z X C V B H J K L or Play scale. Click Maqam to change tuning. Select an instrument to rename it. Fit opens a clickable overview for larger patches. Double-click an instrument to edit inside. Cockpit returns home.</p>' +
      section('Create') +
      '<p>Drag between sockets. Shift-click connected nodes including a sound source. Choose Create instrument. Keep vehicle inputs and Output outside. Save instrument stores a reusable copy and downloads a file.</p>' +
      section('Recordings & projects') +
      '<p>Click an ElectroBayan name and choose Control existing → Road speed. Add a second voice or keep RPM and add a pitch offset. What controls this sound? reveals the cables and live targets. Open → Examples includes both arrangements and a clutch/brake variation.</p>' +
      '<p>Library adds folders to this session. Assign an engine WAV while stopped. For the unfiltered reference, solo Recorded engine at full level. Save stores a project. Reopen stopped and relink your folders. Keep project files private. Open → Examples includes filtered Live drive.</p>'
  );
}
