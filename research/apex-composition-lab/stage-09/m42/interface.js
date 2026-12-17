function captureInterface42(G, group) {
  if (group.interface) return;
  const ids = new Set(group.members);
  group.interface = [];
  for (const l of G.links) {
    const inside = ids.has(l.b);
    if (inside === ids.has(l.a)) continue;
    const id = inside ? l.b : l.a, dir = inside ? 'in' : 'out';
    const port = inside ? l.i : sourcePort(l);
    if (!group.interface.some((p) => p.n === id && p.dir === dir && p.port === port)) {
      const n = sourceBy(G, id);
      const label = dir === 'out' && out(n) === 'Audio' ? spec[n.k][0] : titlePort42(n, port);
      addPublish42(group, dir, id, port, label);
    }
  }
}
function migrate42(G) {
  G.links.forEach((l) => { l.o ??= 'out'; });
  for (const a of G.groups || []) captureInterface42(G, a);
  for (const d of G.templates || []) migrate42(d);
}
function validateInterface42(G, index, fail) {
  for (const a of G.groups || []) {
    if (!a.interface) continue;
    if (!Array.isArray(a.interface) || a.interface.length > 48) fail('Invalid instrument interface.');
    const ids = new Set(a.members), used = new Set(), targets = new Set();
    for (const p of a.interface) {
      const n = p && index.get(p.n);
      const socket = p && p.dir + '/' + p.n + '/' + p.port;
      if (!n || !ids.has(n.id) || !['in','out'].includes(p.dir) || !/^p[1-9][0-9]*$/.test(p.id) ||
          typeof p.label !== 'string' || !p.label.trim() || p.label.length > 36 ||
          used.has(p.id) || targets.has(socket) ||
          !(p.dir === 'out' ? outputs42(n).includes(p.port) : Object.hasOwn(ins(n), p.port))) {
        fail('Broken or duplicate published socket in ' + a.name + '. Repair its binding or explicitly remove it.');
      }
      used.add(p.id); targets.add(socket);
    }
    if (a.mainOut && !a.interface.some(p => p.id === a.mainOut && p.dir === 'out' && out(index.get(p.n)) === 'Audio'))
      fail('Choose an audio socket for the instrument’s main output.');
    for (const l of G.links) {
      if (ids.has(l.a) === ids.has(l.b)) continue;
      const key = ids.has(l.a) ? 'out/' + l.a + '/' + sourcePort(l) : 'in/' + l.b + '/' + l.i;
      if (!targets.has(key)) fail('Publish the socket in ' + a.name + ' before connecting outside the instrument.');
    }
  }
}
function groupInterface42(a) {
  if (!a.interface) return null;
  const sockets = { inputs: [], outputs: [] };
  for (const p of a.interface) {
    const n = by(p.n);
    sockets[p.dir === 'in' ? 'inputs' : 'outputs'].push({n, port: p.port, binding: p});
  }
  return sockets;
}
function affected42(a, p) {
  return g.links.filter((l) => p.dir === 'in'
    ? l.b === p.n && l.i === p.port && !a.members.includes(l.a)
    : l.a === p.n && sourcePort(l) === p.port && !a.members.includes(l.b));
}
function showInterface42(a) {
  const entries = a.interface || [];
  const options = a.members.flatMap((id) => {
    const n = by(id);
    return [
      ...Object.keys(ins(n)).map((port) => ({dir:'in',n:id,port})),
      ...outputs42(n).map((port) => ({dir:'out',n:id,port}))
    ];
  }).filter((p) => !entries.some((a) => a.n === p.n && a.port === p.port && a.dir === p.dir));
  const label = (p) => graphTitle(by(p.n)) + ' · ' + titlePort42(by(p.n), p.port) + ' · ' + p.n;
  show(a.name + ' · Group interface',
    '<p>Publish the inputs and outputs you want available on the group card.</p>' +
    entries.map((p, i) =>
      '<div class="binding42"><div class="row"><input maxlength="36" data-port-label="' + p.id +
      '" aria-label="' + p.dir + ' socket name ' + p.id + '" value="' + esc(p.label) + '">' +
      '<button data-binding-up="' + i + '" aria-label="Move ' + esc(p.label) + ' up">↑</button>' +
      '<button data-binding-down="' + i + '" aria-label="Move ' + esc(p.label) + ' down">↓</button>' +
      '<button data-binding-hide="' + i + '">Hide</button></div>' +
      '<button data-binding-node="' + p.n + '">Open ' + esc(label(p)) + '</button><small>' +
      esc(p.dir + ' · ' + p.id + ' · ' + affected42(a, p).length + (affected42(a, p).length === 1 ? ' external cable' : ' external cables')) + '</small>' +
      (p.dir === 'out' && out(by(p.n)) === 'Audio' ?
        (mainOutput42(a)?.id === p.id ? '<small>Main output for insertion</small>' :
          '<button data-binding-main="' + p.id + '">Use as main output</button>') : '') + '</div>'
    ).join('') +
    (options.length ? dropdown('bindTarget42', 'Internal socket', Object.fromEntries(options.map((p,i) =>
      [i, (p.dir === 'in' ? 'Input · ' : 'Output · ') + label(p)])), '0') +
      '<label class="field">Public name<input id="bindLabel42" maxlength="36"></label>' +
      '<button class="mint" id="publish42">Publish socket</button>' : ''));
  if ($('publish42')) $('publish42').onclick = () => {
    const p = options[+$('bindTarget42').value];
    const name = $('bindLabel42').value.trim() || titlePort42(by(p.n), p.port);
    if (change(() => addPublish42(a, p.dir, p.n, p.port, name))) showInterface42(a);
  };
  for (const el of all('[data-port-label]', body9)) el.onchange = () => {
    const port = entries.find((p) => p.id === el.dataset.portLabel);
    if (el.value.trim() && change(() => { port.label = el.value.trim(); })) showInterface42(a);
  };
  for (const key of ['up','down']) for (const el of all('[data-binding-' + key + ']', body9)) el.onclick = () => {
    const i = +el.dataset[key === 'up' ? 'bindingUp' : 'bindingDown'];
    const j = i + (key === 'up' ? -1 : 1);
    if (j >= 0 && j < entries.length && change(() => { [entries[i],entries[j]] = [entries[j],entries[i]]; })) showInterface42(a);
  };
  for (const el of all('[data-binding-hide]', body9)) el.onclick = () => {
    const port = entries[+el.dataset.bindingHide];
    const cables = affected42(a, port);
    const hide = () => {
      if (change(() => {
        a.interface = entries.filter((p) => p !== port);
        if (a.mainOut === port.id) delete a.mainOut;
        g.links = g.links.filter((l) => !cables.includes(l));
      })) showInterface42(a);
    };
    if (!cables.length) return hide();
    show('Hide ' + port.label,
      '<p>This removes the following external connections in one undoable edit.</p><ul>' +
      cables.map((l) => '<li>' + esc(graphTitle(by(l.a)) + ' → ' + graphTitle(by(l.b)) + ' · ' + l.i) + '</li>').join('') +
      '</ul><div class="row"><button id="keepBind42">Cancel</button><button id="hideBind42">Hide and disconnect</button></div>');
    $('keepBind42').onclick = () => showInterface42(a);
    $('hideBind42').onclick = hide;
  };
  for (const el of all('[data-binding-main]', body9)) el.onclick = () => {
    if (change(() => {a.mainOut = el.dataset.bindingMain;})) showInterface42(a);
  };
  for (const el of all('[data-binding-node]', body9)) el.onclick = () => showDriveNode(el.dataset.bindingNode);
}
function protectedNode42(id) {
  const owner = containerOf(id);
  const ports = owner?.interface?.filter((p) => p.n === id);
  if (!ports?.length) return false;
  warn('Published sockets use this node: ' + ports.map((p) => p.label).join(', ') +
    '. Open the group interface to review and hide them first.');
  return true;
}
function published42(a) {
  return a.interface ? '<button id="interface42" class="wide">Group interface · ' + a.interface.length + ' sockets</button>' : '';
}
function duplicate42(a, connected) {
  try {
    const definition = copy(a);
    captureInterface42(g,definition);
    if (!mainOutput42(definition)) {
      const fallback = groupPorts(a).outputs.find(p=>out(p.n)==='Audio');
      if (fallback) definition.mainOut = addPublish42(definition,'out',fallback.n.id,fallback.port,graphTitle(fallback.n));
    }
    const incoming = connected ? g.links.filter(l=>a.members.includes(l.b)&&!a.members.includes(l.a)) : [];
    insertGraph(extractDefinition(definition),'',incoming);
  } catch (e) { warn(e.message); }
}

function mainOutput42(a) {
  const audio = a.interface?.filter(p => p.dir === 'out' && out(by(p.n)) === 'Audio');
  return audio?.find(p => p.id === a.mainOut) || audio?.sort((a,b) => +a.id.slice(1) - +b.id.slice(1))[0];
}
