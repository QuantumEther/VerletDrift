// The existence of the recorded engine node selects the vehicle clock for
// all physical sources in this patch. Other patches retain their free faders.
const live = () => !!g && !!first('motor');
const idleVehicle = () => ({
  mode: 'off',
  rpm: 0,
  speedKmh: 0,
  throttle: 0,
  rawThrottle: 0,
  gear: 0,
  brake: false,
  clutch: 0
});
let vehicle = idleVehicle(),
  engineFrame,
  engineSession,
  engineFeed,
  backend = '',
  busy = '',
  attempt = 0;
let engineAsset = null,
  decodedAsset = null,
  sourceInfo = null;
const demoSource = { kind: 'fixture', name: 'Generated demo' };
const choiceSource = () => first('motor')?.p.source;
const sameSource = (a, b) =>
  a && b && a.kind === b.kind && (a.kind === 'file' ? a.digest === b.digest : a.name === b.name);
const engineFor = (ref) =>
  libraryEngines.get(ref.digest) || (sameSource(ref, engineAsset?.ref) ? engineAsset : null);
const missing = () => live() && choiceSource().kind === 'file' && !engineFor(choiceSource());
const shortcuts = { KeyW: 'throttle', KeyS: 'brake', KeyA: 'clutch' };
const heldDrive = new Set();
const decoded = async (value) => {
  const data = new Blob([bytes(value)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(data);
};
function telemetry(s, mode) {
  if (!live()) return;
  vehicle = s;
  backend = mode;
  Object.assign(drive, {
    rpm: s.rpm,
    speed: s.speedKmh,
    brake: +s.brake,
    clutch: s.clutch,
    throttle: s.throttle
  });
  if (running) compute();
}
let mounting;
function mountEngine() {
  return (mounting ??= initializeEngine().catch((e) => {
    mounting = null;
    throw e;
  }));
}
async function initializeEngine() {
  if (engineSession) return engineSession;
  engineFeed = ctx.createGain();
  const embedded = await (await decoded(assets.host)).text();
  const frame = document.createElement('iframe');
  frame.id = 'powertrain';
  frame.title = 'Audio processor';
  frame.inert = true;
  frame.setAttribute('aria-hidden', 'true');
  frame.audio = { context: ctx, inlet: engineFeed, telemetry };
  engineFrame = frame;
  const loaded = new Promise((resolve) => (frame.onload = resolve));
  frame.srcdoc = embedded;
  document.body.append(frame);
  await loaded;
  if (!frame.audio.host) {
    engineFeed.disconnect();
    frame.remove();
    throw Error('Engine could not initialize. Use a current desktop browser.');
  }
  engineSession = frame.audio.host;
  return engineSession;
}
let decodeQueue = Promise.resolve();
function acceptSource(api, file, ref) {
  const task = decodeQueue.then(async () => {
    const info = await api.load(file, ref.kind === 'fixture');
    decodedAsset = ref;
    sourceInfo = info;
    return info;
  });
  decodeQueue = task.catch(() => {});
  return task;
}
async function prepareEngine(ticket) {
  const api = await mountEngine();
  const ref = choiceSource();
  if (!ref || missing()) throw Error('Relink your recording first.');
  await decodeQueue;
  if (ticket !== attempt) return;
  if (!sameSource(ref, decodedAsset)) {
    const file = ref.kind === 'fixture' ? await (await decoded(assets.fixture)).blob() : engineFor(ref).file;
    if (ticket === attempt) await acceptSource(api, file, ref);
  }
  return api;
}
function driveRelease() {
  heldDrive.clear();
  engineSession?.release();
  if ($('d-demand')) {
    $('d-demand').value = 0;
    progress($('d-demand'));
  }
}
function stopMotor() {
  attempt++;
  busy = '';
  driveRelease();
  engineSession?.stop();
  vehicle = idleVehicle();
  if (live()) Object.assign(drive, { rpm: 0, speed: 0, throttle: 0, brake: 0, clutch: 0 });
}
async function startMotor() {
  if (libraryTask) {
    warn('Wait for the library scan or cancel it.');
    return;
  }
  if (busy || running) return;
  if (missing()) {
    select(first('motor').id);
    $('engineFile').click();
    warn('Relink ' + choiceSource().name + ' or select the generated demo.');
    return;
  }
  const ticket = ++attempt;
  try {
    audioOn();
    busy = 'Loading engine…';
    buttons();
    const api = await prepareEngine(ticket);
    if (ticket !== attempt) return;
    if (ctx.state !== 'running') await ctx.resume();
    if (ticket !== attempt) return;
    busy = 'Starting…';
    buttons();
    const state = await api.start();
    if (ticket !== attempt) return;
    telemetry(state, backend);
    busy = '';
    running = true;
    alertTime = 0;
    rebuild();
    buttons();
    inspect();
  } catch (e) {
    if (ticket === attempt) {
      stop();
      show(
        'Engine unavailable',
        '<p>' + esc(e.message) + '</p><p>Select Recorded engine to choose a different source.</p>'
      );
    }
  }
}
function engineControl(key, value) {
  if (!live() || !running) return;
  if (key === 'gear') engineSession.gear(+value);
  else engineSession.pedal(key, +value);
}
async function loadEngineFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  const n = first('motor');
  if (!file || !n || busy || running || libraryTask) return;
  const token = ++attempt;
  try {
    busy = 'Checking WAV…';
    buttons();
    if (file.size > 160000000) throw Error('Choose a WAV under 160 MB.');
    audioOn();
    const data = await file.arrayBuffer();
    const header = new TextDecoder().decode(data.slice(0, 12));
    if (!header.startsWith('RIFF') || !header.endsWith('WAVE'))
      throw Error('Choose an uncompressed engine WAV.');
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
    if (missing() && n.p.source.digest !== digest)
      throw Error('Different recording. Relink the original file or explicitly switch to the demo first.');
    if (token !== attempt) return;
    const api = await mountEngine();
    if (token !== attempt) return;
    const ref = { kind: 'file', name: file.name.slice(0, 120), digest };
    const info = await acceptSource(api, file, ref);
    if (token !== attempt || n !== first('motor')) return;
    engineAsset = { ref, file };
    libraryEngines.set(ref.digest, engineAsset);
    decodedAsset = ref;
    sourceInfo = info;
    change(() => (n.p.source = ref));
    warn('Ready · ' + ref.name + ' · ' + info.loops + ' recorded loops', false);
  } catch (error) {
    if (token === attempt)
      show(
        'Could not load WAV',
        '<p>' +
          esc(error.message) +
          '</p><p>Use the 92.107 second original. Your previous source is unchanged.</p>'
      );
  } finally {
    if (token === attempt) {
      busy = '';
      buttons();
      inspect();
    }
  }
}
function vehicleKey(e) {
  const key = shortcuts[e.code];
  if (key) {
    heldDrive.add(e.code);
    engineControl(key, 1);
    e.preventDefault();
    return true;
  }
  if (/^(Digit[1-6]|KeyN|KeyR)$/.test(e.code)) {
    engineControl('gear', e.code === 'KeyN' ? 0 : e.code === 'KeyR' ? -1 : Number(e.key));
    return true;
  }
  return false;
}
function driverPanel() {
  const mix = first('mix');
  $('controls').innerHTML =
    '<div class="pedals"><label><span class="split">Throttle · W <output id="pedalRead"></output></span><input type="range" min="0" max="1" step=".01" id="d-demand" value="' +
    vehicle.rawThrottle +
    '" aria-label="Pedal demand"></label>' +
    '<div class="row"><button id="brake" title="Hold S to brake">Brake <kbd>S</kbd></button><button id="clutch" title="Hold A to disengage the clutch">Clutch <kbd>A</kbd></button></div>' +
    '<label class="row">Gear <select id="gears" aria-label="Gear">' +
    [-1, 0, 1, 2, 3, 4, 5, 6]
      .map((x) => '<option value="' + x + '">' + (x === -1 ? 'R' : x || 'N') + '</option>')
      .join('') +
    '</select></label>' +
    (mix
      ? '<div class="row monitor" aria-label="Monitor"><button data-listen="a"></button><button data-listen="b"></button><button data-listen="">Both</button></div>'
      : '') +
    '</div>';
  const pedal = $('d-demand');
  progress(pedal);
  pedal.oninput = () => {
    engineControl('throttle', pedal.value);
    progress(pedal);
  };
  $('gears').onchange = (e) => {
    engineControl('gear', e.target.value);
    e.target.blur();
  };
  for (const key of ['brake', 'clutch']) {
    const b = $(key);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      engineControl(key, 1);
    };
    b.onlostpointercapture = () => engineControl(key, 0);
    b.onkeydown = (e) => {
      if (['Space', 'Enter'].includes(e.code)) {
        e.preventDefault();
        e.stopPropagation();
        engineControl(key, 1);
      }
    };
    b.onkeyup = b.onblur = () => engineControl(key, 0);
  }
  if (mix)
    for (const button of all('[data-listen]')) {
      const side = button.dataset.listen;
      if (side) button.textContent = branchName(mix, side);
      button.onclick = () => {
        const before = snapshot();
        mix.p.listen = side;
        push(before);
        compute();
        refreshDriver();
      };
    }
  $('hint').textContent = 'W rev  ·  A clutch  ·  S brake  ·  N / 1–6 shift';
  refreshDriver();
}
function refreshDriver() {
  if (!$('gears')) return;
  const s = vehicle,
    mix = first('mix');
  $('tag').textContent =
    busy || (missing() ? 'Missing · ' : s.mode === 'off' ? 'Ready · ' : s.mode + ' · ') + choiceSource().name;
  $('desc').textContent =
    fmt(s.rpm, 0) +
    ' RPM   /   ' +
    fmt(s.speedKmh, 1) +
    ' km/h   /   Gear ' +
    (s.gear === -1 ? 'R' : s.gear || 'N');
  $('readout').textContent =
    'Opening ' + fmt(100 * s.throttle, 0) + '%' + (first('scale') ? '   /   ' + val(first('scale')) : '');
  if (heldDrive.has('KeyW')) {
    $('d-demand').value = 1;
    progress($('d-demand'));
  }
  $('pedalRead').textContent = fmt(100 * s.rawThrottle, 0) + '%';
  $('brake').classList.toggle('on', s.brake);
  $('clutch').classList.toggle('on', s.clutch > 0.2);
  if (document.activeElement !== $('gears')) $('gears').value = s.gear;
  for (const id of ['gears', 'brake', 'clutch', 'd-demand']) $(id).disabled = !running;
  if (mix)
    for (const b of all('[data-listen]'))
      b.setAttribute('aria-pressed', String(mix.p.listen === b.dataset.listen));
}
function branchName(mix, side) {
  let n = srcOf(mix.id, side.toUpperCase());
  while (n && ['pan', 'gain', 'filter'].includes(n.k)) n = srcOf(n.id, 'In');
  return n?.k === 'motor' ? 'Engine' : n ? graphTitle(n) : 'Input ' + side.toUpperCase();
}
