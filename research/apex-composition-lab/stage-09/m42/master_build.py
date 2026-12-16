"""Checked M4.3 integration into the isolated Stage 09 player."""
from pathlib import Path

def adapt_master(filename, source):
    def edit(old, new):
        nonlocal source
        if source.count(old)!=1:
            raise ValueError(f'{filename} master hook drift: {old[:90]}')
        source=source.replace(old,new)

    if filename=='sample-library.js':
        edit("const id = await identity('left', [source.id]);",
             "const id = await identity(task.master43 ? 'master-left' : 'left', [source.id]);")
        edit("    const { buffer } = ebMakeLoop(raw, def);", """    const loop = ebMakeLoop(raw, def), buffer=loop.buffer;
    let prepared = null;
    if (task.master43) {
      const {pcm}=await audioWork({kind:'left',root:def.f,pcm:loop.source,sr:ctx.sampleRate,
        seed:(driveSeed+Math.imul(bank.entries.length+1,2654435761))>>>0},task);
      prepared=ctx.createBuffer(1,pcm.length,ctx.sampleRate);
      prepared.copyToChannel(pcm,0);
      bank.bytes+=bytesOf(prepared);
    }""")
        edit("      source: 'Production tonal group',", "      source: 'Production tonal group', texture: prepared,")
        edit("  return installBank(bank);\n}\nasync function rightBank","  return finishMasterBank43(bank,task);\n}\nasync function rightBank")
        edit("const bytes = bytesOf(raw) + bytesOf(prepared);\n      if (libraryBytes() + bank.bytes + bytes > libraryBudget) throw Error('Library memory limit reached.');",
             "const bytes = bytesOf(raw) + bytesOf(prepared);\n      if (libraryBytes() + bank.bytes + bytes > (task.master43 ? 384*1048576 : libraryBudget)) throw Error('Library memory limit reached.');")
        edit("      const shared = [...libraryBanks.values()]",
             "      if (task.master43) await wavMaster43(loop,n.loop_frames);\n      const shared = [...libraryBanks.values()]")
        edit("  return installBank(bank);\n}\nconst isBank","  return finishMasterBank43(bank,task);\n}\nconst isBank")
    if filename=='library-ui.js':
        edit("async function scanLibrary(files, type) {","async function scanLibrary(files, type) {\n  if(type==='master') return scanMaster43(files);")
        edit("if (m) m.p.source = record.ref;","if (m) { m.p.source=record.ref; m.p.dg=!!masterPack43(record.ref)?.anchors.length; pin43(m); }")
        edit("  show(mode === 'choose' ? 'Choose bank' : 'Library', html);",
             "  show(mode === 'choose' ? 'Choose bank' : 'Library', (libraryTask ? '' : masterSummary43())+html);\n  bindMaster43();")
        edit("'Extracted APEX library, including subfolders'","'Apply the VW and both Bayan hands from one folder'")
    if filename=='r4.js':
        edit("""    const b = await decodeTake(a.index);
    anchors.push(coherentGrid(a, b.getChannelData(0), ctx.sampleRate));""","""    const {index,...meta}=a;
    const b=await decodeDG43(pack,index);
    anchors.push(coherentGrid(meta,b.getChannelData(0),ctx.sampleRate));""")
        edit('(await decodeTake(index)).getChannelData(0)','(await decodeDG43(pack,index)).getChannelData(0)')
        edit("""  const url = URL.createObjectURL(new Blob([assets.renderer], { type: 'text/javascript' }));
  try {
    await ctx.audioWorklet.addModule(url);
  } finally {
    URL.revokeObjectURL(url);
  }""", """  if (!port.loadedWorklet43) {
    const url = location.protocol === 'file:' ? 'data:text/javascript;charset=utf-8,'+encodeURIComponent(assets.renderer) :
      URL.createObjectURL(new Blob([assets.renderer], { type: 'text/javascript' }));
    try {
      await ctx.audioWorklet.addModule(url);
      port.loadedWorklet43=true;
    } finally { if(url.startsWith('blob:')) URL.revokeObjectURL(url); }
  }""")
        edit("  await new Promise((resolve, reject) => {", """  node.connect(gate).connect(port.loop);
  try {
  await new Promise((resolve, reject) => {""")
        edit("  node.connect(gate).connect(port.loop);\n  return {", """  } catch(error) {
    node.disconnect();gate.disconnect();node.port.close();node.onprocessorerror=null;
    throw error;
  }
  return {""")
        edit("  return {\n    ready:","""  return {
    dispose43() {
      gate.disconnect(); node.disconnect(); node.port.close();
      node.onprocessorerror=null;
    },
    ready:""")
    if filename=='graph.js':
        edit("function replaceGraph(G) {", "function replaceGraph(G) {\n  followGraph43(G);")
        edit("    fn();\n    if (first('motor'))", """    fn();
    const oldIds=new Set(prev.g.nodes.map(n=>n.id));
    for(const n of g.nodes)if(!oldIds.has(n.id))followNode43(n);
    if (first('motor'))""")
    if filename=='vehicle.js':
        edit("change(() => (n.p.source = ref));","change(() => {n.p.source=ref;n.p.dg=false;pin43(n);});")
        edit("""    const dg = !!(drivePack && m?.p.dg && choiceSource().digest === drivePack.digest && !mediaError);
    const split = g.driveEdition === 4;
    await api.configure(
      split,
      dg,
      !!m?.p.extended,
      dg ? (key) => takeBytes(key === 'shift' ? drivePack.shift : drivePack.extended[key]) : null
    );
    if (dg && !port.dg) {
      busy = 'Preparing D/G…';
      port.dg = await loadDG(drivePack, port);
    }""","""    const pack=masterPack43(original), key=wantedKey43();
    const dg=!!(pack?.anchors.length && m?.p.dg && !mediaError);
    const split=g.driveEdition===4;
    const revision=pack?.revision || pack?.identity;
    const hasExtras=!!(!mediaError && pack && (pack.extras || pack===drivePack));
    const extras=hasExtras && (!port.prepared || port.extrasKey43!==revision)
      ? Object.fromEntries(await Promise.all(['shift','1.5','2','2.5'].map(async name=>
        [name,await take43(pack,pack.extras ? pack.extras[name] : name==='shift'?pack.shift:pack.extended[name])])))
      : null;
    if (ticket!==attempt) return;
    if ((!hasExtras || port.extrasKey43!==revision) && port.prepared) await api.configure(split,false,false,null);
    if (port.dg && port.dgKey43!==revision) retireDG43(port);
    await api.configure(split,dg,!!m?.p.extended && hasExtras,hasExtras ? name=>extras?.[name] : null);
    port.extrasKey43=hasExtras?revision:null;
    if (dg && !port.dg) {
      busy='Preparing D/G…';port.dg=await loadDG(pack,port);port.dgKey43=revision;
    }
    activeEngine43={key,ref:original};""")
    if filename=='cockpit.js':
        edit("if (live() && !sameSource(renderingRef, m.p.source))", "if (pendingEngine43() || live() && !sameSource(renderingRef, m.p.source))")
    if filename=='audio.js':
        edit("sameSource(renderingRef, p.source)","(sameSource(renderingRef, p.source) || pendingEngine43() && !!renderingRef)")
    if filename=='drive.js':
        edit("  if (!drivePack || reedSets.has(drivePack.identity)) return;",
             "  if (!drivePack || reedSets.has(drivePack.identity) || !g.nodes.some(n => hand43(n) && n.p.collection===drivePack.identity)) return;")
        edit('buffer: e.sustain.buffer,','buffer: e.texture || e.sustain.buffer,')
        edit('end: e.sustain.end','end: e.texture?.duration || e.sustain.end')
        edit("change(() => (n.p.collection = e.target.value));",
             "change(() => {if(e.target.value==='follow43'){n.p.masterPolicy='follow';followNode43(n);}else{n.p.collection=e.target.value;pin43(n);}});")
        edit("n.p.dg && n.p.source.digest === drivePack?.digest && drivePack","n.p.dg && masterPack43(n.p.source)?.anchors.length")
        edit("return n.p.source.name + ' · ' + mode;", """return (live() && renderingRef ? renderingRef.name : n.p.source.name) + ' · ' + mode +
      (pendingEngine43() ? ' · restart pending' : '');""")
        edit("return dropdown('bank' + n.id, 'Sustain bank', choices, n.p.collection);",
             "return dropdown('bank' + n.id, 'Sustain bank', {follow43:'Follow master',...choices}, n.p.masterPolicy==='follow'?'follow43':n.p.collection);")
        edit("      g = drive42();", "      g = drive42(); followGraph43(g);")
    if filename=='composition.js':
        edit("      selected = containerOf(c.id)?.id || c.id;","      followGraph43(g);\n      selected = containerOf(c.id)?.id || c.id;")
    if filename=='app.js':
        source=(Path(__file__).with_name('master.js').read_text()+'\n'+source)
        edit("change(() => {g = d; selected = d.groups?.[0]?.id || d.nodes[0].id;}, true);",
             "change(() => {g = d; followGraph43(g); selected = d.groups?.[0]?.id || d.nodes[0].id;}, true);")
        edit("    reedSet: assets.private ? 'recorded' : 'generated',",
             "    reedSet: assets.private || g.nodes.some(n=>hand43(n)&&n.p.collection!=='generated') ? 'recorded' : 'generated',")
    if filename in ('index.tpl','app.js','cockpit.js'):
        source=source.replace('M4.2.1','M4.3').replace('M4.3 Prototype','M4.3 · Master folder').replace('M4.3 prototype','M4.3 · Master folder')
    return source
