// Stage 07 encapsulates the canvas in an IIFE. Keep integration seams explicit,
// fail on drift, and let its own validation and history handle the edit.
window.transformEditor = function transformEditor(html, blipSource) {
  function insert(anchor, replacement) {
    if (html.split(anchor).length !== 2) throw Error('Unexpected editor revision at ' + anchor);
    html = html.replace(anchor, () => replacement);
  }

  // WIRE19's inspector originally traversed just its local routes. Include
  // outgoing Studio consumers, without treating them as WIRE19 scalar probes.
  insert(
    'const outgoing=new Map();\n for(const route of WIRE19.routes){\n  if(!outgoing.has(route.source))outgoing.set(route.source,[]);',
    'const outgoing=new Map();\n for(const route of studioRoutes()){\n  if(!outgoing.has(route.source))outgoing.set(route.source,[]);'
  );
  insert(
    "ui.dependencyMeters.push([reading,()=>wireLinkState(link)+' · '+wireInspectValue(link[next])]);",
    `if(link.type){
     reading.textContent=link.muted?'Muted':link.type+' · instrument';
    }else ui.dependencyMeters.push([reading,()=>wireLinkState(link)+' · '+wireInspectValue(link[next])]);`
  );
  insert(
    'const candidates=new Map();',
    `const candidates=new Map();
  window.stage8Canvas={
    ui, wireKinds, wireSignals, wire:WIRE19, studio:()=>studio, wirePorts, wireQuantity, wireLabel, wireRead,
    wireStatus, wireExportGraph, wirePrepareGraph, wireApply, wireStockScope, wireNewNodeId, wireNodeConfig,
    histCommit, studioRoutes, selectRoute, pickOperand, cancel, select, arm, openAdd, closeAdd,
    show:id=>cards.get(id)?.card.scrollIntoView({block:'nearest',inline:'nearest'}),
    rawError(source,target,key) {
      if(studio.isCustom(source,target))return studio.portError(source,target,key);
      try {wirePrepareGraph(connection(source,target,key));return '';}
      catch(error){return error.message;}
    }
  };`
  );
  insert(
    'function connectionError(id,key){',
    `function connectionError(id,key){
    const reason=baseConnectionError(id,key);
    return reason && armed && !reconnecting && window.ApexAuthor
      ? window.ApexAuthor.diagnose(armed,id,key,reason).reason : reason;
  }
  function baseConnectionError(id,key){`
  );
  insert(
    'if(studio?.isCustom(armed,id)){\n   try{selectRoute',
    `if(window.ApexAuthor?.offer(armed,id,key,baseConnectionError(id,key)))return;
  if(studio?.isCustom(armed,id)){
   try{selectRoute`
  );
  insert(
    "const error=target?connectionError(target,key):'Drag to an input socket.';",
    `if(!target&&!inline&&window.ApexAuthor&&board.contains(document.elementFromPoint(e.clientX,e.clientY))){
     cancel();window.ApexAuthor.open(id);return;
    }
    const error=target?connectionError(target,key):'Drag to an input socket.';`
  );
  insert(
    'button.dataset.port=port.key;',
    `button.dataset.port=port.key;
   button.addEventListener('pointerdown',e=>{
    if(e.button===0&&!armed&&!reconnecting&&!reconnectDrag&&!gesture&&!boxReady)
     window.ApexAuthor?.reverse(e,button,id,port.key);
   });`
  );
  insert('const choices=[\n   ...[...wireKinds]', 'let choices=[\n   ...[...wireKinds]');
  insert(
    "].filter(item=>(item.label+' '+item.type).toLowerCase().includes(query));",
    `];
  if(window.ApexAuthor)choices=window.ApexAuthor.catalog(choices);
  choices=choices.filter(item=>(item.label+' '+item.type+' '+(item.alias??'')).toLowerCase().includes(query));`
  );
  insert(
    "group.label=type.replace('Studio ','');",
    "group.label=window.ApexAuthor?.family(type)??type.replace('Studio ','');"
  );
  insert(
    "const [type,id]=addResults.value.split(':');",
    `const [type,id]=addResults.value.split(':');
  if(type==='Instrument math'){window.ApexAuthor.addMath(id);closeAdd();return;}`
  );
  insert(
    'function describe(button,id,port=null){',
    `function describe(button,id,port=null){
   describeOriginal(button,id,port);
   if(button.dataset.jack)window.ApexAuthor?.decorate(button,id,port);
 }
 function describeOriginal(button,id,port=null){`
  );
  // Collections have no motion sampler. Keep their cables visible and directed
  // without asking Stage 06 for an undefined collection animation shape.
  insert(
    'flow.geometry({route:r,line,focused:',
    `if(type==='collection'){
     line.setAttribute('stroke','#ffe296');
     line.setAttribute('marker-end','url(#wireCanvasArrow1)');
   }else flow.geometry({route:r,line,focused:`
  );
  const studioTag = '<script src="../../../apex-composition-lab/stage-07/studio.js?v=7.7"></script>';
  insert(studioTag, '<script>(' + explainLimits.toString() + ')();</script>' + studioTag);
  if (blipSource) {
    const key = 'apex.phase4.blipGraph.v1';
    if (!blipSource.includes(key)) throw Error('Blip editor source is unavailable');
    insert(
      '<script src="../../../apex-composition-lab/stage-07/blip-editor.js?v=7.7"></script>',
      '<script>(' +
        contextualThreshold.toString() +
        ')();\n' +
        blipSource.replace(key, 'apex.stage08.blipGraph.v1') +
        '</script>'
    );
  }
  return html;
};

