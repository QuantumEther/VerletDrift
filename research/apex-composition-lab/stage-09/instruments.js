// An instrument is a selection in the one flat patch. Its sockets are the real
// member sockets. Definitions are frozen, portable copies of ordinary subgraphs.
let room = null,
  rootView = null;
const selection = new Set();
const assembly = (id) => g?.groups?.find((a) => a.id === id);
const containerOf = (id) => g?.groups?.find((a) => a.members.includes(id));
const viewBy = (id) => by(id) || assembly(id);
const viewId = (id) => (room ? id : containerOf(id)?.id || id);
const visibleNodes = () =>
  room ? assembly(room).members.map(by) : [...g.nodes.filter((n) => !containerOf(n.id)), ...(g.groups || [])];
const scaleFor = (n) => (n && srcOf(n.id, 'Pitch')?.k === 'scale' ? srcOf(n.id, 'Pitch') : null);
const groupIcons = ['wave', 'bank', 'keys', 'sine', 'engine', 'filter', 'space', 'pulse'];
const controlLabels = {
  primary: 'Primary',
  harmonic: 'Harmonic',
  fill: 'Fill',
  centsShift: 'Cents',
  hi: 'High',
  lo: 'Low',
  level: 'Level',
  cut: 'Cutoff',
  q: 'Resonance',
  wet: 'Reflection',
  hz: 'Pitch',
  gain: 'Gain',
  pan: 'Position',
  a: 'Mix A',
  b: 'Mix B',
  rpm: 'RPM',
  limit: 'Threshold',
  cool: 'Cooldown'
};
const portFor = { cut: 'Cutoff', gain: 'Level', pan: 'Pan', rpm: 'RPM', hz: 'Pitch' };
const pinnable = (n, key) => Object.hasOwn(controlLabels, key) && Number.isFinite(defaults[n?.k]?.[key]);
const parameters = (n) =>
  Object.keys(controlLabels)
    .filter((key) => pinnable(n, key))
    .map((key) => ({ id: n.id, key }));
