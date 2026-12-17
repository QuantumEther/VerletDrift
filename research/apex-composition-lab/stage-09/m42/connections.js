// The same candidate graph drives catalogue availability and connection execution.
const numericDomains42 = new Set(['Ratio','RPM','Hz','km/h','cents','Pan','Degree','Rate','Gear','Slip ratio']);
function numeric42(type) { return type === 'Auto' || numericDomains42.has(type); }
function connectionRule42(a, b, outPort, inlet) {
  if (!a || !b || !outputs42(a).includes(outPort) || !Object.hasOwn(ins(b), inlet))
    throw Error('Unknown source or destination socket.');
  if (a.id === b.id) throw Error('A node cannot feed itself.');
  const from = endpoint(g,a,undefined,outPort), to = ins(b)[inlet];
  if (from === to || (to === 'Number' && numeric42(from)) ||
      (from === 'Auto' && numericDomains42.has(to))) return 'direct';
  if (!numeric42(from) || !numeric42(to))
    throw Error(graphTitle(a) + ' · ' + titlePort42(a,outPort) + ' (' + from + ') cannot feed ' +
      graphTitle(b) + ' · ' + inlet + ' (' + to + ').' + (to === 'Trigger' ? ' Use Rate of change → Threshold for events.' : ''));
  if (from === 'cents' || to === 'cents' || prototypeSpecs[a.k] || prototypeSpecs[b.k] || a.k === 'map')
    throw Error('Use an explicit Map Range for ' + from + ' → ' + to + '.');
  return 'adapter';
}
function wireCandidate42(aId,bId,inlet,outPort) {
  const a = by(aId), b = by(bId);
  g.links = g.links.filter(l => l.b !== bId || l.i !== inlet);
  const rule = connectionRule42(a,b,outPort,inlet);
  releaseAutomation(bId); releaseAutomation(aId);
  if (rule === 'direct') {
    if (b.k === 'map' && b.p.autoIn) fitMapInput(b,a);
    if (a.k === 'map' && a.p.autoOut && !g.links.some(l=>l.a===aId) && ins(b)[inlet] !== 'Number')
      [a.p.lo,a.p.hi] = destRange(b,inlet);
    g.links.push(link(aId,bId,inlet,outPort));
    selected = a.k === 'map' ? aId : bId;
  } else {
    const m = node('map',newid(),{autoIn:true,autoOut:true});
    fitMapInput(m,a);
    [m.p.lo,m.p.hi] = destRange(b,inlet);
    placeControl(m,(a.x+b.x)/2,Math.max(a.y,b.y)+170);
    g.nodes.push(m);
    const owner=containerOf(aId);
    if (owner && owner===containerOf(bId)) owner.members.push(m.id);
    g.links.push(link(aId,m.id,'Value',outPort),link(m.id,bId,inlet));
    selected=m.id;
  }
  return rule;
}
function candidate42(edit) {
  const old = {g,selected,uid};
  try {
    g = copy(g);
    const kind = edit();
    compile(g);
    return {g,selected,uid,kind};
  } catch (e) {
    return {error:e.message};
  } finally { ({g,selected,uid}=old); }
}
function applyCandidate42(next) {
  if (next.error) { warn(next.error); return false; }
  return change(()=>{({g,selected,uid}=next);});
}
function insertCandidate42(k,pin,port) {
  const owner=adding44||room;
  if (owner && ['out','motor',...pedals].includes(k))
    throw Error('Add vehicle and Output nodes on the parent patch.');
  const n = node(k,newid());
  if (k === 'motor') n.p.source = copy(choiceSource());
  placeControl(n,(viewport.clientWidth*.5-ox)/zoom-84,(viewport.clientHeight*.5-oy)/zoom-60);
  g.nodes.push(n);
  if (owner){
    const scene=scenes44.get(owner);
    n.x-=scene?.dx||0;n.y-=scene?.dy||0;
    assembly(owner).members.push(n.id);
  }
  if (g.name === 'Empty patch') g.name='My instrument';
  selected=n.id;
  if (!pin) return 'standalone';
  return isOutput42(pin.port)
    ? wireCandidate42(pin.id,n.id,port,pin.port)
    : wireCandidate42(n.id,pin.id,pin.port,port);
}
function connect42(a,b,i,o) {
  const candidate=candidate42(()=>wireCandidate42(a,b,i,o));
  if (applyCandidate42(candidate) && candidate.kind==='adapter')
    warn('Inserted an editable Map Range.',false);
}
function addNode42(k,pin,port) {
  const next=candidate42(()=>insertCandidate42(k,pin,port));
  adding44=null;
  if(applyCandidate42(next))focusNode(selected);
}
function options42(k,pin) {
  const ports=pin ? (isOutput42(pin.port) ? Object.keys(spec[k][2]) : outputs42({k})) : [''];
  return ports.filter(port=>!candidate42(()=>insertCandidate42(k,pin,port)).error);
}
