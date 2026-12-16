// Guided edits use the same typed ports and graph transaction as manual wiring.
const pitchPort = 'Pitch offset', levelPort = 'Level multiplier';
const centsText = (value) => fmt(value, 2) + ' cents · ' + fmt(value / 100, 3) + ' semitones';
function groupDisplay(owner) {
  const ambiguous = g.groups.some((a) => a !== owner && a.name.trim().toLowerCase() === owner.name.trim().toLowerCase());
  return owner.name + (ambiguous ? ' · ' + owner.id : '');
}
function reedOwnerLabel(n) {
  const owner = containerOf(n.id);
  if (!owner) return 'ElectroBayan · ' + n.id;
  const ambiguous = owner.members.filter((id) => by(id).k === 'coupling').length > 1;
  return groupDisplay(owner) + (ambiguous ? ' · ' + n.id : '');
}
function addDriveControl(kind, x, y) {
  const existing = first(kind);
  if (existing) return existing;
  const source = node(kind, newid());
  source.auto = 'support';
  placeControl(source, x, y);
  g.nodes.push(source);
  return source;
}
function wireDriveMap(n, port, kind, low, high) {
  const anchor = containerOf(n.id) || n;
  const source = addDriveControl(kind, anchor.x - 460, anchor.y);
  const [min, max] = ranges[out(source)];
  const map = node('map', newid(), { min, max, lo: low, hi: high, unit: ins(n)[port] });
  map.auto = 'support';
  placeControl(map, anchor.x - 230, anchor.y);
  g.nodes.push(map);
  g.links = g.links.filter((l) => l.b !== n.id || l.i !== port);
  g.links.push(link(source.id, map.id, 'Value'), link(map.id, n.id, port));
  return map;
}
function addRoadSibling(n, low = 930, high = 6500) {
  const previous = first('out');
  const current = previous && srcOf(previous.id, 'In');
  if (!current) throw Error('Connect a running instrument to Output before adding a sibling.');
  const sourceGroup = containerOf(n.id);
  const registers = g.nodes.filter((r) => isRegister(r) && srcOf(r.id, 'Drive') === n);
  const exit = registers.map((r) => processedExit(r.id)).find((id) => id);
  const cloneGroup = !!sourceGroup && sourceGroup.members.includes(exit) &&
    sourceGroup.members.filter((id) => by(id).k === 'coupling').length === 1;
  const template = cloneGroup ? null : reedProject();
  const owner = cloneGroup ? sourceGroup : template.groups[0];
  const ids = new Map();
  for (const id of owner.members) {
    const part = copy(cloneGroup ? by(id) : sourceBy(template, id));
    part.id = newid();
    placeControl(part, part.x, part.y + 180);
    ids.set(id, part.id);
    g.nodes.push(part);
  }
  const target = by(ids.get(cloneGroup ? n.id : 'resolver'));
  if (!cloneGroup) {
    target.p = copy(n.p);
    for (const r of registers) by(ids.get(r.k === 'foundation' ? 'low' : 'high')).p = copy(r.p);
  }
  target.p.pitchBypass = false;
  for (const l of cloneGroup ? [...g.links] : template.links) {
    if (!ids.has(l.b)) continue;
    if (ids.get(l.b) === target.id && ['RPM', pitchPort, levelPort].includes(l.i)) continue;
    if (ids.has(l.a)) g.links.push(link(ids.get(l.a), ids.get(l.b), l.i));
    else if (cloneGroup) g.links.push(link(l.a, ids.get(l.b), l.i));
  }
  const throttle = srcOf(n.id, 'Throttle');
  if (!cloneGroup && throttle) g.links.push(link(throttle.id, target.id, 'Throttle'));
  const sibling = {
    ...copy(owner), id: newid(), name: instanceName('Road Bayan', false),
    members: owner.members.map((id) => ids.get(id)),
    exposed: owner.exposed.map((p) => ({ ...p, id: ids.get(p.id) }))
  };
  placeControl(sibling, (sourceGroup || n).x, (sourceGroup || n).y + 200);
  (g.groups ??= []).push(sibling);
  const map = wireDriveMap(target, 'RPM', 'speed', low, high);
  const mix = node('mix', newid(), { a: 1, b: 0.32 });
  mix.auto = 'sum';
  placeControl(mix, previous.x - 228, sibling.y);
  g.nodes.push(mix);
  g.links = g.links.filter((l) => l.b !== previous.id);
  for (const l of [
    link(current.id, mix.id, 'A'), link(ids.get(cloneGroup ? exit : 'seat'), mix.id, 'B'), link(mix.id, previous.id, 'In')
  ]) g.links.push({ ...l, returnPath: true });
  return { map, sibling, mix, target };
}
function reedAction(kind, action) {
  if (action === 'sibling') return ['RPM', 930, 6500];
  if (action === 'offset') return [pitchPort, 0, 700];
  if (action === 'replace') return ['RPM', 930, 6500];
  if (action === 'expression') return ['Throttle', 0, 1];
  return kind === 'brake' ? [levelPort, 1, 0] : [levelPort, 0, 1];
}
function reedActions(id, kind) {
  const target = by(id);
  const road = kind === 'speed';
  const actions = {
    sibling: ['Add a second Bayan', 'An independent road-speed voice. New mix input at 32%.'],
    replace: ['Replace pitch source', 'Change the selected instrument’s base driver.'],
    offset: ['Add pitch offset', 'Keep the base driver. Add a separate pitch interval in cents.'],
    expression: ['Replace expression source', 'Map the selected input to the existing pressure law.'],
    level: ['Add level multiplier', 'Control level independently of the expression source.']
  };
  show(reedOwnerLabel(target) + ' · ' + spec[kind][0],
    (road ? ['sibling', 'replace', 'offset', 'level'] : ['expression', 'level'])
      .map((action) => choice(action, 'map', ...actions[action])).join(''));
  choose((action) => {
    const [port, low, high] = reedAction(kind, action);
    const previous = srcOf(id, port), [min, max] = ranges[spec[kind][1]];
    const units = unitLabel(ins(target)[port]);
    const summary = action === 'sibling'
      ? 'The selected Bayan stays in the mix. The new cabin joins at 32%.'
      : (previous ? 'Replace ' + graphTitle(previous) + ' at ' + port + '.' : 'Connect to ' + port + '.') +
        (action === 'offset' ? ' Base stays on ' + (srcOf(id, 'RPM') ? graphTitle(srcOf(id, 'RPM')) : 'an empty RPM socket') + '.' : '');
    show(actions[action][0] + ' · ' + reedOwnerLabel(target),
      '<p>' + esc(summary) + '</p><p>' + esc(spec[kind][0] + ' · ' + min + ' to ' + max + ' ' +
        unitLabel(spec[kind][1]) + ' → Map Range → ' + port + ' (' + units + ')') + '</p>' +
      '<div class="row"><label class="field">Low<input id="reedLow" type="number" step="any" value="' + low +
      '"></label><label class="field">High<input id="reedHigh" type="number" step="any" value="' + high +
      '"></label></div><p id="reedError"></p><button id="applyReeds" class="mint wide">Apply connection</button>');
    const from = $('reedLow'), to = $('reedHigh');
    $('applyReeds').onclick = () => {
      const [a, b] = [from.valueAsNumber, to.valueAsNumber];
      const [lo, hi] = socketRange(target, port, 'permitted');
      if (![a, b].every((v) => Number.isFinite(v) && v >= lo && v <= hi)) {
        $('reedError').textContent = 'Enter endpoints between ' + lo + ' and ' + hi + ' ' + units + '.';
        return;
      }
      closeModal();
      home();
      let result;
      if (change(() => {
        if (action === 'sibling') {
          result = addRoadSibling(target, a, b);
          selected = result.sibling.id;
        } else {
          result = { map: wireDriveMap(target, port, kind, a, b) };
          if (action === 'offset') target.p.pitchBypass = false;
          selected = result.map.id;
        }
      })) {
        focusNode(selected);
        warn(action === 'sibling' ? result.sibling.name + ' added · 32% blend' : 'Connected ' + port + ' · Undo reverses this edit', false);
      }
    };
  });
}
const driveExamples = {
  'road-pair': ['Two Bayans · RPM and road', 'Independent pitches, shared expression, 32% road blend.'],
  'road-offset': ['One Bayan · RPM plus road', 'Keep RPM and map road speed to 0–700 cents.'],
  'road-pedals': ['One Bayan · clutch depth and brake level', 'Clutch scales the road offset. Brake fades the Bayan while throttle still drives pressure.']
};
function openDriveExample(id) {
  const [title] = driveExamples[id];
  const d = originalDrive();
  confirmProject(title, () => {
    stop();
    home();
    change(() => {
      g = d;
      g.name = title;
      const c = first('coupling');
      if (id === 'road-pair') addRoadSibling(c);
      else {
        const map = wireDriveMap(c, pitchPort, 'speed', 0, 700);
        if (id === 'road-pedals') {
          wireDriveMap(c, levelPort, 'brake', 1, 0);
          const clutch = addDriveControl('clutch', map.x - 220, map.y);
          const multiply = node('multiplyCents', newid());
          multiply.auto = 'support';
          placeControl(multiply, map.x, map.y + 170);
          g.nodes.push(multiply);
          g.links = g.links.filter((l) => l.b !== c.id || l.i !== pitchPort);
          g.links.push(link(map.id, multiply.id, 'Offset'), link(clutch.id, multiply.id, 'Depth'),
            link(multiply.id, c.id, pitchPort));
        }
      }
      selected = containerOf(c.id)?.id || c.id;
    }, true);
  }, d);
}

