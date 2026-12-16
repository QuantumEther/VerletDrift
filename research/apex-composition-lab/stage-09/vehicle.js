// The production host owns the vehicle. Graph edits never mount or start it.
const live = () => vehicle.mode !== 'off';
let mediaError = '',
  renderingRef = null;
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
const choiceSource = () => first('motor')?.p.source ?? g.engine ?? demoSource;
const sameSource = (a, b) =>
  a && b && a.kind === b.kind && (a.kind === 'file' ? a.digest === b.digest : a.name === b.name);
const engineFor = (ref) =>
  libraryEngines.get(ref.digest) || (sameSource(ref, engineAsset?.ref) ? engineAsset : null);
const embeddedEngine = (ref) => ref?.kind === 'file' && ref.digest === assets.fixtureDigest;
const missingEngine = (ref) => ref?.kind === 'file' && !embeddedEngine(ref) && !engineFor(ref);
const missing = () => missingEngine(choiceSource());
const engineLabel = (ref) =>
  ref.kind === 'fixture'
    ? 'Generated demo'
    : embeddedEngine(ref)
      ? ref.name + ' · embedded exact match'
      : ref.digest === personalEngineDigest
        ? ref.name + ' · personal build'
        : ref.name + ' · imported file';
let personalEngineDigest = null;
const shortcuts = { KeyW: 'throttle', KeyS: 'brake', KeyA: 'clutch' };
const heldDrive = new Set();
const decoded = async (value) => {
  const data = new Blob([bytes(value)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(data);
};
function telemetry(s, mode) {
  if (!engineSession) return;
  const stalled = live() && s.mode === 'off' && !busy;
  vehicle = s;
  if (stalled) {
    driveRelease();
    buttons();
    inspect();
    warn('Stalled · start in neutral, hold A, choose 1, apply throttle and release A.');
  }
  backend = mode;
  Object.assign(drive, {
    gear: s.gear,
    demand: s.rawThrottle,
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

  const embedded = await (await decoded(assets.host)).text();
  const frame = document.createElement('iframe');
  frame.id = 'powertrain';
  frame.title = 'Audio processor';
  frame.inert = true;
  frame.setAttribute('aria-hidden', 'true');
  frame.audio = { context: ctx, inlet: ctx.createGain(), feed: engineFeed, telemetry };
  frame.audio.inlet.connect(engineFeed);
  engineFrame = frame;
  const loaded = new Promise((resolve) => (frame.onload = resolve));
  frame.srcdoc = embedded;
  document.body.append(frame);
  await loaded;
  if (!frame.audio.host) {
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
  if (missing()) {
    mediaError = 'Missing WAV';
    return api;
  }
  await decodeQueue;
  if (ticket !== attempt) return;
  if (!sameSource(ref, decodedAsset)) {
    const file =
      ref.kind === 'fixture' || embeddedEngine(ref)
        ? await (await decoded(assets.fixture)).blob()
        : engineFor(ref).file;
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
  vehicle = idleVehicle();
  engineSession?.stop();
  vehicle = idleVehicle();
  renderingRef = null;
  mediaError = '';
  Object.assign(drive, { gear: 0, demand: 0, rpm: 0, speed: 0, throttle: 0, brake: 0, clutch: 0 });
}
async function startMotor() {
  if (libraryTask) {
    warn('Wait for the library scan or cancel it.');
    return;
  }
  if (busy || live()) return;
  const ticket = ++attempt;
  try {
    audioOn();
    busy = 'Loading engine…';
    buttons();
    mediaError = '';
    let api;
    try {
      api = await prepareEngine(ticket);
    } catch (e) {
      if (!engineSession) throw e;
      mediaError = 'WAV unavailable';
      api = engineSession;
    }

    if (ticket !== attempt) return;
    if (ctx.state !== 'running') await ctx.resume();
    if (ticket !== attempt) return;
    const m = first('motor'),
      port = engineFrame.audio;
    const original = choiceSource();
    const preparation = prepareReeds();
    preparation.catch(() => {});
    const dg = !!(drivePack && m?.p.dg && choiceSource().digest === drivePack.digest && !mediaError);
    const split = g.driveEdition === 4;
    await api.configure(
      split,
      dg,
      !!m?.p.extended,
      dg ? (key) => takeBytes(key === 'shift' ? drivePack.shift : drivePack.extended[key]) : null
    );
    if (dg && !port.dg) {
      busy = 'Preparing D/G…';
      port.dg = await loadDG(drivePack, port);
    }
    if (ticket !== attempt) return;
    await preparation;
    if (!sameSource(original, choiceSource()) || m !== first('motor'))
      throw Error('Recording changed. Start again.');
    if (ticket !== attempt) return;
    if (split !== !!port.split) {
      for (const r of rack.values())
        if (r.disposeCabin) {
          r.disposeCabin();
          r.disposeCabin = null;
          r.input.disconnect();
          r.input.connect(r.exit);
        }
      port.inlet.disconnect();
      port.inlet.connect(split ? master : engineFeed);
      port.split = split;
      if (currentBus) {
        currentBus.disconnect();
        currentBus.connect(split ? port.master : master);
      }
    }
    busy = 'Starting…';
    buttons();
    renderingRef = mediaError ? null : original;
    engineFeed.gain.value = renderingRef ? 1 : 0;
    notesStopped = false;
    const state = await api.start(!!renderingRef);
    if (ticket !== attempt) return;
    telemetry(state, backend);
    busy = '';
    running = true;
    alertTime = 0;
    syncRack();
    connectCabins();
    if (mediaError) warn(mediaError + ' · Driving without engine audio. Stop and relink in Library.');
    buttons();
    inspect();
  } catch (e) {
    if (ticket === attempt) {
      stop();
      show(
        'Drive preparation stopped',
        '<p>' +
          esc(e.message) +
          '</p><p>Check the engine WAV in Library or rebuild the private edition from a complete master.</p>'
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
  if (!file || !n || busy || live() || libraryTask) return;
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
    engineControl('gear', e.code === 'KeyN' ? 0 : e.code === 'KeyR' ? -1 : Number(e.code.slice(-1)));
    return true;
  }
  return false;
}
function driverPanel() {
  if ($('gears')) return;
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
  refreshDriver();
}
function branchName(mix, side) {
  let n = srcOf(mix.id, side.toUpperCase());
  while (n && ['pan', 'gain', 'filter'].includes(n.k)) n = srcOf(n.id, 'In');
  return n?.k === 'motor'
    ? 'Engine'
    : n
      ? containerOf(n.id)?.name || graphTitle(n)
      : 'Input ' + side.toUpperCase();
}