// Runs inside the native document before Studio captures the model compiler.
function explainLimits() {
  const model = window.ApexStudioModel,
    compile = model.compile;
  model.compile = (raw, exists) => {
    if (raw?.nodes?.length > 48 || raw?.links?.length > 120) {
      throw Error(
        'Instrument capacity reached · ' +
          raw.nodes.length +
          '/48 nodes · ' +
          raw.links.length +
          '/120 cables. Group members count individually. Remove unused components first.'
      );
    }
    return compile(raw, exists);
  };
}

// Stage 07 compiles an event plan with shared parameter records. Keep the same
// capture, detector and playback. Only evaluate optional threshold modulation
// on a derivative event, restoring the serialized base even when dispatch fails.
function contextualThreshold() {
  const api = window.ApexBlip,
    ops = window.ApexOperations;
  const compile = api.compile;
  const rpmKey = 'RPM weight per 10,000 RPM',
    clutchKey = 'Subtract clutch weight';
  Object.assign(api.config.threshold, { [rpmKey]: [-200, 200, 0], [clutchKey]: [-200, 200, 0] });
  const rate = { unit: 'ratio/s' },
    plain = { unit: 'ratio', quantity: 'Proportion' };
  function fraction(unit, quantity, fromHigh) {
    return ops.compile({
      op: 'mapRange',
      ports: { a: { unit, quantity }, low: plain },
      defaults: { fromHigh }
    });
  }
  api.compile = (raw, temporal) => {
    const plan = compile(raw, temporal);
    const thresholds = plan.data.nodes.filter(
      (n) => n.kind === 'threshold' && (n.params[rpmKey] || n.params[clutchKey])
    );
    if (!thresholds.length) return plan;
    if (
      thresholds.some((n) => !plan.data.nodes.some((x) => x.id === n.links.value && x.kind === 'derivative'))
    )
      throw Error(
        'RPM and clutch weights require a Rate of change input. Use zero weights for a fixed threshold.'
      );
    const rpm = fraction('rpm', 'Rotational speed', 10000),
      clutch = fraction('ratio', 'Clutch engagement', 1);
    const product = ops.compile({ op: 'multiply', ports: { a: rate, b: plain } });
    const sum = ops.compile({ op: 'add', ports: { a: rate } }),
      difference = ops.compile({ op: 'subtract', ports: { a: rate } });
    const edits = thresholds.map(({ params }) => ({ params, base: params.threshold }));
    return {
      ...plan,
      step(event, bank, emit) {
        const state = event.state ?? {};
        const speed = rpm.evaluate({ a: state.rpm ?? 0 }),
          grip = clutch.evaluate({ a: state.clutch ?? 0 });
        try {
          for (const { params, base } of edits) {
            const extra = product.evaluate({ a: params[rpmKey], b: speed });
            const offset = product.evaluate({ a: params[clutchKey], b: grip });
            params.threshold = difference.evaluate({ a: sum.evaluate({ a: base, b: extra }), b: offset });
          }
          return plan.step(event, bank, emit);
        } finally {
          for (const { params, base } of edits) params.threshold = base;
        }
      }
    };
  };
}
