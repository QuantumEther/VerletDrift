"""Checked Stage 09 group presentation hooks."""
from pathlib import Path

HERE = Path(__file__).parent

def adapt_groups(filename, source):
    def edit(old,new):
        nonlocal source
        if source.count(old)!=1:
            raise ValueError(f'{filename} group anchor changed: {old}')
        source=source.replace(old,new)
    if filename=='style.css':
        source+='\n'+(HERE/'groups44.css').read_text()
    if filename=='ui.js':
        edit("function drawGraph() {\n  $('nodes').innerHTML = visibleNodes()", "function cards44(items) {\n  return items")
        edit("  $('empty').innerHTML = g.nodes.length", """}
function drawGraph(){
  $('nodes').innerHTML=cards44(visibleNodes());
  render44();
  $('empty').innerHTML = g.nodes.length""")
        edit("function fitGraph() {","function fitGraph() {\n  if(active44())return fit44();")
        edit('panel.hidden = zoom >= 0.84', 'panel.hidden = active44() || zoom >= 0.84')
        edit('0.0018), 0.84, 2','0.0018), active44()?.03:.84, 2')
        edit('    pending = { id, port };', "    pending = { id, port, scope:el.closest('.sheet44')?.dataset.scope44 || room || '' };")
        edit('      q = coord(pending.id, pending.port);', '''      scene=scenes44.get(pending.scope||''),
      socket=scene&&terminal431(routeState431(scene.id),JSON.stringify([pending.id,pending.port])),
      q=socket?[socket[0]+scene.dx,socket[1]+scene.dy]:coord(pending.id,pending.port);''')
        edit('function select(id, w = null) {','function select(id, w = null) {\n  endTrace44();')
        edit('  ox = viewport.clientWidth / 2 - (n.x + 84);',"""  const scene=scenes44.get(inner44(id)),position=scene?.positions.get(id)||n;
  ox = viewport.clientWidth / 2 - (position.x + (scene?.dx||0) + 84);""")
        edit("    (n.y + (document.querySelector", "    (position.y + (scene?.dy||0) + (document.querySelector")
        edit("  updateInspector();", "  paint44();\n  if(!trace44)updateInspector();")
        edit("  if(doubleRoutePointer431(e))return;", """  if(e.target.closest('[data-toggle44],[data-enter44],[data-fit44],[data-add44]'))return;
  if(doubleRoutePointer431(e))return;""")
    if filename=='inspector.js':
        edit('function remove() {','function remove() {\n  if(trace44||routing431().layout)return;')
        edit('  if(l)h+=routeInspector431(l);','  if(l)h=cableChoice44(l)+h+routeInspector431(l);')
    if filename=='graph.js':
        edit('  const prior = plan;', '  endTrace44();\n  const prior = plan;')
        edit('  routingViews431.clear();','  reset44();\n  routingViews431.clear();')
        edit('  if (!room && containerOf(selected))', '  if (!room && !inner44(selected) && containerOf(selected))')
    if filename=='instruments.js':
        edit("  $('enterGroup').onclick = () => enterGroup(a.id);", '''  $('enterGroup').insertAdjacentHTML('afterend',traceChoices44(a));
  $('enterGroup').onclick = () => enterGroup(a.id);''')
        edit('    ids.add(a.id);', '''    if(a.panels44){
      for(const pos of Object.values(a.panels44))
        if(!pos||![pos.x,pos.y].every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))throw Error('Invalid group interface position.');
    }
    ids.add(a.id);''')
        edit('  rootView = { ox, oy, zoom, selected: id };','  clearPlacement431();\n  rootView = { ox, oy, zoom, selected, full:document.body.classList.contains("full") };')
        edit('  render(true);\n}\nfunction home()', '''  drawGraph();artwork();inspect();
  if(cameras44.has(id))restore44(cameras44.get(id));else fit44();
  if(trace44)tracePort44(trace44);
}
function home()''')
        edit("  if (document.body.classList.contains('full')) actions.expand();\n  if (!room) return;", """  if (document.body.classList.contains('full')&&!rootView?.full) actions.expand();
  if (!room) return;
  cameras44.set(room,camera44());""")
        edit('  render(!view);','  clearPlacement431();\n  if(view&&viewBy(view.selected)&&(!containerOf(view.selected)||inner44(view.selected)))selected=view.selected;\n  drawGraph();artwork();inspect();\n  if(!view)fitGraph();\n  if(trace44)tracePort44(trace44);')
        edit("  if (room || assembly(id)) {","  if (room || containerOf(id) || assembly(id)) {")
    if filename=='app.js':
        source=(HERE/'groups44.js').read_text()+'\n'+source
        edit('initializeRouting431();','initializeRouting431();\nsetup44();')
        edit('    graph: g,','    graph: g,\n    presentation44:saveView44(),')
        edit('c.view.zoom < 0.16','c.view.zoom < 0.03')
        edit("  document.body.classList.toggle('fold', !!c.fold);","  loadView44(obj.presentation44);\n  document.body.classList.toggle('fold', !!c.fold);")
        edit("function palette(pin) {","function palette(pin,owner) {\n  adding44=owner||room||(pin&&inner44(pin.id));")
        edit("pin ? 'Connect a new node' : 'Add node',","(pin ? 'Connect a new node' : 'Add node')+(adding44?' · '+assembly(adding44).name:' · Patch'),")
        edit("      if (room && ['out', 'motor', ...pedals].includes(k))", "      if (adding44 && ['out', 'motor', ...pedals].includes(k))")
    if filename in ('index.tpl','app.js','cockpit.js'):
        source=source.replace('M4.3.1','M4.4').replace('M4.4 · Master folder','M4.4 · SmartCG-1')
    return source