function validateAssemblies(G, index) {
  const validControls = (list, ids) =>
    Array.isArray(list) &&
    list.length <= 64 &&
    list.every((p) => p && ids.has(p.id) && pinnable(index.get(p.id), p.key));
  if (!validControls(G.pins ?? [], index)) throw Error('Invalid pinned parameter.');
  const used = new Set(),
    ids = new Set(index.keys());
  if (!Array.isArray(G.groups ?? []) || !Array.isArray(G.templates ?? []) || (G.templates?.length || 0) > 32)
    throw Error('Invalid instrument list.');
  for (const a of G.groups || []) {
    if (
      !a ||
      a.k !== undefined ||
      typeof a.id !== 'string' ||
      !/^[a-z][a-z0-9]{0,18}$/.test(a.id) ||
      ids.has(a.id) ||
      typeof a.name !== 'string' ||
      !a.name.trim() ||
      a.name.length > 32 ||
      !groupIcons.includes(a.icon) ||
      !Array.isArray(a.members) ||
      !a.members.length ||
      ![a.x, a.y].every((v) => Number.isFinite(v) && Math.abs(v) <= 50000)
    )
      throw Error('Invalid instrument.');
    ids.add(a.id);
    for (const id of a.members) {
      const n = index.get(id);
      if (!n || used.has(id) || ['out', 'motor', ...pedals].includes(n.k))
        throw Error('Keep vehicle inputs, engine and Output outside. Nested instruments are unsupported.');
      used.add(id);
    }
    if (!validControls(a.exposed, new Set(a.members))) throw Error('Invalid exposed parameter.');
  }
  for (const d of G.templates || []) validateDefinition(d);
  for (const n of G.nodes) {
    if (
      n.auto !== undefined &&
      !(
        (n.auto === 'output' && n.k === 'out') ||
        (n.auto === 'sum' && n.k === 'mix') ||
        (n.auto === 'support' && cls(out(n)) !== 'ac')
      )
    )
      throw Error('Invalid automatic component.');
  }
  if (G.engine !== undefined) {
    const ref = G.engine;
    if (
      !ref ||
      typeof ref.name !== 'string' ||
      ref.name.length > 120 ||
      !(
        (ref.kind === 'file' && /^[a-f0-9]{64}$/.test(ref.digest)) ||
        (ref.kind === 'fixture' && ref.name === 'Generated demo' && !ref.digest)
      )
    )
      throw Error('Invalid vehicle recording.');
  }
  for (const n of G.nodes)
    if (
      ['keys', 'scale'].includes(n.k) &&
      n.p.degree !== undefined &&
      (!Number.isInteger(n.p.degree) || n.p.degree < 0 || n.p.degree > 8)
    )
      throw Error('Invalid pad.');
}
function validateDefinition(d) {
  if (
    !d ||
    d.templates !== undefined ||
    !Array.isArray(d.groups) ||
    d.groups.length !== 1 ||
    !Array.isArray(d.nodes) ||
    !Array.isArray(d.links) ||
    d.nodes.some((n) => n.k === 'motor' || n.p.sound === 'Local')
  )
    throw Error('Choose a single portable instrument.');
  const p = compile(d);
  if (!p.master || !d.groups[0].members.some((id) => p.paths.has(id) && sounds.includes(p.index.get(id).k)))
    throw Error('Connect a sound source to the instrument output.');
}
function groupPorts(a) {
  const inside = (id) => a.members.includes(id);
  const inputs = [],
    outputs = [];
  for (const id of a.members) {
    const n = by(id);
    for (const port of Object.keys(ins(n))) {
      const src = srcOf(id, port);
      if (!src || !inside(src.id)) inputs.push({ n, port });
    }
    const links = g.links.filter((l) => l.a === id);
    if (!links.length || links.some((l) => !inside(l.b))) outputs.push({ n, port: 'out' });
  }
  return { inputs, outputs };
}
function groupCard(a) {
  const { inputs, outputs } = groupPorts(a);
  const row = (p) => (p ? jack(p.n, p.port) : '');
  return (
    '<div tabindex="0" data-node="' +
    a.id +
    '" class="node instrument ac ' +
    (a.id === selected ? 'selected' : '') +
    '" style="left:' +
    a.x +
    'px;top:' +
    a.y +
    'px"><div class="title">' +
    icon(a.icon, 17) +
    '<span>' +
    esc(groupDisplay(a)) +
    '</span>' +
    icon('grid', 13) +
    '</div>' +
    Array.from(
      { length: Math.max(inputs.length, outputs.length, 1) },
      (_, i) => '<div class="jackrow">' + row(inputs[i]) + row(outputs[i]) + '</div>'
    ).join('') +
    '<div class="nval">' +
    a.members.length +
    ' nodes <span class="bar"><s id="gm-' +
    a.id +
    '"></s></span></div></div>'
  );
}
function coord(id, i) {
  const n = by(id),
    a = !room && containerOf(id),
    pos = a || n;
  let j = i === 'out' ? 0 : Object.keys(ins(n)).indexOf(i);
  if (a) j = groupPorts(a)[i === 'out' ? 'outputs' : 'inputs'].findIndex((p) => p.n === n && p.port === i);
  return [pos.x + (i === 'out' ? 168 : 0), pos.y + 56 + 30 * j];
}
function routePath(l) {
  if (room && (!assembly(room).members.includes(l.a) || !assembly(room).members.includes(l.b))) return '';
  if (viewId(l.a) === viewId(l.b)) return '';
  const start = coord(l.a, 'out'),
    end = coord(l.b, l.i);
  const a = viewBy(viewId(l.a)),
    b = viewBy(viewId(l.b));
  // Stacked mixes use the gap between rows, instead of doubling back
  // through either card. The ordinary forward cable stays a cubic.
  if (Math.abs(a.x - b.x) < 32 && Math.abs(a.y - b.y) > 150) {
    const y = Math.max(a.y, b.y) - 13;
    return (
      'M' +
      start.join(',') +
      ' H' +
      (start[0] + 16) +
      ' V' +
      y +
      ' H' +
      (end[0] - 16) +
      ' V' +
      end[1] +
      ' H' +
      end[0]
    );
  }
  return curvePath(start, end);
}
function layoutVisible() {
  const nodes = visibleNodes(),
    xs = new Set(nodes.map((n) => n.id));
  const depth = new Map(),
    layers = [];
  for (let i = 0; i < nodes.length; i++) {
    let changed = false;
    for (const l of g.links) {
      const a = viewId(l.a),
        b = viewId(l.b);
      if (a === b || !xs.has(a) || !xs.has(b)) continue;
      if ((depth.get(b) || 0) <= (depth.get(a) || 0)) {
        depth.set(b, (depth.get(a) || 0) + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const n of nodes) (layers[depth.get(n.id) || 0] ??= []).push(n);
  layers.filter(Boolean).forEach((list, x) => {
    let y = 1000;
    for (const n of list) {
      n.x = x * 226;
      n.y = y;
      y += n.k ? 165 : 120 + 30 * Math.max(...Object.values(groupPorts(n)).map((p) => p.length));
    }
  });
}
function enterGroup(id) {
  if (room || !assembly(id)) return;
  rootView = { ox, oy, zoom, selected: id };
  room = id;
  selected = assembly(id).members[0];
  selection.clear();
  wireSel = null;
  cancelLink();
  render(true);
}
function home() {
  if (modal.open) closeModal();
  if (document.body.classList.contains('full')) actions.expand();
  if (!room) return;
  selected = room;
  room = null;
  selection.clear();
  wireSel = null;
  cancelLink();
  const view = rootView;
  rootView = null;
  render(!view);
  if (view) {
    ({ ox, oy, zoom } = view);
    transform();
  }
}
function artwork() {
  const a = assembly(room);
  $('trail').innerHTML = a ? '<button id="back">' + icon('undo') + 'Patch</button> / ' + esc(a.name) : 'Patch';
  if (a) $('back').onclick = home;
  $('counter').textContent = visibleNodes().length + ' cards';
  $('group').hidden = !!room || selection.size < 2;
  for (const el of all('.node')) el.classList.toggle('picked', selection.has(el.dataset.node));
}
function toggleMember(id) {
  if (room || assembly(id)) {
    warn('Nested instruments are unavailable.');
    return;
  }
  if (!selection.size && by(selected)) selection.add(selected);
  if (selection.has(id)) selection.delete(id);
  else selection.add(id);
  artwork();
}
function createInstrument() {
  const members = [...selection],
    reach = new Set([members[0]]);
  for (let i = 0; i < members.length; i++)
    for (const l of g.links)
      if (selection.has(l.a) && selection.has(l.b) && (reach.has(l.a) || reach.has(l.b))) {
        reach.add(l.a);
        reach.add(l.b);
      }
  if (reach.size !== members.length || !members.some((id) => sounds.includes(by(id).k))) {
    warn('Select connected nodes including a sound source.');
    return;
  }
  if (members.some((id) => ['motor', 'out', ...pedals].includes(by(id).k))) {
    warn('Keep vehicle signals, engine and Output outside.');
    return;
  }
  const options = members.flatMap((id) => parameters(by(id)));
  show(
    'Create instrument from selection',
    '<label class="field">Name<input id="instrumentName" maxlength="32" value="My instrument"></label><div class="row">' +
      groupIcons
        .map(
          (k, i) =>
            '<button data-icon="' +
            k +
            '" title="' +
            k +
            '" class="' +
            (i ? '' : 'on') +
            '">' +
            icon(k) +
            '</button>'
        )
        .join('') +
      '</div>' +
      section('Expose controls') +
      options
        .map(
          ({ id, key }, i) =>
            '<label class="check"><input type="checkbox" data-expose="' +
            i +
            '" ' +
            (['level', 'cut'].includes(key) ? 'checked' : '') +
            '>' +
            esc(graphTitle(by(id))) +
            ' · ' +
            controlLabels[key] +
            '</label>'
        )
        .join('') +
      '<button class="mint wide" id="make">Create instrument</button>'
  );
  for (const b of all('[data-icon]'))
    b.onclick = () => all('[data-icon]').forEach((x) => x.classList.toggle('on', x === b));
  $('make').onclick = () => {
    const a = {
      id: newid(),
      name: $('instrumentName').value.trim(),
      icon: document.querySelector('[data-icon].on').dataset.icon,
      members,
      exposed: all('[data-expose]:checked').map((b) => options[b.dataset.expose]),
      x: by(members[0]).x,
      y: by(members[0]).y
    };
    closeModal();
    change(() => {
      a.name = instanceName(a.name, false);
      for (const id of members) delete by(id).auto;
      (g.groups ??= []).push(a);
      selected = a.id;
    }, true);
  };
}
function extractDefinition(a) {
  const { outputs } = groupPorts(a);
  const results = outputs.filter((p) => out(p.n) === 'Audio');
  if (results.length !== 1)
    throw Error('Use one audio output for a reusable instrument. Mix multiple outputs first.');
  const ids = new Set(a.members);
  const visit = (id) => {
    for (const l of g.links.filter((l) => l.b === id && !ids.has(l.a))) {
      if (containerOf(l.a) || out(by(l.a)) === 'Audio')
        throw Error('Include the upstream audio nodes or detach the other instrument first.');
      ids.add(l.a);
      visit(l.a);
    }
  };
  a.members.forEach(visit);
  const dest = newid(),
    d = graph(
      a.name,
      [...g.nodes.filter((n) => ids.has(n.id)), node('out', dest)],
      [...g.links.filter((l) => ids.has(l.b)), link(results[0].n.id, dest, 'In')]
    );
  d.groups = [a];
  validateDefinition(d);
  return copy(d);
}
function saveInstrument(a) {
  try {
    const d = extractDefinition(a);
    if (
      change(() => {
        (g.templates ??= []).push(d);
      })
    ) {
      download(a.name + '-Instrument', { format: 'APEX09-Instrument', version: 1, graph: d });
      warn('Saved to Instruments and downloaded. Keep local bank references private.', false);
    }
  } catch (e) {
    warn(e.message);
  }
}
function inspectAssembly(a) {
  const el = $('inside'),
    samplers = a.members.map(by).filter((n) => n.k === 'voice'),
    v = samplers.length === 1 ? samplers[0] : null,
    s = scaleFor(v);
  const resolver = a.members.map(by).find((n) => n.k === 'coupling');
  el.innerHTML =
    '<h2 class="ac">' +
    icon(a.icon, 21) +
    esc(a.name) +
    '</h2><label class="field">Instance name<input type="text" id="instanceName" maxlength="32" value="' +
    esc(a.name) +
    '"></label><p>Double-click to edit inside. Use Cockpit to return.</p><button class="mint wide" id="enterGroup">Edit inside</button>' +
    (resolver ? '<div class="row"><button id="groupControls">Control existing</button>' +
      '<button id="groupCoupling">Reed coupling</button></div>' : '') +
    (samplers.length
      ? (v ? '<p>' + esc(isBank(v) ? v.p.bankRef.name : v.p.sound) + '</p>' : '') +
        '<button id="groupBank" class="wide">Choose bank</button>'
      : '') +
    (s
      ? '<button id="groupScale" class="wide">' + icon('tune') + 'Maqam · ' + esc(s.p.name) + '</button>'
      : '') +
    (s && plan.music.has(s.id) && playableScales().length > 1 && !containerOf(s.id)
      ? '<label class="field">Pad routing<select id="sharePitch">' +
        playableScales()
          .filter((t) => !containerOf(t.id))
          .map(
            (t) =>
              '<option value="' +
              t.id +
              '" ' +
              (s === t ? 'selected' : '') +
              '>' +
              esc(scaleLabel(t)) +
              '</option>'
          )
          .join('') +
        '</select></label><p>Choose another tuning to share its pads. Undo separates them.</p>'
      : '') +
    (a.exposed.length ? section('Performance') + a.exposed.map((p) => parameterHTML(p, true)).join('') : '') +
    instrumentStatuses(
      a.members.map(by).filter((n) => sounds.includes(n.k)),
      'inspector'
    ) +
    section('Connections') +
    Object.values(groupPorts(a))
      .flat()
      .map(({ n, port }) =>
        diag(esc(graphTitle(n)) + ' · ' + port, port === 'out' ? plan.types.get(n.id) : ins(n)[port])
      )
      .join('') +
    section('Reuse') +
    '<button id="saveInstrument" class="wide">' +
    icon('save') +
    'Save instrument</button><button id="ungroup" class="wide">Ungroup</button><button id="del" class="trash wide">Remove instrument</button>';
  const input = $('instanceName');
  input.onkeydown = (e) => {
    if (e.key === 'Enter') input.blur();
  };
  input.onchange = () => {
    const name = input.value.trim();
    if (!name) {
      input.value = a.name;
      warn('Enter a name for the instrument.');
      return;
    }
    change(() => {
      a.name = name;
    });
  };
  $('enterGroup').onclick = () => enterGroup(a.id);
  if (resolver) {
    $('groupControls').onclick = () => controlExisting(resolver.id);
    $('groupCoupling').onclick = () => showDriveNode(resolver.id);
  }
  if (samplers.length) $('groupBank').onclick = () => openLibrary('choose', v);
  if (s)
    $('groupScale').onclick = () => {
      if (containerOf(s.id)) enterGroup(a.id);
      focusNode(s.id);
    };
  if ($('sharePitch'))
    $('sharePitch').onchange = (e) => {
      const id = e.target.value;
      change(() => {
        g.links = g.links.filter((l) => l.b !== v.id || l.i !== 'Pitch');
        g.links.push(link(id, v.id, 'Pitch'));
        if (s.auto === 'support' && !g.links.some((l) => l.a === s.id)) removeNodes([s.id]);
        g.padTarget = id;
        selected = a.id;
      });
    };
  $('saveInstrument').onclick = () => saveInstrument(a);
  $('ungroup').onclick = () =>
    change(() => {
      g.groups = g.groups.filter((x) => x !== a);
      selected = a.members[0];
    }, true);
  $('del').onclick = remove;
  bindParameters(el);
}
function directProject() {
  return graph('Open road', [node('motor', 'car'), node('out', 'final')], [link('car', 'final', 'In')]);
}
function bayan(bank = null) {
  const d = bank ? factory('rast') : applyPreferred(factory('rast'), 'rast');
  if (bank) {
    applyBank(bank, sourceBy(d, 'c'));
    const t = sourceBy(d, 'b');
    t.p.root = fittedTonic(bank, t.p.root, t.p.cents);
  }
  d.name = 'Bayan';
  d.groups = [
    {
      id: 'bayan',
      name: 'Bayan',
      icon: 'wave',
      members: ['c', 'd'],
      exposed: [
        { id: 'c', key: 'level' },
        { id: 'd', key: 'cut' }
      ],
      x: 0,
      y: 0
    }
  ];
  return d;
}
function insertGraph(d, focus = '') {
  compile(d);
  if (d.nodes.some((n) => n.k === 'motor') && first('motor'))
    throw Error('The engine is already in this patch. Open Live drive as a new project to hear its filter.');
  const final = d.nodes.find((n) => n.k === 'out'),
    exit = d.links.find((l) => l.b === final?.id)?.a;
  if (!exit) throw Error('This example requires a new project.');
  if (room || document.body.classList.contains('full')) home();
  document.body.classList.remove('fold');
  const ok = change(() => {
    const ids = new Map(),
      added = [],
      slots = [];
    const outNode = first('out') || Object.assign(node('out', newid()), { x: 226, y: 1000 });
    if (!first('out')) {
      outNode.auto = 'output';
      g.nodes.push(outNode);
    }
    const previous = srcOf(outNode.id, 'In');
    const y =
      Math.max(
        840,
        ...visibleNodes().map((n) => n.y + (n.k ? 0 : Math.max(0, groupPorts(n).inputs.length - 2) * 30))
      ) + 176;
    arrange(d);
    for (const n of d.nodes) {
      if (n === final) continue;
      const shared = pedals.includes(n.k) && first(n.k);
      if (shared) {
        if (shared.p.test !== undefined || n.p.test !== undefined)
          throw Error(
            'Shared ' + spec[n.k][0] + ' has a Test value. Return it to Live or use a separate project.'
          );
        ids.set(n.id, shared.id);
        continue;
      }
      const item = copy(n);
      delete item.auto;
      if (d.groups?.length && !d.groups.some((a) => a.members.includes(n.id)) && cls(out(n)) !== 'ac')
        item.auto = 'support';
      item.id = newid();
      if (n.k === 'motor') item.p.source = copy(g.engine || n.p.source);
      if (n.k === 'keys') item.p.degree ??= 0;
      ids.set(n.id, item.id);
      added.push(item);
      g.nodes.push(item);
    }
    for (const l of d.links) if (l.b !== final.id) g.links.push(link(ids.get(l.a), ids.get(l.b), l.i));
    for (const a of d.groups || []) {
      const group = {
        ...copy(a),
        name: instanceName(a.name),
        id: newid(),
        members: a.members.map((i) => ids.get(i)),
        exposed: a.exposed.map((p) => ({ ...p, id: ids.get(p.id) }))
      };
      (g.groups ??= []).push(group);
      slots.push(group);
    }
    const visible = [...added.filter((n) => !containerOf(n.id)), ...slots];
    const index = new Map(),
      counts = [];
    for (const n of compile(g).order) {
      const id = viewId(n.id);
      if (!visible.some((x) => x.id === id)) continue;
      let rank = index.get(id) || 0;
      for (const l of g.links.filter((l) => l.b === n.id)) {
        const before = viewId(l.a);
        if (id !== before) rank = Math.max(rank, (index.get(before) ?? -1) + 1);
      }
      index.set(id, rank);
    }
    const width = Math.max(...index.values());
    for (const n of visible) {
      const i = index.get(n.id),
        j = counts[i] || 0;
      counts[i] = j + 1;
      n.x = outNode.x - 224 * ((previous ? 2 : 1) + width - i);
      n.y = y + j * 174;
    }
    for (const n of visible)
      if (n.k === 'voice' && n.y > y) {
        const pan = visible.find((o) => o.k === 'pan' && srcOf(o.id, 'In') === n);
        if (pan) n.x = pan.x - 224;
      }
    let toMix = ids.get(exit);
    if (previous) {
      const sum = node('mix', newid(), { a: 1, b: 0.32 });
      sum.auto = 'sum';
      sum.x = outNode.x - 224;
      sum.y = y;
      g.nodes.push(sum);
      g.links = g.links.filter((l) => l.b !== outNode.id);
      g.links.push(
        { ...link(previous.id, sum.id, 'A'), returnPath: true },
        { ...link(toMix, sum.id, 'B'), returnPath: true }
      );
      toMix = sum.id;
    }
    g.links.push({ ...link(toMix, outNode.id, 'In'), returnPath: true });
    if (g.name === 'Empty patch') g.name = 'My project';
    const scale = added.find((n) => n.k === 'scale');
    if (scale) g.padTarget = scale.id;
    selected =
      added.find((n) => n.k === focus && !containerOf(n.id))?.id ||
      slots[0]?.id ||
      added.find((n) => sounds.includes(n.k))?.id ||
      added[0].id;
  });
  if (ok) {
    if (keyable() && activeScale()?.id === g.padTarget && d.nodes.some((n) => n.k === 'keys')) setTray('pads');
    fitGraph();
    focusAddition();
    if (d.nodes.some((n) => n.k !== 'motor' && sounds.includes(n.k))) play();
    warn(d.name + ' added to the mix · Undo removes this insertion.', false);
  }
  return ok;
}
function instrumentMenu() {
  show(
    'Instruments',
    '<p>Add to the current patch. Driving and existing voices continue.</p>' +
      choice('coupled', 'tune', 'ElectroBayan', 'Coupled driving registers · shares vehicle inputs.') +
      choice('bayan', 'wave', 'Bayan', 'Play a Maqam through a sampler and low-pass filter.') +
      choice('pitch', 'sine', 'RPM oscillator', '90–740 Hz · follows engine speed.') +
      choice('pan', 'space', 'Moving reeds', 'Road speed moves the sound across the stereo field.') +
      choice('osc', 'sine', 'Oscillator', 'A steady tone with an editable waveform.') +
      (!first('motor')
        ? choice('motor', 'engine', 'Recorded engine', 'Use the current vehicle recording.')
        : '') +
      ((g.templates || []).length
        ? section('My instruments') +
          g.templates
            .map((d, i) => choice('my' + i, d.groups[0].icon, d.name, 'Insert an independent copy.'))
            .join('')
        : '') +
      '<button id="loadInstrument" class="wide">' +
      icon('folder') +
      'Load instrument…</button>'
  );
  $('loadInstrument').onclick = () => $('file').click();
  choose((id) => {
    const d = id.startsWith('my')
      ? copy(g.templates[+id.slice(2)])
      : id === 'coupled'
        ? reedProject()
        : instrumentRecipe(id);
    closeModal();
    insertGraph(d, id === 'pitch' ? 'map' : '');
  });
}
function confirmProject(name, fn, candidate) {
  const unavailable = projectDependencies(candidate);
  show(
    'Open as new project',
    '<p>Opening ' +
      esc(name) +
      ' will stop the vehicle and replace this project. Save any changes you want to keep first.</p>' +
      unavailable +
      '<div class="row"><button id="cancelOpen">Cancel</button><button id="replace" class="mint">Open as new project</button></div>'
  );
  $('cancelOpen').onclick = closeModal;
  $('replace').onclick = () => {
    closeModal();
    try {
      fn();
    } catch (e) {
      openError(e);
    }
  };
}
function openMenu() {
  show(
    'Open',
    choice('project', 'folder', 'Open project…', 'Restore a saved composition or import a Studio template.') +
      choice('examples', 'grid', 'Examples', 'Add a patch or start a new project.') +
      choice('blank', 'plus', 'Empty patch', 'Start a new project with no sounds or cables.')
  );
  choose((id) => {
    if (id === 'project') $('file').click();
    if (id === 'examples') examples();
    if (id === 'blank') confirmProject('Empty patch', () => replaceGraph(factory('blank')));
  });
}
function examples() {
  show(
    'Examples',
    '<p>Choose a patch to add or open.</p>' +
      Object.entries(driveExamples).map(([id, [title, text]]) => choice(id, 'wave', title, text)).join('') +
      choice('m32', 'engine', 'Open road · M3.2', 'Original direct recording → Output.') +
      Object.keys(assets.examples)
        .map((name) => choice('file:' + name, 'folder', name.replaceAll('-', ' '), 'Packaged example'))
        .join('') +
      Object.entries(recipes)
        .map(([id, [a, b, c]]) => choice(id, spec[c][3], a, b))
        .join('')
  );
  choose((id) => {
    if (Object.hasOwn(driveExamples, id)) return openDriveExample(id);
    if (id === 'm32') {
      const d = directProject();
      d.nodes[0].p.source = copy(factorySource);
      return confirmProject(d.name, () => replaceGraph(d), d);
    }
    if (id.startsWith('file:')) {
      const example = copy(assets.examples[id.slice(5)]);
      if (example.format === 'APEX09-Instrument') {
        show(
          id.slice(5).replaceAll('-', ' '),
          projectDependencies(example.graph) +
            '<button id="addExample" class="mint wide">Add to current patch</button>'
        );
        $('addExample').onclick = () => {
          closeModal();
          insertGraph(example.graph);
        };
      } else confirmProject(example.graph.name, () => loadPatch(example), example.graph);
      return;
    }
    const [title, desc] = recipes[id],
      blocked = id === 'live' && first('motor');
    show(
      title,
      '<p>' +
        esc(desc) +
        '</p>' +
        (blocked
          ? '<p>Already using the engine. Open as a new project to avoid duplicate playback.</p>'
          : '<button id="addExample" class="mint wide">Add to current patch</button>') +
        '<button class="wide" id="newExample">Open as new project</button>'
    );
    if (!blocked)
      $('addExample').onclick = () => {
        closeModal();
        insertGraph(applyPreferred(factory(id), id), 'map');
      };
    $('newExample').onclick = () => confirmProject(title, () => replaceGraph(applyPreferred(factory(id), id)));
  });
}
