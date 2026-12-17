"""Checked integration points for the opt-in edition. The default input is untouched."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def adapt(filename, source):
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'{filename} integration anchor changed: {old[:95]}')
        source = source.replace(old, new)

    if filename == 'index.tpl':
        replace('Cockpit · M4.1', 'Cockpit · M4.2.1 Prototype')
        replace('<small>M4.0</small>', '<small>M4.2.1</small>')
        replace('<div id="driveRack"></div>', '<div class="prototype42"><span>M4.2.1 prototype</span> <a href="https://quantumether.github.io/VerletDrift/research/apex-composition-lab/stage-09/" target="_blank" rel="noopener">M4.1</a></div><div id="driveRack"></div>')
    if filename == 'style.css':
        source += (HERE / 'prototype.css').read_text()
    if filename == 'graph.js':
        source = (HERE / 'runtime.js').read_text() + '\n' + source
        replace('const centsBounds', 'Object.assign(spec, prototypeSpecs);\nconst centsBounds')
        replace('  cents: centsBounds,', "  cents: centsBounds,\n  'Slip ratio': [-1, 1],")
        replace("sounds = ['voice',", "sounds = ['reedSample', 'voice',")
        replace('const limits = {', 'Object.assign(defaults, prototypeDefaults);\nconst limits = {\n  ...prototypeLimits,')
        replace("    ...copy(defaults[k] || {}),", """    ...copy(defaults[k] || {}),
    ...(['roots', 'reedSample'].includes(k) ? {collection: collection42()} : {}),""")
        replace('const link = (a, b, i) => ({ a, b, i });', "const link = (a, b, i, o = 'out') => ({ a, o, b, i });")
        replace("function endpoint(G, n, seen = new Set()) {\n  if (n.k !== 'map')", """function endpoint(G, n, seen = new Set(), port = 'out') {
  if (!outputs42(n).includes(port) && n.k !== 'out') throw Error('Unknown source output socket.');
  if (n.k !== 'map')""")
        replace('    if (n.k === \'coupling\') ops.set(n.id, {});', '''    validateNode42(n, fail);
    if (['coupling', 'noteMode'].includes(n.k)) ops.set(n.id, {});''')
        replace("!['cents', 'Ratio', 'RPM'].includes(p.unit)", "!numericDomains42.has(p.unit)")
        replace('    let t = endpoint(G, a),', '    let t = endpoint(G, a, undefined, sourcePort(l)),')
        replace("cls(t) === 'cc' && t !== 'Reeds'", "cls(t) === 'cc' && !['Reeds','Roots','Gate'].includes(t)")
        replace('  validateAssemblies(G, index);', '  validateAssemblies(G, index);\n  validateInterface42(G, index, fail);')
        replace('* 164 + 1000', '* 200 + 1000')
        replace('.map((l) => [l.i, signature(G, l.a)])', '.map((l) => [l.i, sourcePort(l), signature(G, l.a)])')
        replace("['edge', 'rate', 'coupling'].includes(n.k)", "['edge', 'rate', 'coupling', 'noteMode'].includes(n.k)")
        replace("  return types[0] || 'Auto';", """  const type = types[0] || 'Auto';
  if (!numeric42(type)) {
    const l = G.links.find(l => l.a === n.id && ins(sourceBy(G,l.b))[l.i] === type);
    throw Error('Map Range ' + n.id + ' cannot produce ' + type +
      (l ? ' for ' + spec[sourceBy(G,l.b).k][0] + ' ' + l.b + '.' + l.i : '') + '. Use a matching signal source.');
  }
  return type;""")
        replace("cls(t) === 'cc' && !['Reeds','Roots','Gate'].includes(t)", "numeric42(t)")
        replace("if (!outputs42(n).includes(port) && n.k !== 'out')", "if (!outputs42(n).includes(port) && n.k !== 'out')")
        replace("    let t = endpoint(G, a, undefined, sourcePort(l)),", """    if (!outputs42(a).includes(sourcePort(l))) fail('Unknown source output socket on ' + a.id + '.');
    let t = endpoint(G, a, undefined, sourcePort(l)),""")
        start = source.index('function connect(a, b, i)')
        end = source.index('function newid()',start)
        source = source[:start] + "const connect = (a,b,i,o = 'out') => connect42(a,b,i,o);\n" + source[end:]
    if filename == 'lifecycle.js':
        replace("!['voice', 'osc'].includes(n.k)", "!['voice', 'osc', 'reedSample'].includes(n.k)")
        replace("    const id = G.links.find((l) => l.b === n.id && l.i === 'Pitch')?.a;",
                "    const id = n.k === 'reedSample' ? pitchSource42(G,n.id) : G.links.find((l) => l.b === n.id && l.i === 'Pitch')?.a;")
    if filename == 'vehicle.js':
        replace("'</p><p>Check the engine WAV in Library or rebuild the private edition from a complete master.</p>'",
                "driveFailure42(e)")
    if filename == 'audio.js':
        replace("bankTick(n, r, !!from(n, 'Strike', false))", "bankTick(n, r, from(n, 'Strike', false) === true)")
        replace("if (from(n, 'Strike', false)) strike(n);", "if (from(n, 'Strike', false) === true) strike(n);")
        replace("(['voice', 'osc'].includes(k) && endedScales.has(srcOf(n.id, 'Pitch')?.id));",
                "(['voice', 'osc'].includes(k) && endedScales.has(srcOf(n.id, 'Pitch')?.id)) ||\n      (k === 'reedSample' && endedScales.size && endedScales.has(pitchSource42(g,id)));")

        replace("const from = (n, key, fallback) => values.get(srcOf(n.id, key)?.id) ?? fallback;", 'const from = from42;')
        replace('    if (k === \'coupling\') v = couplingTick(n, now);', """    if (prototypeSpecs[k]) v = eval42(n);
    if (k === 'coupling') v = couplingTick(n, now);""")
        replace('        const incoming = values.get(s.id);', "        const incoming = from42(n, 'Value', undefined);")
        replace('    if (isRegister(n)) registerTick(n, r, now);', """    if (isRegister(n)) registerTick(n, r, now);
    if (k === 'reedSample') tick42(n, r, now, quiet);""")
        replace("    if (isRegister(n)) r.input.gain.value = 0;", "    if (isRegister(n) || k === 'reedSample') r.input.gain.value = 0;")
        replace("    audioOn();\n    if (!running) {", "    audioOn();\n    warm42();\n    if (!running) {")
    if filename == 'drive.js':
        replace("""  const right = n.k === 'extension',
    t = ctx.currentTime;
  const packet = plan.paths.has(n.id) ? from(n, 'Drive', null) : null;
  const target = packet?.[n.k];
  if (target && now - r.lastControl < 20) return;""",
                """  const packet = plan.paths.has(n.id) ? from(n, 'Drive', null) : null;
  const keep = packet?.level === 0 && packet.weight > 0 && packet.nominalGain > 0;
  renderRegisterTarget(n, r, now, n.k === 'extension', packet?.[n.k], bankOf(n), keep);
}
function renderRegisterTarget(n, r, now, right, target, bank, keep) {
  const t = ctx.currentTime;
  if (target && now - r.lastControl < 20) return;""")
        replace("""(!right || target.gain > 0 ||
    (packet.level === 0 && packet.weight > 0 && packet.nominalGain > 0)) && selectReed(bankOf(n), target.hz, r.current?.a, right)""",
                """(!right || target.gain > 0 || keep) && selectReed(bank, target.hz, r.current?.a, right)""")
        replace("    }).join('') + '</div><button id=\"replaceDrive\"", """    }).join('') + (g.groups || []).filter(a => a.members.some(id => by(id)?.k === 'reedSample'))
      .map(a => '<button class="drive42" data-group42="' + a.id + '">' + esc(groupDisplay(a)) + '</button>').join('') +
    '</div><button id="replaceDrive\"""")
        replace("  $('replaceDrive').onclick = () => driveOptions();", """  for (const b of all('[data-group42]', el)) b.onclick = () => { home(); focusNode(b.dataset.group42); };
  $('replaceDrive').onclick = () => driveOptions();""")
        replace('      g = originalDrive();', '      g = drive42();')
    if filename == 'ui.js':
        replace("  if (n.mute) return 'Muted';", """  if (n.mute) return 'Muted';
  if (n.k === 'reedSample') return fmt(v, 2) + ' Hz target';
  if (prototypeSpecs[n.k]) return format42(v, t);""")
        replace("function graphTitle(n) {", "function graphTitle(n) {\n  if (n.k === 'reedSample') return n.p.profile === 'foundation' ? 'Reed sampler · Foundation' : 'Reed sampler · Extension';")
        replace('function jack(n, i) {', 'function jack(n, i, binding) {')
        replace("""let input = i !== 'out',
    t = input ? ins(n)[i] : plan.types.get(n.id),
    label = input ? i : t === 'Ratio' ? '0 – 1' : t === 'Auto' ? 'Value' : t;""",
                """let input = !isOutput42(i),
    t = input ? ins(n)[i] : endpoint(g,n,undefined,i),
    label = binding?.label || (input ? i : n.k === 'octave' ? titlePort42(n,i) : t === 'Ratio' ? '0 – 1' : t === 'Auto' ? 'Value' : t);""")
        replace("    '<button data-port=\"' +", """    '<button title="' + esc(label + ' · ' + unitLabel(t)) + '"' +
    (binding ? ' data-public-port="' + binding.id + '"' : '') + ' data-port="' +""")
        replace("    '\">' +\n    label +", "    '\">' +\n    esc(label) +")
        replace("      let ports = Object.keys(ins(n));\n      if (!ports.length) ports = [''];", """      const inputs = Object.keys(ins(n)), outputs = outputs42(n);
      const ports = Array.from({length: Math.max(inputs.length,outputs.length,1)}, (_,j) => inputs[j]);""")
        replace("(j === 0 && n.k !== 'out' ? jack(n, 'out') : '')", "(outputs[j] ? jack(n, outputs[j]) : '')")
        replace('cls(out(by(l.a)))', 'cls(endpoint(g, by(l.a), undefined, sourcePort(l)))')
        replace("""  if (a.port === 'out' && port !== 'out') connect(a.id, id, port);
  else if (a.port !== 'out' && port === 'out') connect(id, a.id, a.port);""",
                """  if (isOutput42(a.port) && !isOutput42(port)) connect(a.id, id, port, a.port);
  else if (!isOutput42(a.port) && isOutput42(port)) connect(id, a.id, a.port, port);""")
        replace("pending.port === 'out'", "isOutput42(pending.port)")
    if filename == 'instruments.js':
        replace("function insertGraph(d, focus = '')", "function insertGraph(d, focus = '', incoming = [])")
        replace("    const visible = [...added.filter", """    for (const l of incoming) g.links.push(link(l.a,ids.get(l.b),l.i,sourcePort(l)));
    const visible = [...added.filter""")
        replace("      y += n.k ? 165 : 120 + 30 * Math.max(...Object.values(groupPorts(n)).map((p) => p.length));",
                "      y += cardHeight42(n) + 32;")
        replace("      n.x = x * 226;", "      n.x = x * cardStride42();")
        replace('function groupPorts(a) {','function groupPorts(a) {\n  const exposed = groupInterface42(a);\n  if (exposed) return exposed;')
        replace('if (!links.length || links.some((l) => !inside(l.b))) outputs.push({ n, port: \'out\' });',
                """for (const port of outputs42(n)) {
      const wires = links.filter((l) => sourcePort(l) === port);
      if (!wires.length || wires.some((l) => !inside(l.b))) outputs.push({ n, port });
    }""")
        replace("jack(p.n, p.port)", "jack(p.n, p.port, p.binding)")
        replace("""  let j = i === 'out' ? 0 : Object.keys(ins(n)).indexOf(i);
  if (a) j = groupPorts(a)[i === 'out' ? 'outputs' : 'inputs'].findIndex((p) => p.n === n && p.port === i);
  return [pos.x + (i === 'out' ? 168 : 0), pos.y + 56 + 30 * j];""",
                """  const output = isOutput42(i);
  let j = (output ? outputs42(n) : Object.keys(ins(n))).indexOf(i);
  if (a) j = groupPorts(a)[output ? 'outputs' : 'inputs'].findIndex((p) => p.n === n && p.port === i);
  return [pos.x + (output ? 168 : 0), pos.y + 56 + 30 * Math.max(0,j)];""")
        replace("coord(l.a, 'out')", "coord(l.a, sourcePort(l))")
        replace("      (g.groups ??= []).push(a);\n      selected = a.id;", "      captureInterface42(g,a);\n      (g.groups ??= []).push(a);\n      selected = a.id;")
        replace("  if (results.length !== 1)\n    throw Error('Use one audio output for a reusable instrument. Mix multiple outputs first.');",
              """  if (!results.length || (!a.interface && results.length !== 1))
    throw Error('Publish a main audio output. Put the main mix first when publishing additional audio taps.');""")
        replace("  const results = outputs.filter((p) => out(p.n) === 'Audio');",
                "  const results = outputs.filter((p) => out(p.n) === 'Audio');\n  const main = results.find(p => p.binding?.id === mainOutput42(a)?.id) || results[0];")
        replace('  a.members.forEach(visit);', '  if (!a.interface) a.members.forEach(visit);')
        replace("g.links.filter((l) => ids.has(l.b)), link(results[0].n.id",
                "g.links.filter((l) => ids.has(l.b) && ids.has(l.a)), link(results[0].n.id")
        replace('link(results[0].n.id, dest, \'In\')', 'link(main.n.id, dest, \'In\', main.port)')
        replace("format: 'APEX09-Instrument', version: 1", "format: 'APEX09-Instrument', version: 2")
        replace("    section('Connections') +", """    published42(a) +
    '<button id="copyGroup42" class="wide">Duplicate with connections</button><button id="copyIndependent42" class="wide">Duplicate independently</button>' +
    section('Connections') +""")
        replace("  $('enterGroup').onclick = () => enterGroup(a.id);", """  $('enterGroup').onclick = () => enterGroup(a.id);
  if ($('interface42')) $('interface42').onclick = () => showInterface42(a);
  $('copyGroup42').onclick = () => duplicate42(a,true);
  $('copyIndependent42').onclick = () => duplicate42(a,false);""")
        replace('const previous = srcOf(outNode.id, \'In\');', """const previous = srcOf(outNode.id, 'In');
    const previousPort = sourcePort(inputLink42(outNode.id, 'In') || {});""")
        replace("link(ids.get(l.a), ids.get(l.b), l.i)", "link(ids.get(l.a), ids.get(l.b), l.i, sourcePort(l))")
        replace('        members: a.members.map((i) => ids.get(i)),', '''        members: a.members.map((i) => ids.get(i)),
        ...(a.interface ? {interface:a.interface.map(p=>({...p,n:ids.get(p.n)}))} : {}),''')
        replace("link(previous.id, sum.id, 'A')", "link(previous.id, sum.id, 'A', previousPort)")
        replace("  const final = d.nodes.find((n) => n.k === 'out'),\n    exit = d.links.find((l) => l.b === final?.id)?.a;",
                """  const final = d.nodes.find((n) => n.k === 'out'),
    exitLink = d.links.find((l) => l.b === final?.id),
    exit = exitLink?.a;""")
        replace('    let toMix = ids.get(exit);', '    let toMix = ids.get(exit), outputPort = sourcePort(exitLink);')
        replace("link(toMix, sum.id, 'B')", "link(toMix, sum.id, 'B', outputPort)")
        replace('      toMix = sum.id;', "      toMix = sum.id; outputPort = 'out';")
        replace("link(toMix, outNode.id, 'In')", "link(toMix, outNode.id, 'In', outputPort)")
        replace("      choice('coupled', 'tune',", """      choice('musical42', 'wave', 'Bayan · musical inputs', 'Direct pitch in Hz and independent expression.') +
      choice('coupled', 'tune',""")
        replace("    const d = id.startsWith('my')", """    if (id === 'musical42') { closeModal(); insertGraph(drive42('instrument')); return; }
    const d = id.startsWith('my')""")
        replace("      Object.entries(driveExamples).map", """      Object.entries(examples42).map(([id,[title,copy]]) => choice('m42-' + id, 'wave', title, copy)).join('') +
      Object.entries(driveExamples).map""")
        replace("    if (Object.hasOwn(driveExamples, id))", """    if (id.startsWith('m42-')) return open42(id.slice(4));
    if (Object.hasOwn(driveExamples, id))""")
    if filename == 'inspector.js':
        replace('} else if (by(selected)) change(() => removeNodes([selected]));',
                '} else if (by(selected) && !protectedNode42(selected)) change(() => removeNodes([selected]));')
        replace("  h += section('Live signal')", "  h += controls42(n,l);\n  h += section('Live signal')")
        replace("  if ($('bankDrive'))", "  bindInspector42(n,bind);\n  if ($('bankDrive'))")
        replace(" { auto: 'Follow destination', cents: 'Cents', Ratio: 'Ratio', RPM: 'RPM' }",
                " { auto: 'Follow destination', ...Object.fromEntries([...numericDomains42].map(t=>[t,unitLabel(t)])) }")
        replace("  if ($('hits')) $('hits').textContent = pulseCount;", "  if ($('hits')) $('hits').textContent = pulseCount;\n  refreshInspector42(n);")
    if filename == 'cockpit.js':
        replace("    'Cockpit',\n    section('Drive')", "    'Cockpit · M4.2.1',\n    section('Drive')")
    if filename == 'diagnostics.js':
        replace('function localSoundIssue(n) {','function localSoundIssue(n) {\n  if (n.k === \'reedSample\') return n.mute ? \'Muted\' : diagnose42(n);')
    if filename == 'app.js':
        source = '\n'.join((HERE / x).read_text() for x in ('interface.js','recipes.js','inspector.js','connections.js')) + '\n' + source
        replace("['Inputs', ['keys', ...pedals]],", "['Inputs', ['constantHz','constantRatio','slipTest','ignition','roots','keys', ...pedals]],")
        replace("['Control', ['coupling','map', ...centsMath, 'scale', 'rate', 'edge']],",
                """['Control', ['firing','transpose','octave','noteMode','pressureCurve','ratioProduct','reedFill','absoluteSlip',
        'map', ...centsMath, 'scale', 'rate', 'edge','coupling']],""")
        replace("const initial = originalDrive();", "const initial = drive42();")
        replace("initial.nodes[0].p.source", "sourceBy(initial, 'car').p.source")
        replace('  const withSample = g.nodes.some', '  migrate42(g);\n  const withSample = g.nodes.some')
        replace('    version: 4,','    version: 5,')
        replace('![1, 2, 3, 4].includes(obj.version)', '![1, 2, 3, 4, 5].includes(obj.version)')
        replace('  let G = copy(obj.graph);', '  let G = copy(obj.graph);\n  if (obj.version < 5) migrate42(G);')
        replace('if (obj.version === 4) {', 'if (obj.version >= 4) {')
        replace("            : 'Restored ' + G.name + '. Start engine or play notes.',",
                """            : obj.version < 5 && G.nodes.some(n=>n.k==='coupling')
              ? 'Imported copy · legacy Reed coupling retains its original bank lookup. Review it before rebuilding.'
              : 'Restored ' + G.name + '. Start engine or play notes.',""")
        replace("if (o.version !== 1) throw Error('Unsupported instrument version.');",
                "if (![1,2].includes(o.version)) throw Error('Unsupported instrument version.');")
        replace("  layout: () => change(layoutVisible, true),", "  layout: () => { if (change(layoutVisible,true) && selected) focusNode(selected); },")
        replace("  el.download = name.replace", "  el.download = (obj.version === 5 || obj.format === 'APEX09-Instrument' ? 'M4.2.1-' : '') + name.replace")
        replace("      validateDefinition(o.graph);\n      closeModal();", """      validateDefinition(o.graph);
      migrate42(o.graph);
      closeModal();""")
        start = source.index('function addNode(k,')
        end = source.index('function palette(pin)',start)
        source = source[:start] + "const addNode = addNode42;\n" + source[end:]
        start = source.index("      let options = [''];")
        end = source.index('      for (let port of options)',start)
        source = source[:start] + "      const options = options42(k,pin);\n" + source[end:]
    from m42.master_build import adapt_master
    from m42.routing_build import adapt_routing
    from m42.groups_build import adapt_groups
    from m42.stability_build import adapt_stability
    return adapt_stability(filename, adapt_groups(filename,adapt_routing(filename, adapt_master(filename,source))))
