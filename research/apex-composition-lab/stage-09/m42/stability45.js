// Intern exact local descriptors across both revisions. Parent descriptors
// contain integer references, so depth and fan-out cannot inflate the keys.
function compareInputs45(old, before, current, after) {
  const identities = new Map();
  function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  function index(graph, order) {
    const incoming = new Map(graph.nodes.map(n => [n.id, []]));
    const nodes = new Map(graph.nodes.map(n => [n.id, n]));
    for (const link of graph.links) incoming.get(link.b).push(link);
    const result = new Map();
    for (const entry of order) {
      const n = nodes.get(entry.id);
      if (!n) continue;
      const inputs = incoming.get(n.id).sort((a,b) => a.i < b.i ? -1 : a.i > b.i ? 1 : 0);
      const key = JSON.stringify([n.id, n.k, canonical(n.p), !!n.mute,
        inputs.map(l => [l.i, sourcePort(l), result.get(l.a)])]);
      if (!identities.has(key)) identities.set(key, identities.size + 1);
      result.set(n.id, identities.get(key));
    }
    return result;
  }
  const previous = index(old, before.order);
  const updated = index(current, after.order);
  return id => previous.has(id) && previous.get(id) === updated.get(id);
}
