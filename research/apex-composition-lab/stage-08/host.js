import './editor-transform.js';

// Only Stage 08 uses these bindings. WIRE19, Studio and the vehicle retain their own state.
function exposeHost() {
  window.ApexPersistence = {
    studio,
    presetSnapshot,
    presetImport,
    presetApply,
    histCommit,
    wireRender,
    blipGraph,
    wireExportGraph,
    wirePrepareGraph,
    wireStockScope,
    apexSession
  };
  window.Desk = {
    audio: ensureAudio,
    context: () => AC,
    channels: () => new Map([...SPEC.nodes, ['mix', ANALYSER], ['studio', studioReturn]]),
    origin: () => blipOrigin,
    ready: () => !!raw,
    choose: (id) => soundActions.get(id)?.click(),
    gear: requestGear,
    history: histMove,
    undoState: () => [HIST.pos > 0 || HIST.timer !== null, HIST.pos < HIST.states.length - 1],
    owner: (id) => runtimeInspector.open(id),
    release() {
      keys.clear();
      pointerHeld = false;
      mouseThrottle = 0;
      brakeKeys = clutchKeys = brakeHeld = clutchHeld = false;
      throttleState();
      captureApexPedals();
    },
    pad(id, value) {
      if (id === 'throttle') {
        pointerHeld = value !== null;
        mouseThrottle = value ?? 0;
        throttleState();
      } else {
        if (id === 'brake') brakeHeld = value !== null;
        if (id === 'clutch') clutchHeld = value !== null;
        captureApexPedals();
      }
    },
    group(id, value) {
      const p = studio.groupControls().find((row) => row.id === id);
      if (!p) throw Error('This group changed. Select its control again.');
      const patch = structuredClone(studio.data());
      patch.nodes.find((n) => n.id === p.nodeId).params[p.parameter] = value;
      const next = studio.prepare(patch);
      histCommit();
      studio.restore(next);
      wireRender();
      histCommit();
    }
  };
}

export async function mount(frame) {
  const response = await fetch('../stage-07/index.html');
  if (!response.ok) throw Error('Stage 07 host is unavailable');
  const anchor = "if(new URLSearchParams(location.search).get('phase4')==='blip'){";
  const blip = await fetch('../stage-07/blip-editor.js');
  if (!blip.ok) throw Error('Blip editor is unavailable');
  const html = window.transformEditor(await response.text(), await blip.text());
  if (html.split(anchor).length !== 2) throw Error('Session adapter needs an updated host');
  const root = '../../../apex-composition-lab/stage-08/';
  const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
  frame.srcdoc = html
    .replace(/<base href="([^"]+)">/, (_, href) => '<base href="' + new URL(href, response.url).href + '">')
    .replace('APEX_STAGE_VII_STUDIO_SESSION', 'APEX_STAGE_VIII_STUDIO_SESSION')
    .replace(anchor, () => '(' + exposeHost.toString() + ')();\n' + anchor)
    .replace(
      /<\/body>\s*<\/html>\s*$/,
      '<link rel="stylesheet" href="' +
        root +
        'native.css"><link rel="stylesheet" href="' +
        root +
        'editor.css"><script src="' +
        root +
        'editor.js"></script></body></html>'
    );
  await loaded;
  const win = frame.contentWindow;
  if (!win.Desk || !win.ApexApplication)
    throw Error('Session could not initialize. Reload or open Stage 07.');
  win.document.getElementById('exploreApex').click();
  return win;
}
