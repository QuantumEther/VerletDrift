const modal = $('modal'),
  body9 = $('dialogbody');
function show(title, content) {
  releaseHeld();
  cancelLink();
  $('heading').textContent = title;
  body9.innerHTML = content;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function closeModal() {
  modal.close();
  body9.innerHTML = '';
}
$('close').onclick = closeModal;
modal.onclick = (e) => {
  if (
    (e.target === modal && e.clientX < modal.getBoundingClientRect().left) ||
    (e.target === modal && e.clientX > modal.getBoundingClientRect().right)
  )
    closeModal();
};
const choice = (id, ic, title, text, style = '') =>
  '<button data-choice="' +
  id +
  '" class="choice ' +
  style +
  '">' +
  icon(ic, 21) +
  '<span>' +
  esc(title) +
  '<small>' +
  esc(text) +
  '</small></span></button>';
function choose(fn) {
  all('[data-choice]', body9).forEach(
    (b) =>
      (b.onclick = () => {
        try {
          fn(b.dataset.choice);
        } catch (e) {
          closeModal();
          warn(e.message);
        }
      })
  );
}
function builder() {
  show(
    'Build',
    choice('control', 'map', 'Control existing', 'Connect a vehicle input to an instrument or effect.') +
      choice('branch', 'plus', 'Add new branch', 'Use a recipe to add a separate sound.') +
      choice('blank', 'grid', 'Start empty', 'Choose nodes and connect them yourself.')
  );
  choose((id) => {
    if (id === 'control') controlExisting();
    if (id === 'branch') branchBuilder();
    if (id === 'blank') confirmProject('Empty patch', () => replaceGraph(factory('blank')));
  });
}
function controlExisting(preferred = selected) {
  const targets = g.nodes.flatMap((n) =>
    n.k === 'coupling' ? [{ n, port: 'Driving sound' }] : n.k === 'voice' ? [{ n, port: 'Level' }] : n.k === 'filter' ? [{ n, port: 'Cutoff' }] : []
  );
  if (!targets.length) {
    show(
      'Control existing',
      '<p>Add a Bayan, sampler or low-pass first.</p><button id="backBuild">Back to Build</button>'
    );
    $('backBuild').onclick = builder;
    return;
  }
  const targetMap = Object.fromEntries(targets.map((t) => [t.n.id, (t.n.k === 'coupling' ? reedOwnerLabel(t.n) + ' · ElectroBayan' : componentLabel(t.n) + ' · ' + t.port)]));
  const preferredGroup = assembly(preferred) || containerOf(preferred);
  const preferredCoupling = srcOf(preferred, 'Drive');
  const defaultTarget = targets.find(({ n }) => n.id === preferred || n === preferredCoupling) ||
    (preferredGroup && targets.find(({ n }) => preferredGroup.members.includes(n.id)));
  show(
    'Control existing',
    dropdown('controlTarget', 'Destination', targetMap, defaultTarget?.n.id || targets[0].n.id) +
      dropdown(
        'controlSource',
        'Source',
        Object.fromEntries(pedals.map((k) => [k, spec[k][0]])),
        defaultTarget?.n.k === 'coupling' ? 'speed' : 'throttle'
      ) +
      '<div class="row"><label class="field">From<input id="controlLow" type="number" step="any"></label><label class="field">To<input id="controlHigh" type="number" step="any"></label></div>' +
      '<p id="controlPreview"></p><button id="applyControl" class="mint wide">Connect to existing</button>'
  );
  const target = () => targets.find((t) => t.n.id === $('controlTarget').value);
  const reusableMap = (current, source) =>
    current?.k === 'map' &&
    g.links.filter((l) => l.a === current.id).length === 1 &&
    (srcOf(current.id, 'Value') === source || current.auto === 'support');
  const fields = $('controlLow').closest('.row');
  function preview() {
    const reed = target().n.k === 'coupling';
    fields.hidden = reed;
    $('applyControl').textContent = reed ? 'Choose relationship' : 'Connect to existing';
    if (reed) {
      $('controlPreview').textContent = 'Choose how this source affects ' + reedOwnerLabel(target().n) + '.';
      return;
    }
    const { n, port } = target(),
      k = $('controlSource').value,
      source = first(k),
      current = srcOf(n.id, port);
    const reusable = reusableMap(current, source);
    const unit = unitLabel(ins(n)[port]);
    $('controlPreview').textContent =
      spec[k][0] +
      ' (' +
      ranges[spec[k][1]].join(' to ') +
      ') → Map Range → ' +
      targetMap[n.id] +
      ' (' +
      unit +
      '). ' +
      (source ? 'Reuse the existing input. ' : 'Add one live input. ') +
      (source?.p.test !== undefined ? 'The existing input is in Test. ' : '') +
      (reusable
        ? 'Reuse its existing map' +
          (srcOf(current.id, 'Value') === source ? '. ' : ' and replace the source at Value. ')
        : current
          ? 'Replace ' + graphTitle(current) + ' at this socket. Add one Map Range. '
          : 'Add one Map Range. ') +
      (port === 'Level'
        ? 'This multiplies the manual Level trim.'
        : 'This takes over Cutoff while connected.');
  }
  function defaultsForTarget() {
    const { n, port } = target();
    const current = srcOf(n.id, port);
    const [lo, hi] =
      current?.k === 'map' ? [current.p.lo, current.p.hi] : port === 'Level' ? [0.25, 1] : destRange(n, port);
    $('controlLow').value = lo;
    $('controlHigh').value = hi;
    preview();
  }
  $('controlTarget').onchange = defaultsForTarget;
  $('controlSource').onchange = preview;
  defaultsForTarget();
  $('applyControl').onclick = () => {
    const { n, port } = target(),
      k = $('controlSource').value;
    if (n.k === 'coupling') return reedActions(n.id, k);
    const [lo, hi] = [$('controlLow').valueAsNumber, $('controlHigh').valueAsNumber];
    const [lower, upper] = socketRange(n, port, 'permitted');
    if (![lo, hi].every((v) => Number.isFinite(v) && v >= lower && v <= upper)) {
      $('controlPreview').textContent =
        'Enter two ' + unitLabel(ins(n)[port]) + ' values between ' + lower + ' and ' + upper + '.';
      return;
    }
    const current = srcOf(n.id, port);
    if (
      change(() => {
        let source = first(k);
        const owner = containerOf(n.id),
          anchor = owner || n;
        if (!source) {
          source = node(k, newid());
          source.auto = 'support';
          placeControl(source, anchor.x - 448, anchor.y);
          g.nodes.push(source);
        }
        let map = reusableMap(current, source) ? current : null;
        if (!map) {
          map = node('map', newid(), { lo, hi, autoIn: true, autoOut: false });
          map.auto = 'support';
          placeControl(map, anchor.x - 224, anchor.y);
          fitMapInput(map, source);
          g.nodes.push(map);
          g.links.push(link(source.id, map.id, 'Value'));
          g.links = g.links.filter((l) => l.b !== n.id || l.i !== port);
          g.links.push(link(map.id, n.id, port));
        } else {
          const previous = srcOf(map.id, 'Value');
          if (previous !== source) {
            g.links = g.links.filter((l) => l.b !== map.id || l.i !== 'Value');
            g.links.push(link(source.id, map.id, 'Value'));
            if (map.p.autoIn) fitMapInput(map, source);
            if (
              previous?.auto === 'support' &&
              !containerOf(previous.id) &&
              previous.p.test === undefined &&
              !g.links.some((l) => l.a === previous.id)
            )
              removeNodes([previous.id]);
          }
          Object.assign(map.p, { lo, hi, autoOut: false });
        }
        selected = map.id;
      })
    ) {
      closeModal();
      home();
      focusNode(srcOf(n.id, port).id);
    }
  };
}
function placeControl(n, x, y) {
  const occupied = [...g.nodes, ...(g.groups || [])];
  const height = (a) => a.k ? 94 + 28 * Object.keys(ins(a)).length :
    94 + 28 * Math.max(...Object.values(groupPorts(a)).map((ports) => ports.length));
  while (occupied.some((a) => a !== n && Math.abs(a.x - x) < 192 &&
    y < a.y + height(a) + 18 && y + height(n) + 18 > a.y)) y += 190;
  n.x = x;
  n.y = y;
}
function branchBuilder() {
  show(
    'Add new branch',
    choice('blank', 'plus', 'Start empty', 'Choose nodes and make the connections yourself.') +
      section('Build a relationship') +
      dropdown('buildsrc', 'Use', Object.fromEntries(pedals.map((k) => [k, spec[k][0]])), 'throttle') +
      dropdown(
        'builddst',
        'To control',
        Object.fromEntries(Object.entries(targets).map(([k, v]) => [k, v[0]])),
        'filter'
      ) +
      '<div id="bounds"></div><p id="building"></p><p class="bad" id="builderError"></p><button id="create" class="mint wide">Add to current patch</button>'
  );
  choose(() => {
    confirmProject('Empty patch', () => replaceGraph(factory('blank')));
  });
  function adjust() {
    let d = $('builddst').value,
      ev = ['strike', 'release'].includes(d);
    for (let o of $('buildsrc').options) o.disabled = ev && ['rpm', 'speed'].includes(o.value);
    if ($('buildsrc').selectedOptions[0]?.disabled) $('buildsrc').value = 'throttle';
    let [label, unit, l, h] = targets[d];
    $('bounds').innerHTML =
      '<div class="row"><label class="field">' +
      (ev ? 'Threshold /s' : 'Low · ' + unit) +
      '<input class="wide" id="lo" type="number" step="any" value="' +
      l +
      '"></label><label class="field">' +
      (ev ? 'Cooldown · s' : 'High · ' + unit) +
      '<input id="hi" class="wide" type="number" step="any" value="' +
      h +
      '"></label></div>';
    summary();
  }
  function summary() {
    let d = $('builddst').value;
    $('building').textContent =
      spec[$('buildsrc').value][0] +
      ' → ' +
      (['strike', 'release'].includes(d)
        ? 'Rate → Threshold → Sample'
        : d === 'steps'
          ? 'Map Range → Maqam → Bayan'
          : 'Map Range → ' + targets[d][0]) +
      ' → Output';
  }
  $('builddst').onchange = adjust;
  $('buildsrc').onchange = summary;
  adjust();
  $('create').onclick = () => {
    try {
      let src = $('buildsrc').value,
        d = $('builddst').value,
        v = [$('lo').valueAsNumber, $('hi').valueAsNumber],
        r = {
          filter: limits.cut,
          pitch: limits.hz,
          steps: ranges.Degree,
          pan: limits.pan,
          level: limits.level
        }[d];
      if (v.some((x) => !Number.isFinite(x))) throw Error('Enter both endpoints.');
      if (r && v.some((x) => x < r[0] || x > r[1] || (d === 'steps' && !Number.isInteger(x))))
        throw Error('Use ' + (d === 'steps' ? 'whole numbers ' : '') + 'between ' + r.join(' and ') + '.');
      let G = build(src, d, ...v);
      compile(G);
      closeModal();
      insertGraph(G, 'map');
    } catch (e) {
      $('builderError').textContent = e.message;
    }
  };
}
function addNode(k, plugFrom = null, port = '') {
  let id = newid(),
    n = node(k, id),
    src = plugFrom?.id;
  let ok = change(() => {
    {
      placeControl(n, (viewport.clientWidth * 0.5 - ox) / zoom - 84,
        (viewport.clientHeight * 0.5 - oy) / zoom - 60);
      if (!g.nodes.length) {
        n.x = 0;
        n.y = 1000;
      }
    }
    if (g.name === 'Empty patch') g.name = 'My instrument';
    if (room) {
      if (['out', 'motor', ...pedals].includes(k))
        throw Error('Add vehicle and Output nodes on the parent patch.');
      assembly(room).members.push(id);
    }
    if (k === 'motor') n.p.source = copy(choiceSource());
    g.nodes.push(n);
    selected = id;
  }, !src);
  if (ok && !src) focusNode(selected);
  if (ok && src) {
    if (plugFrom.port === 'out') connect(src, id, port);
    else connect(id, src, plugFrom.port);
    focusNode(selected);
  }
}
function palette(pin) {
  const categories = [
    ['Inputs', ['keys', ...pedals]],
    ['Control', ['coupling','map', ...centsMath, 'scale', 'rate', 'edge']],
    ['Sound', sounds],
    ['Processing & output', ['cabin','filter', 'pan', 'gain', 'mix', 'out']]
  ];
  let opts = {},
    h = '';
  for (const [title, list] of categories) {
    let choices = '';
    for (let k of list) {
      if (room && ['out', 'motor', ...pedals].includes(k)) continue;
      if ((k === 'motor' || k === 'out' || pedals.includes(k)) && first(k)) continue;
      let options = [''];
      if (pin) {
        let source = by(pin.id),
          isOut = pin.port === 'out',
          type = isOut ? plan.types.get(pin.id) : ins(source)[pin.port];
        options = isOut
          ? Object.keys(spec[k][2]).filter((i) => cls(spec[k][2][i]) === cls(type))
          : k !== 'out' && cls(spec[k][1]) === cls(type)
            ? ['out']
            : [];
      }
      for (let port of options) {
        let id = k + '-' + port;
        opts[id] = [k, port];
        choices += choice(
          id,
          spec[k][3],
          spec[k][0] + (port && port !== 'out' ? ' · ' + port : ''),
          nodeDescription(k),
          cls(spec[k][1])
        );
      }
    }
    if (choices) h += section(title) + choices;
  }
  show(
    pin ? 'Connect a new node' : 'Add node',
    '<input id="search" class="wide" placeholder="Find a node…" aria-label="Find a node">' +
      (h || '<p>No available nodes. Connect to an existing input.</p>')
  );
  $('search').oninput = () => {
    for (const b of all('.choice', body9))
      b.hidden = !b.textContent.toLowerCase().includes($('search').value.toLowerCase());
  };
  $('search').onkeydown = (e) => {
    if (e.key === 'Enter') body9.querySelector('.choice:not([hidden])')?.click();
  };
  $('search').focus();
  choose((x) => {
    closeModal();
    addNode(opts[x][0], pin, opts[x][1]);
  });
}
function download(name, obj) {
  const el = document.createElement('a');
  el.href = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' }));
  el.download = name.replace(/[^a-z0-9_-]/gi, '-') + '.json';
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 3000);
}
function bridge() {
  let s = activeScale() || first('scale'),
    map = first('map'),
    f = first('filter'),
    raw;
  if (s) {
    raw = copy(assets.patches['maqam-rast']);
    let get = (id) => raw.nodes.find((n) => n.id === 'e3-' + id).params;
    get('degree-table').collection.values = copy(s.p.cents);
    get('fixed-tonic').operation.constant.value = s.p.root;
    get('degree-select').collection.defaults.index = clamp(
      Math.round(from(s, 'Degree', degree)),
      0,
      s.p.cents.length - 1
    );
    raw.nodes.find((n) => n.id === 'e3-degree-table').title = 'Editable tuning';
    raw.name = 'APEX 09 · ' + s.p.name + ' tuning';
  } else if (f && map && srcOf(f.id, 'Cutoff') === map && srcOf(map.id, 'Value')?.k === 'throttle') {
    raw = copy(assets.patches['throttle-filter']);
    let { lo, hi, min, max } = map.p;
    Object.assign(raw.nodes.find((n) => n.kind === 'map').params, { min, max, low: lo, high: hi });
    raw.name = 'APEX 09 · Throttle filter';
  }
  if (raw) ApexStudioModel.compile(raw);
  return raw;
}
function importLegacy(raw) {
  const x = ApexStudioModel.compile(raw).nodes,
    tab = x.get('e3-degree-table'),
    m = x.get('e3-map');
  const match = (key) => {
    let orig = assets.patches[key];
    return (
      orig.nodes.length === x.size &&
      orig.nodes.every((n) => x.get(n.id)?.kind === n.kind) &&
      orig.links.length === raw.links.length &&
      orig.links.every((l) =>
        raw.links.some((v) => v.source === l.source && v.target === l.target && v.port === l.port)
      )
    );
  };
  if (tab && match('maqam-rast')) {
    let a = factory('rast'),
      s = sourceBy(a, 'b');
    s.p.name = 'Imported';
    s.p.cents = tab.collectionPlan.run({}).array.slice();
    s.p.root = x.get('e3-fixed-tonic').params.operation.constant.value;
    a.name = 'Maqam · imported';
    return [
      a,
      x.get('e3-degree-select').params.collection.defaults.index,
      'Imported the degree table, tonic and selected index. This version uses Bayan playback.'
    ];
  }
  if (m && match('throttle-filter')) {
    let { low, high, min, max } = m.params;
    let a = build('throttle', 'filter', low, high);
    Object.assign(sourceBy(a, 'b').p, { min, max });
    return [a, 0, 'Imported the throttle mapping. The audio source is a synthetic engine.'];
  }
  throw Error('This Studio graph is outside the tuning and throttle-filter templates supported here.');
}
function pack() {
  compile(g);
  const withSample = g.nodes.some((n) => n.k === 'voice' && n.p.sound === 'Local');
  return {
    format: 'APEX09',
    version: 4,
    graph: g,
    degree,
    cockpit: {
      tray,
      view: room ? rootView : { zoom, ox, oy },
      selection: room || selected,
      preferredBank,
      preferredEngine,
      fold: document.body.classList.contains('fold')
    },
    reedSet: assets.private ? 'recorded' : 'generated',
    volume,
    loop,
    sample: withSample ? userSample : null
  };
}
function saveMenu() {
  let raw, error;
  try {
    raw = bridge();
  } catch (e) {
    error = e.message;
  }
  show(
    'Save project',
    '<p>Download the patch, instruments, pins and mix. Relink local recordings in Library. Keep projects and any embedded legacy clips private. Playback reopens stopped. Use Open to restore it.</p><label class="field">Project name<input id="rename" type="text" maxlength="64" value="' +
      esc(g.name) +
      '"></label><button class="mint wide" id="download">Download project</button>' +
      section('Stage 08 compatibility') +
      (raw
        ? '<p>' +
          (first('scale')
            ? 'Copy the tonic, degree table and index into the original Studio graph. The octave pad maps to the last stored degree. Stage 08 uses its own sample and playback limits.'
            : 'Copy the throttle mapping into the original engine pre-FX filter template. In Stage 08 choose Patch only.') +
          ' Other nodes and recordings stay here.</p><button id="bridge" class="wide">Export Studio template</button>'
        : '<p>' +
          esc(error || 'Studio template export is available for Maqam and the throttle filter.') +
          '</p>')
  );
  $('download').onclick = () => {
    let name = $('rename').value.trim() || g.name;
    if (name !== g.name) {
      let old = snapshot();
      g.name = name;
      push(old);
      render();
    }
    download(g.name + '-APEX09', pack());
    closeModal();
  };
  if (raw)
    $('bridge').onclick = () => {
      download(g.name + '-Studio', raw);
      closeModal();
    };
}
function encodePCM(a) {
  const bytes = new Uint8Array(Int16Array.from(a, (x) => clamp(x, -1, 1) * 32767).buffer);
  let b = '';
  for (let i = 0; i < bytes.length; i += 8192) b += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(b);
}
function useLocal(data) {
  if (
    !data ||
    typeof data.pcm !== 'string' ||
    typeof data.name !== 'string' ||
    !Number.isFinite(data.root) ||
    !Number.isInteger(data.sr) ||
    data.sr < 8000 ||
    data.sr > 192000 ||
    data.pcm.length > 18000000
  )
    throw Error('Invalid embedded recording.');
  let a = Float32Array.from(new Int16Array(bytes(data.pcm).buffer), (x) => x / 32768);
  if (a.length < data.sr * 0.025 || a.length > data.sr * 30 || data.root < 16 || data.root > 1600)
    throw Error('Invalid recording length or root.');
  let b = buffer(a, data.sr);
  userSample = data;
  bank.Local = b;
  pcm.Local = a;
  plot = null;
}
function prepareLegacy(G, drive = {}) {
  const hasEngine = G.nodes.some((n) => n.k === 'motor');
  for (const n of G.nodes) {
    if (n.k === 'motor') n.p.level ??= 1;
    if (!hasEngine && pedals.includes(n.k)) {
      n.p.test = clamp(Number.isFinite(drive?.[n.k]) ? drive[n.k] : n.k === 'rpm' ? 930 : 0, ...testRange(n));
    }
  }
}
function loadPatch(obj) {
  if (obj.format !== 'APEX09') {
    let [G, i, msg] = importLegacy(obj);
    prepareLegacy(G, {});
    replaceGraph(G);
    degree = clamp(i || 0, 0, first('scale')?.p.cents.length || 0);
    compute();
    warn(msg, false);
    return;
  }
  if (![1, 2, 3, 4].includes(obj.version)) throw Error('Unsupported patch version.');
  let G = copy(obj.graph);
  if (obj.version < 4) prepareLegacy(G, obj.drive);
  const c = obj.cockpit || {};
  if (
    c.view &&
    (![c.view.zoom, c.view.ox, c.view.oy].every(Number.isFinite) ||
      c.view.zoom < 0.16 ||
      c.view.zoom > 2 ||
      Math.abs(c.view.ox) > 200000 ||
      Math.abs(c.view.oy) > 200000)
  )
    throw Error('Invalid viewport.');
  for (const ref of [c.preferredBank, c.preferredEngine])
    if (ref != null && !/^[a-f0-9]{64}$/.test(ref)) throw Error('Invalid preferred recording.');
  compile(G);
  if (obj.reedSet !== undefined && !['generated', 'recorded'].includes(obj.reedSet))
    throw Error('Unknown reed set.');
  if (
    !Number.isInteger(obj.degree) ||
    typeof obj.loop !== 'boolean' ||
    !Number.isFinite(obj.volume) ||
    obj.volume < 0 ||
    obj.volume > 1
  )
    throw Error('Missing or invalid patch controls.');
  if (obj.version < 3 && G.nodes.some(isBank)) throw Error('Sample bank patches require version 3.');
  if (obj.version === 1 && G.nodes.some((n) => ['motor', 'mix'].includes(n.k)))
    throw Error('Use version 2 for Live drive.');
  if (G.nodes.some((n) => n.k === 'voice' && n.p.sound === 'Local')) {
    audioOn();
    useLocal(obj.sample);
  }
  replaceGraph(G);
  loop = !!obj.loop;
  if (Number.isInteger(obj.degree))
    degree = clamp(obj.degree, 0, activeScale()?.p.cents.length ?? first('scale')?.p.cents.length ?? 0);
  if (Number.isFinite(obj.volume)) vol(clamp(obj.volume, 0, 1));
  if (obj.version === 4) {
    preferredBank = c.preferredBank || null;
    preferredEngine = c.preferredEngine || null;
    tray = ['pads', 'mix'].includes(c.tray) ? c.tray : '';
    if (viewBy(c.selection)) selected = c.selection;
  } else if (keyable()) tray = 'pads';
  render(true);
  if (c.view) {
    ({ zoom, ox, oy } = c.view);
    transform();
  }
  document.body.classList.toggle('fold', !!c.fold);
  warn(
    G.nodes.some((n) => n.p.test !== undefined)
      ? 'Saved manual inputs are in Test. Select an input to return to Live.'
      : G.nodes.some((n) => isBank(n) && !bankFor(n))
        ? 'Open Library and select the folder again to relink missing banks.'
        : missing()
          ? 'Relink ' + choiceSource().name + ' to hear the engine. Driving is available.'
          : (obj.reedSet || 'recorded') !== (assets.private ? 'recorded' : 'generated')
            ? 'This copy uses different built-in reeds. Select the sampler to check the source.'
            : 'Restored ' + G.name + '. Start engine or play notes.',
    missing() || G.nodes.some((n) => isBank(n) && !bankFor(n))
  );
}
$('file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    if (file.size > 22000000) throw Error('Patch exceeds 22 MB.');
    let o = JSON.parse(await file.text());
    if (o.format === 'APEX09-Instrument') {
      if (o.version !== 1) throw Error('Unsupported instrument version.');
      validateDefinition(o.graph);
      closeModal();
      insertGraph(o.graph);
    } else confirmProject(o.graph?.name || o.name || file.name, () => loadPatch(o), o.graph);
  } catch (err) {
    openError(err);
  }
};
function openError(err) {
  show(
    'Could not open patch',
    '<p>' +
      esc(err.message) +
      '</p><p>Your current patch is still here. Open a Stage 09 JSON, or a matching Studio tuning or throttle-filter template.</p>'
  );
}
$('samplefile').onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  e.target.value = '';
  let n = by(selected);
  if (n?.k !== 'voice') return;
  try {
    if (f.size > 40000000) throw Error('Select an audio file under 40 MB.');
    audioOn();
    const task = { cancelled: false, report: { errors: [] } };
    if (libraryTask) throw Error('Wait for the current import to finish.');
    libraryTask = task;
    try {
      const b = await ordinaryBank([{ file: f, path: f.name }], f.name.slice(0, 160), task, true);
      if (by(n.id) !== n) throw Error('Select the sampler and try again.');
      change(() => applyBank(b, n));
      warn(
        b.entries[0].root ? 'Recording ready.' : 'Recording loaded. Choose bank to confirm the sample root.',
        false
      );
    } finally {
      task.worker?.terminate();
      libraryTask = null;
    }
  } catch (err) {
    show('Could not load recording', '<p>' + esc(err.message) + '</p>');
  }
};
function vol(v) {
  volume = v;
  $('vol').value = Math.round(volume * 100);
  $('volval').textContent = $('vol').value + '%';
  progress($('vol'));
  if (master) target(master.gain, v);
}
$('vol').oninput = (e) => vol(e.target.value / 100);
function go() {
  if (!live()) return startMotor();
  stopMotor();
  compute();
  buttons();
  inspect();
}
let fullView = null;
const actions = {
  presets: instrumentMenu,
  home,
  group: createInstrument,
  fold: () => document.body.classList.toggle('fold'),
  padToggle: () => setTray(tray === 'pads' ? '' : 'pads'),
  mixToggle: () => setTray(tray === 'mix' ? '' : 'mix'),
  editScale: () => {
    home();
    const s = activeScale();
    if (containerOf(s.id)) enterGroup(containerOf(s.id).id);
    focusNode(s.id);
  },
  noteStop: () => (running && !notesStopped ? stopNotes() : play(true)),
  new: builder,
  save: saveMenu,
  open: openMenu,
  undo: () => undo(),
  redo: () => undo(true),
  help: cockpitHelp,
  go,
  stop,
  sequence: playScale,
  loop: () => {
    loop = !loop;
    buttons();
  },
  add: () => palette(pending ? { ...pending } : null),
  fit: fitGraph,
  layout: () => change(layoutVisible, true),
  expand: () => {
    const full = document.body.classList.toggle('full');
    if (full) {
      fullView = { zoom, ox, oy };
      fitGraph();
    } else if (fullView) {
      ({ zoom, ox, oy } = fullView);
      transform();
      fullView = null;
    }
  },
  audit: () => show('Signal trace', '<div id="tracebody">' + trace() + '</div>'),
  unsolo: () => {
    solo = soloSource = null;
    monitorNode();
    renderPerformance();
    buttons();
    inspect();
  }
};
for (const [id, f] of Object.entries(actions)) $(id).onclick = f;
initLibrary();
$('target').onchange = (e) => {
  choosePads(e.target.value);
  e.target.blur();
};
function releaseHeld() {
  for (const code of heldDrive) engineControl(shortcuts[code], 0);
  if (heldDrive.has('KeyW')) {
    $('d-demand').value = 0;
    progress($('d-demand'));
  }
  heldDrive.clear();
}
function release() {
  if (g && engineSession) driveRelease();
}
document.addEventListener('keydown', (e) => {
  if (modal.open) {
    if (e.code === 'Escape' && e.shiftKey) {
      stop();
      closeModal();
      e.preventDefault();
    }
    return;
  }
  let k = e.key.toUpperCase();
  if (k === 'ESCAPE') {
    if (pending) cancelLink();
    else stop();
    return;
  }
  if (e.target.matches('input:not([type=range]),select,textarea')) return;
  if (e.target.matches('input') && ['DELETE', 'BACKSPACE'].includes(k)) return;
  if (e.ctrlKey || e.metaKey) {
    if (k === 'Z') {
      e.preventDefault();
      undo(e.shiftKey);
    }
    if (k === 'S') {
      e.preventDefault();
      saveMenu();
    }
    return;
  }
  if (e.code === 'Space' && e.repeat) {
    e.preventDefault();
    return;
  }
  if (e.repeat || e.altKey) return;
  if (live() && vehicleKey(e)) return;
  if (e.code === 'Space' && !e.target.closest('button')) {
    e.preventDefault();
    running && !notesStopped ? stopNotes() : play(true);
  } else if (notes.includes(k) && keyable() && notes.indexOf(k) <= activeScale().p.cents.length)
    one(notes.indexOf(k));
  else if (k === 'DELETE' || k === 'BACKSPACE') {
    e.preventDefault();
    remove();
  }
});
document.addEventListener('keyup', (e) => {
  if (heldDrive.delete(e.code)) {
    engineControl(shortcuts[e.code], 0);
    if (e.code === 'KeyW' && $('d-demand')) {
      $('d-demand').value = 0;
      progress($('d-demand'));
    }
  }
});
window.addEventListener('blur', release);
$('engineFile').onchange = loadEngineFile;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) release();
});
document.addEventListener('focusin', (e) => {
  if (e.target.matches('input:not([type=range]),select,textarea')) releaseHeld();
});
window.addEventListener('pagehide', stop);
new ResizeObserver(() => {
  plot = null;
  if (g) transform();
}).observe(viewport);
vol(1);
const initial = originalDrive();
if(drivePack){
  const file=new File([takeBytes(drivePack.engine)],factorySource.name,{type:'audio/wav'});
  libraryEngines.set(factorySource.digest,{ref:factorySource,file});
  personalEngineDigest=preferredEngine=factorySource.digest;
}
if (assets.private && assets.localEngine) {
  const ref = { name: 'Personal engine.wav', kind: 'file', digest: assets.localEngine.digest };
  const file = new File([bytes(assets.localEngine.data)], ref.name, { type: 'audio/wav' });
  personalEngineDigest = ref.digest;
  libraryEngines.set(ref.digest, { ref, file });
  initial.nodes[0].p.source = ref;
  preferredEngine = ref.digest;
  delete assets.localEngine;
}
replaceGraph(initial);
requestAnimationFrame(animate);
