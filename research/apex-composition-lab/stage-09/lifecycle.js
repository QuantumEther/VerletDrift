// Optional provenance on the existing graph. Only insertion can grant
// automatic cleanup. Historical and hand-built components default to manual.
function instanceName(base, numbered = true, skip = null) {
  const used = new Set((g.groups || []).filter((a) => a !== skip).map((a) => a.name.toLowerCase()));
  if (!numbered && !used.has(base.toLowerCase())) return base;
  for (let i = 1; ; i++) {
    const suffix = ' ' + i,
      name = base.slice(0, 32 - suffix.length).trimEnd() + suffix;
    if (!used.has(name.toLowerCase())) return name;
  }
}
function prepareInstances(G) {
  const names = G.groups?.map((a) => a.name.trim().toLowerCase()) || [];
  const seen = new Set();
  for (const a of G.groups || []) {
    const name = a.name.trim();
    const duplicate = names.filter((t) => t === name.toLowerCase()).length > 1;
    a.name = name;
    if (duplicate || seen.has(name.toLowerCase())) {
      for (let i = 1; ; i++) {
        const suffix = ' ' + i,
          candidate = name.slice(0, 32 - suffix.length).trimEnd() + suffix;
        if (!G.groups.some((b) => b !== a && b.name.toLowerCase() === candidate.toLowerCase())) {
          a.name = candidate;
          break;
        }
      }
    }
    seen.add(a.name.toLowerCase());
  }
}
// Keep the M3 mapping controls directly editable on the parent patch.
function instrumentRecipe(key) {
  if (key === 'bayan') return bayan();
  if (key === 'motor') return directProject();
  const d =
    key === 'osc'
      ? graph('Oscillator', [node('osc', 'tone'), node('out', 'master')], [link('tone', 'master', 'In')])
      : factory(key);
  const members = d.nodes.filter((n) => n.k !== 'out' && out(n) === 'Audio');
  d.groups = [
    {
      id: 'unit',
      name: d.name,
      icon: key === 'pan' ? 'space' : 'sine',
      members: members.map((n) => n.id),
      exposed: members.flatMap(parameters).filter((p) => ['level', 'wet'].includes(p.key)),
      x: 0,
      y: 0
    }
  ];
  return d;
}
function releaseAutomation(id) {
  const n = by(id);
  if (n?.auto === 'sum' || n?.auto === 'output') delete n.auto;
}
function removeNodes(ids, whole = false) {
  const drop = new Set(ids),
    affected = new Set();
  // A second use of an internal output escapes the instrument boundary.
  // Keep its complete ancestry. Normal insertion routes are marked at creation.
  if (whole) {
    const keep = (id) => {
      if (!drop.delete(id)) return;
      for (const l of g.links) if (l.b === id) keep(l.a);
    };
    const reused = g.links.filter(
      (l) =>
        drop.has(l.a) &&
        !drop.has(l.b) &&
        !l.returnPath &&
        (g.links.some((e) => e.a === l.a && e !== l) || out(by(l.a)) !== 'Audio')
    );
    for (const l of reused) keep(l.a);
  }
  // Walk only the input cone being detached. Last consumer wins, regardless
  // of insertion order. Never sweep the disconnected portion of a patch.
  for (const id of drop) {
    for (const l of g.links) {
      if (l.a === id) affected.add(l.b);
      if (l.b !== id || drop.has(l.a)) continue;
      const n = by(l.a);
      if (
        n.auto === 'support' &&
        n.p.test === undefined &&
        !containerOf(n.id) &&
        !g.links.some((e) => e.a === n.id && !drop.has(e.b))
      )
        drop.add(n.id);
    }
  }
  g.links = g.links.filter((l) => !drop.has(l.a) && !drop.has(l.b));
  for (const id of affected) {
    const n = by(id);
    if (n?.auto === 'output' && !n.mute && !srcOf(id, 'In')) drop.add(id);
    if (
      !n ||
      drop.has(id) ||
      n.auto !== 'sum' ||
      containerOf(id) ||
      n.mute ||
      n.p.listen ||
      n.p.a !== 1 ||
      n.p.b !== 0.32 ||
      g.pins?.some((p) => p.id === id)
    )
      continue;
    const outputs = g.links.filter((l) => l.a === id);
    if (outputs.length !== 1 || !outputs[0].returnPath) continue;
    const a = srcOf(id, 'A'),
      b = srcOf(id, 'B');
    if (b) continue; // Even by itself, B still applies -9.9 dB.
    drop.add(id);
    const dest = outputs[0];
    g.links = g.links.filter((l) => l.b !== id && l.a !== id);
    if (a) g.links.push({ ...dest, a: a.id });
    else affected.add(dest.b);
  }
  g.nodes = g.nodes.filter((n) => !drop.has(n.id));
  if (g.pins) g.pins = g.pins.filter((p) => !drop.has(p.id));
  for (const a of g.groups || []) {
    a.members = a.members.filter((id) => !ids.includes(id));
    a.exposed = a.exposed.filter((p) => !ids.includes(p.id));
  }
  if (g.groups) g.groups = g.groups.filter((a) => a.members.length);
  selected = assembly(room)?.members[0] ?? g.nodes[0]?.id;
}