function sourceChain(n, seen = new Set()) {
  if (!n || seen.has(n.id)) return '';
  seen.add(n.id);
  const branches = Object.keys(ins(n)).map((port) => sourceChain(srcOf(n.id, port), seen)).filter(Boolean);
  return (branches.length ? branches.join(' + ') + ' → ' : '') + graphTitle(n);
}
function reedRelationships(c) {
  const labels = { RPM: 'Base pitch', Throttle: 'Expression', [pitchPort]: 'Offset', [levelPort]: 'Level' };
  return '<details class="reedRelations" data-reed-relations="' + c.id + '"><summary>What controls this sound?</summary>' +
    Object.entries(labels).map(([port, label]) => {
      const source = srcOf(c.id, port);
      const index = g.links.findIndex((l) => l.b === c.id && l.i === port);
      return '<div class="reedRelation"><button ' + (source ? 'data-reed-link="' + index + '"' : 'disabled') +
        '>' + esc(label + ' · ' + (source ? sourceChain(source) : 'Unconnected')) +
        '</button><output data-reed-port="' + esc(port) + '"></output>' +
        (source && (source.k === 'map' || centsMath.includes(source.k))
          ? '<button data-reed-edit="' + source.id + '">Edit ' + esc(graphTitle(source)) + '</button>' : '') + '</div>';
    }).join('') +
    '<p data-reed-targets></p><p data-reed-audio></p></details>';
}
function bindReedRelationships(el) {
  for (const b of all('[data-reed-link]', el)) b.onclick = () => {
    const cable = g.links[+b.dataset.reedLink];
    showDriveNode(cable.a);
    select(cable.a, cable);
  };
  for (const b of all('[data-reed-edit]', el)) b.onclick = () => showDriveNode(b.dataset.reedEdit);
  refreshReedRelationships();
}
function refreshReedRelationships() {
  for (const el of all('details[data-reed-relations][open]')) {
    const c = by(el.dataset.reedRelations);
    if (!c) continue;
    const packet = values.get(c.id);
    const rpm = from(c, 'RPM', 0);
    for (const row of all('[data-reed-port]', el)) {
      const port = row.dataset.reedPort;
      setReedText(row, port === pitchPort ? centsText(c.p.pitchBypass ? 0 : boundedControl(from(c, port, 0), 0, ...centsBounds)) +
          (c.p.pitchBypass ? ' · Bypassed' : '')
        : port === levelPort ? fmt(100 * boundedControl(from(c, port, 1), 1, 0, 1)) + '%'
        : port === 'RPM' ? fmt(rpm, 0) + ' RPM'
        : fmt(100 * from(c, port, 0)) + '% pedal' + (packet ? ' · ' + fmt(100 * packet.expression) + '% expression' : ''));
    }
    const registers = drivenRegisters(c);
    const status = !live() ? 'Engine stopped' : !(rpm > 0) ? 'No positive base pitch'
      : !registers.length ? 'No connected registers'
      : !registers.some((n) => plan.paths.has(n.id)) ? 'No path to Output'
      : packet?.level === 0 || c.p.primary === 0 ? 'Zero level'
      : registers.every((n) => n.mute) ? 'Both registers muted' : '';
    setReedText(el.querySelector('[data-reed-targets]'), packet
      ? 'Targets · Foundation ' + fmt(packet.foundation.hz, 2) + ' Hz · Extension ' + fmt(packet.extension.hz, 2) + ' Hz' : status);
    const exit = registers.map((n) => processedExit(n.id)).find(Boolean);
    const mix = exit && g.links.find((l) => l.a === exit && by(l.b).k === 'mix');
    setReedText(el.querySelector('[data-reed-audio]'), [
      status && packet ? status : '',
      ...registers.map((n) => {
        const voice = rack.get(n.id)?.current;
        return graphTitle(n) + ' · ' + binding(n) +
          (voice ? ' target · playback target ' + fmt(voice.a.f * voice.rate, 2) + ' Hz' : '');
      }),
      mix ? graphTitle(by(mix.b)) + ' ' + mix.b + ' / ' + mix.i + ' · ' +
        fmt(by(mix.b).p[mix.i.toLowerCase()] * 100, 0) + '% blend' : ''
    ].filter(Boolean).join(' | '));
  }
}

function setReedText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
