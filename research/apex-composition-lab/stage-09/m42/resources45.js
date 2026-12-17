function reedBinding45(G, n) {
  const edge = G.links.find(l=>l.b===n.id && l.i==='Bank');
  const source = edge ? sourceBy(G,edge.a) : n;
  const id = source?.p.collection;
  const role = source?.p.profile || n.k;
  const label = id==='generated' ? 'Generated sustain' : id && id===drivePack?.identity ?
    'Prepared V16' : libraryBanks.get(id)?.name;
  return {id,role,source,label,edge};
}
function missingResources45(G) {
  const resources = new Map();
  function add(id,label,node) {
    if (!resources.has(id)) resources.set(id,{label,users:new Set()});
    resources.get(id).users.add(node.id);
  }
  for (const n of G.nodes) {
    if (n.k==='motor' && missingEngine(n.p.source)) add('engine:'+n.p.source.digest,n.p.source.name,n);
    if (isBank(n) && !bankFor(n)) add('sample:'+n.p.bankRef.id,n.p.bankRef.name,n);
    if (isRegister(n)||n.k==='reedSample'||n.k==='reedFill') {
      const r=reedBinding45(G,n);
      if (r.id&&!r.label) add('sustain:'+r.id,'Sustain bank '+r.id.slice(0,8),n);
    }
  }
  return [...resources.values()].map(({label,users})=>label+' · '+users.size+' affected '+(users.size===1?'node':'nodes'));
}
