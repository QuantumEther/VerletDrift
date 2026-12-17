"""Checked M4.5 source adaptations of the prototype edition."""
from pathlib import Path

HERE = Path(__file__).parent

def adapt_stability(filename, source):
    def edit(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'{filename} stability anchor changed: {old}')
        source = source.replace(old,new)

    if filename == 'graph.js':
        source = (HERE / 'stability45.js').read_text() + '\n' + source
        start = source.index('  function signature(G, id)', source.index('function installGraph'))
        end = source.index('  for (const n of next.order)',start)
        source = source[:start] + '  const sameInputs = compareInputs45(old, plan, g, next);\n' + source[end:]
        edit('signature(old, n.id) === signature(g, n.id)', 'sameInputs(n.id)')
        edit("  if (n.k === 'rpm' && first", "  if (n.k === 'absoluteSlip') return [0, 1];\n  if (n.k === 'rpm' && first")
    if filename == 'lifecycle.js':
        edit('function removeNodes(ids, whole = false) {','''function removeNodes(ids, whole = false) {
  const requested = new Set(ids);
  for (const a of g.groups || []) {
    if (whole && a.members.every(id => requested.has(id))) continue;
    if (a.interface?.some(p => requested.has(p.n)))
      throw Error('Hide the published socket before removing its node.');
  }''')
    if filename == 'ui.js':
        edit("l.i === i : l.a === n.id)", "l.i === i : l.a === n.id && sourcePort(l) === i)")
    if filename == 'inspector.js':
        edit("const f = srcOf(n.id, 'Value'),\n      raw = values.get(f?.id);", """const l = inputLink42(n.id, 'Value'), f = l && by(l.a),
      raw = l && value42(l.a, sourcePort(l));""")
        edit("fmt(raw, 6) +\n      (f ? ' ' + unitLabel(plan.types.get(f.id)) : '')","(Number.isFinite(raw) ? fmt(raw, 6) : 'Unavailable') +\n      (f ? ' ' + unitLabel(endpoint(g,f,undefined,sourcePort(l))) : '')")
        edit("'Saturated at endpoint'", "x < Math.min(n.p.min, n.p.max) ? 'Saturated low' : 'Saturated high'")
    if filename == 'audio.js':
        edit("    if (k === 'map') {\n      const s", """    if (k === 'map' && p.bypass) {
      const l = inputLink42(id, 'Value');
      if (!l || Number.isFinite(value42(l.a, sourcePort(l)))) v = bypass45;
    }
    if (k === 'map') {
      const s""")
        edit("    if (k === 'voice' || k === 'osc') v = clamp(from(n, 'Pitch', p.hz), ...pitchRange);", """    if (k === 'voice' || k === 'osc') {
      const hz = pitch45(n);
      v = positive42(hz) ? clamp(hz, ...pitchRange) : undefined;
    }""")
        edit("    if (quiet) continue;\n    if (k === 'voice')", """    if (quiet) continue;
    if ((k === 'voice' || k === 'osc') && !positive42(v)) {
      target(r.input.gain, 0);
      continue;
    }
    if (k === 'voice')""")
    if filename == 'app.js':
        source=(HERE/'controls45.js').read_text()+'\n'+source
        edit('function controlExisting(preferred = selected) {', 'function controlExisting(preferred = selected) {\n  if(publishedControls45(preferred))return;')
    if filename == 'instruments.js':
        edit("choice('musical42', 'wave', 'Bayan · musical inputs', 'Direct pitch in Hz and independent expression.') +",
             """choice('drive45', 'engine', 'Modular ElectroBayan · driving', 'Copy the factory register and cabin patch. Share its pitch and expression sources.') +
      choice('musical42', 'wave', 'Modular ElectroBayan · musical', 'Two explicit reed registers with direct pitch and expression. Dry output.') +""")
        edit("choice('coupled', 'tune', 'ElectroBayan',", "choice('coupled', 'tune', 'Legacy ElectroBayan · coupled',")
        edit("choice('bayan', 'wave', 'Bayan',", "choice('bayan', 'wave', 'Bayan · simple sampler',")
        edit("    if (id === 'musical42')", """    if(id==='drive45'){
      const owners=(g.groups||[]).filter(a=>a.members.some(id=>by(id)?.k==='reedSample')&&a.members.some(id=>by(id)?.k==='cabin'));
      const a=owners.find(a=>a.id===selected||a.members.includes(selected))||owners[0];
      if(!a){warn('Open the original VW drive before adding a driving copy.');return;}
      closeModal();duplicate42(a,true);return;
    }
    if (id === 'musical42')""")
    if filename == 'ui.js':
        edit("panel.hidden = active44() || zoom >= 0.84", "panel.hidden = pending || active44() || ((!(g.groups||[]).length&&visibleNodes().length<=12)&&zoom>=.30) || zoom >= 0.84")
        edit("active44()?.03:.84", "active44() ? .03 : (!(g.groups||[]).length&&visibleNodes().length<=12) ? .30 : .84")
    if filename == 'app.js':
        start = source.index('function placeControl(')
        end = source.index('function branchBuilder(', start)
        source = source[:start]+"""function placeControl(n, x, y) {
  const occupied = [...g.nodes, ...(g.groups || [])].filter(a=>a!==n);
  const height = a => a.k ? cardHeight42(a) : 150;
  const offsets = [0, -1, 1, -2, 2, -3, 3];
  for (const row of offsets) for (const col of offsets) {
    const nx = x + col*224, ny = y + row*180;
    if (occupied.some(a=>Math.abs(a.x-nx)<192&&ny<a.y+height(a)+18&&ny+height(n)+18>a.y)) continue;
    n.x=nx;n.y=ny;return;
  }
  n.x=x;n.y=Math.max(y,...occupied.map(a=>a.y+height(a)+24));
}
"""+source[end:]
    if filename == 'cockpit.js':
        edit('Click an ElectroBayan name and choose Control existing → Road speed. Add a second voice or keep RPM and add a pitch offset.',
             'Use Instruments → Modular ElectroBayan · driving. Select an instance and choose Build → Control existing. Map Road speed to its published Transpose input to keep RPM on Pitch.')
    if filename == 'instruments.js':
        edit('  for (const n of nodes) (layers[depth.get(n.id) || 0] ??= []).push(n);', """  if(!g.links.some(l=>xs.has(viewId(l.a))&&xs.has(viewId(l.b)))){
    nodes.forEach((n,i)=>{n.x=i%3*226;n.y=1000+Math.floor(i/3)*280;});
    return;
  }
  for (const n of nodes) (layers[depth.get(n.id) || 0] ??= []).push(n);""")
    if filename == 'diagnostics.js':
        source=(HERE/'resources45.js').read_text()+'\n'+source
        start=source.index('  const banks = G.nodes',source.index('function projectDependencies'))
        end=source.index('  return messages.map',start)
        source=source[:start]+"""  const resources=missingResources45(G).filter(label=>!ref||!label.startsWith(ref.name+' · '));
  if(resources.length)messages.push(resources.length+' missing '+(resources.length===1?'bank':'banks')+' · '+resources.join(', ')+'. Relink in Library.');
"""+source[end:]
    if filename == 'library-ui.js':
        start=source.index('  const missingBanks = [')
        end=source.index('  const scale =',start)
        source=source[:start]+"  const missingResources=missingResources45(g);\n"+source[end:]
    if filename in ('index.tpl','app.js','cockpit.js'):
        source = source.replace('M4.4','M4.5')
    return source
