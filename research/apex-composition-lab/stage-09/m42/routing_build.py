"""Routing is integrated into the M4.3 player only."""
from pathlib import Path

HERE = Path(__file__).parent


def adapt_routing(filename, source):
    def edit(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'{filename} routing anchor changed: {old[:90]}')
        source = source.replace(old, new)

    if filename == 'index.tpl':
        edit('<button id="layout" title=', '''<button id="routingOptions431" title="Cable routing preferences">Routing · Live</button>
<button id="recalc431" title="Recalculate unlocked cables" aria-label="Recalculate unlocked cables">Recalculate</button>
<button id="layoutLock431" aria-pressed="false" title="Protect graph layout while playing">Layout Lock</button>
<button id="acceptRoutePlacement431" hidden>Use suggested position</button><div id="routeMenu431" role="dialog" aria-label="Cable routing preferences" hidden></div>
<button id="layout" title=''')
    if filename == 'style.css':
        source += '\n' + (HERE / 'routing.css').read_text()
    if filename == 'graph.js':
        edit('  validateInterface42(G, index, fail);', '  validateInterface42(G, index, fail);\n  validateRouting431(G,fail);')
        edit('    fn();\n    const oldIds=', '''    fn();
    if(prev.g.routing?.layout && layoutFingerprint431(prev.g)!==layoutFingerprint431(g))
      throw Error('Layout is locked. Unlock it to move, arrange, or edit connections.');
    pruneRouting431(g);
    const oldIds=''')
        edit('  installGraph(compile(g), previous, true);', """  if(signalFingerprint431(g)===signalFingerprint431(previous)){
    const selectedCable=wireSel&&routingKey431(wireSel);
    wireSel=g.links.find(l=>routingKey431(l)===selectedCable)||null;
    drawGraph();artwork();inspect();buttons();
  } else installGraph(compile(g), previous, true);""")
        edit('function replaceGraph(G) {\n  followGraph43', 'function replaceGraph(G) {\n  routingViews431.clear();\n  clearPlacement431();\n  followGraph43')
    if filename == 'instruments.js':
        edit('    arrange(d);','    if(!d.links.some(l=>l.visual))arrange(d);')
        edit('    for (const l of d.links) if (l.b !== final.id) g.links.push(link(ids.get(l.a), ids.get(l.b), l.i, sourcePort(l)));',
             '    const addedLinks=new Map();\n    for (const l of d.links) if (l.b !== final.id) {\n      const next=link(ids.get(l.a),ids.get(l.b),l.i,sourcePort(l));\n      g.links.push(next);addedLinks.set(l,next);\n    }')
        edit('    for (const a of d.groups || []) {\n      const group = {',
             '    const groupIds=new Map();\n    for (const a of d.groups || []) {\n      const group = {')
        edit('      slots.push(group);\n    }','      slots.push(group);groupIds.set(a.id,group.id);\n    }\n    for(const [l,next] of addedLinks)copyGroupRoutes431(l,next,groupIds);')
    if filename == 'audio.js':
        edit("    g.links.filter((l) => ins(by(l.b))[l.i] === 'Audio')",
             "    g.links.filter((l) => ins(by(l.b))[l.i] === 'Audio').map(routingKey431)")
    if filename == 'inspector.js':
        edit('  el.innerHTML = h;', '  if(l)h+=routeInspector431(l);\n  el.innerHTML = h;')
    if filename == 'ui.js':
        edit("if ($('starter')) $('starter').onclick = () => addNode('osc');\n  drawLines();",
             "if ($('starter')) $('starter').onclick = () => addNode('osc');\n  updateRouting431({measure:true});")
        begin = source.index('function drawLines()')
        end = source.index('function transform()', begin)
        source = source[:begin] + 'function drawLines(){traceRouting431();}\n' + source[end:]
        edit("  if (l != null) {\n    let w = g.links[+l];\n    select(w.a, w);\n    return;\n  }",
             "  if(startRoutePointer431(e,l))return;\n  if(b&&routing431().layout){cancelLink();return;}\n  clearPlacement431();")
        edit('  if (item) select(item.id);\n  drag = {',
             '  if (item) select(item.id);\n  if(item&&routing431().layout)return;\n  drag = {')
        edit('viewport.ondblclick = (e) => {','viewport.ondblclick = (e) => {\n  if(doubleRoutePointer431(e))return;')
        edit("document.addEventListener('pointermove', (e) => {", "document.addEventListener('pointermove', (e) => {\n  if(moveRoutePointer431(e))return;")
        edit('    d.item.x = d.x + x / zoom;', '    if(!d.moved431&&Math.hypot(x,y)<3)return;\n    d.moved431=true;\n    d.item.x = d.x + x / zoom;')
        edit('    moveCables(d.item.id);','    moving431(d,e);')
        edit('function endDrag(e) {','function endDrag(e) {\n  if(finishRoutePointer431(e))return;')
        edit('  } else if (d.item) push(d.before);','  } else if (d.item) {endNodeRouting431(d,e);push(d.before);}')
        edit("document.addEventListener('pointercancel', () => {\n  drag = null;", "document.addEventListener('pointercancel', () => {\n  cancelRoutingDrag431();\n  drag = null;")
    if filename == 'cockpit.js':
        edit("      section('Recordings & projects') +",
             "      section('Cable routing') +\n"
             "      '<p>Routing selects Adaptive or Technical appearance and Live, On release or Frozen computation. "
             "Drag a cable or double-click it to set a waypoint. Double-click a waypoint to remove it. Select a cable to lock "
             "or recalculate its route. Layout Lock protects the arrangement while you play. Save downloads the layout and its routing.</p>' +\n"
             "      section('Recordings & projects') +")
    if filename == 'app.js':
        source = '\n'.join((HERE / x).read_text() for x in ('router431.js','routing_ui.js')) + '\n' + source
        edit('replaceGraph(initial);','initializeRouting431();\nreplaceGraph(initial);')
    if filename in ('index.tpl','app.js','cockpit.js'):
        source = source.replace('M4.3', 'M4.3.1')
    return source