function musicalRoutes(G, paths) {
  const result = new Map();
  for (const n of G.nodes) {
    if (
      !['voice', 'osc'].includes(n.k) ||
      !paths.has(n.id) ||
      G.links.some((l) => l.b === n.id && l.i === 'Strike')
    )
      continue;
    const id = G.links.find((l) => l.b === n.id && l.i === 'Pitch')?.a;
    if (!id || sourceBy(G, id)?.k !== 'scale') continue;
    const keys = G.links.find((l) => l.b === id && l.i === 'Degree')?.a;
    if (keys && sourceBy(G, keys)?.k !== 'keys') continue;
    if (!result.has(id)) result.set(id, []);
    result.get(id).push(n.id);
  }
  return result;
}
const playableScales = () => [...plan.music.keys()].map(by);
const activeScale = () => (plan.music.has(g.padTarget) ? by(g.padTarget) : playableScales()[0]);
function scaleLabel(s) {
  const names = plan.music.get(s.id).map((id) => containerOf(id)?.name || graphTitle(by(id)) + ' ' + id);
  return [...new Set(names)].join(' + ') + ' · ' + s.p.name;
}
function choosePads(id) {
  if (!plan.music.has(id)) return;
  if (playing && id !== g.padTarget) stopNotes(activeScale());
  g.padTarget = id;
  renderedKeys();
}
function reconcilePads(old, prior) {
  const previous = old?.padTarget;
  if (!plan.music.has(g.padTarget)) g.padTarget = plan.music.keys().next().value;
  if (!g.padTarget) delete g.padTarget;
  if (previous !== g.padTarget && playing) {
    clearTimeout(seq);
    seq = 0;
    playing = false;
    if (plan.music.has(previous)) endedScales.add(previous);
  }
  for (const id of endedScales) if (!by(id)) endedScales.delete(id);
  for (const id of gates.keys()) if (!by(id)) gates.delete(id);
  for (const id of lastPulse.keys()) if (!by(id)) lastPulse.delete(id);
  if (!prior) return;
  for (const [id, voices] of prior.music) {
    for (const v of voices) {
      if (plan.music.get(id)?.includes(v) || !by(v)) continue;
      const r = rack.get(v);
      if (r) releaseNote(r);
      if (!srcOf(v, 'Pitch') || !plan.paths.has(v)) releasedPads.add(v);
    }
  }
  for (const id of releasedPads)
    if (!by(id) || (plan.paths.has(id) && srcOf(id, 'Pitch'))) releasedPads.delete(id);
  if (prior.music.size && !plan.music.size)
    warn('No pad destination · connect Maqam to Pitch on a voice routed to Output.', false);
}
function ownersOf(n) {
  const ids = new Set([n.id]),
    owners = new Set();
  for (const id of ids) {
    const a = containerOf(id);
    if (a) owners.add(a);
    else for (const l of g.links) if (l.a === id) ids.add(l.b);
  }
  return [...owners];
}
