import { mount } from './host.js';
const $ = (id) => document.getElementById(id);
let timer;
function notify(message) {
  $('toast').textContent = String(message);
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 5200);
}
async function start() {
  const frame = $('engine'),
    win = await mount(frame),
    doc = win.document;
  const native = (id) => doc.getElementById(id);
  const api = win.ApexApplication,
    host = win.Desk,
    studio = win.ApexPersistence.studio;
  let current = '',
    browser,
    displays,
    camera;
  const panelState = win.stage8Canvas.ui;
  function blocked() {
    return Array.from(doc.querySelectorAll('dialog[open]')).some(
      (dialog) => dialog.id !== 'soundLibrary' && dialog.matches(':modal')
    );
  }
  function graphIdentity() {
    return JSON.stringify([studio.data().name, [...studio.nodes().keys()], studio.location()]);
  }
  function remember() {
    camera = {
      data: graphIdentity(),
      view: panelState.canvas.view(),
      scope: panelState.scope,
      route: panelState.routeId
    };
  }
  function restore() {
    if (camera?.data !== graphIdentity()) {
      requestAnimationFrame(() => {
        if (current === 'editor') native('wireFit').click();
      });
      return;
    }
    panelState.canvas.restoreView(camera.view);
    panelState.scope = camera.scope;
    panelState.routeId = camera.route;
    win.ApexPersistence.wireRender();
  }
  function navigate(page) {
    if (!['editor', 'classic', 'cockpit', 'library', 'instruments', 'mixer', 'analysis'].includes(page))
      return false;
    if (blocked() && page !== 'classic') {
      notify('Close the open dialog before changing workspace.');
      return false;
    }
    if (current === 'editor' && page !== 'editor' && panelState.dialog.open) remember();
    host.release();
    doc.documentElement.dataset.desk = page;
    native('wire19Title').textContent = page === 'editor' ? 'Instrument graph' : 'Spectral & Musical Studio';
    if (page !== 'classic') {
      if (native('soundLibrary').open) native('soundClose').click();
      if (page !== 'editor' && native('wire19Panel').open) native('wire19Panel').close();
    }
    frame.inert = !['classic', 'editor'].includes(page);
    for (const panel of document.querySelectorAll('main>section')) panel.hidden = panel.id !== page;
    for (const tab of document.querySelectorAll('body>nav button')) {
      if (tab.dataset.page === page) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
    current = page;
    document.body.dataset.workspace = page;
    if (
      page === 'editor' &&
      (!native('wire19Panel').open || native('wire19Panel').dataset.view !== 'patch')
    ) {
      const result = api.navigation.open('studio');
      if (!native('wire19Panel').open) {
        notify(result.reason);
        return navigate('classic');
      }
      restore();
    }
    displays?.show(page);
    return true;
  }
  native('wire19Panel').addEventListener('close', () => {
    if (current === 'editor' && !native('wire19Panel').open) navigate('cockpit');
  });
  document.addEventListener('click', (event) => {
    const page = event.target.closest('[data-page]')?.dataset.page;
    if (page) navigate(page);
  });
  const context = { win, api, native, studio, host, navigate, notify, $, page: () => current };
  function panel(html) {
    $('copy').innerHTML = html;
    $('info').showModal();
  }
  function classic(id) {
    navigate('classic');
    native(id).click();
  }
  // Cancelling Finder returns to the same workspace. A native Locate action
  // can instead move focus to a target in Classic or the canvas.
  let returnTo = '';
  doc.addEventListener('apex:finder', (event) => {
    if (['locate', 'inspect', 'execute'].includes(event.detail.action)) returnTo = '';
  });
  native('apexFinder').addEventListener('close', () => {
    if (returnTo && !native('apexFinder').open) {
      const previous = returnTo;
      returnTo = '';
      navigate(previous);
      $('finder').focus();
    }
  });
  $('finder').onclick = () => {
    const previous = current;
    if (blocked() || native('soundLibrary').open) {
      notify('Close the open dialog to search.');
      return;
    }
    navigate('classic');
    if (api.search.open('')) returnTo = previous;
  };
  $('help').onclick = () => {
    panel(
      '<h1>Playing APEX</h1><p>Start the demo engine or choose a recording in Library. Hold W to rev, A for clutch and S to brake. Use N for neutral, 1–6 to shift, Q and E to step gears.</p><p>Open Instruments for editable examples and tunings. Audition plays the current graph. Use Mixer to see who controls a value and pin it to Cockpit.</p><button id="guide" class="primary">Guided constructions</button><p>Use Classic for the full vehicle, spatial, MIDI, sampler, recorded blip and advanced spectral controls. Your session stays live.</p><a href="../stage-08-consolidation/" target="_blank">Migration guide and verification ↗</a>'
    );
    $('guide').onclick = () => {
      $('info').close();
      browser.guide();
    };
  };
  $('settings').onclick = () => {
    panel(
      '<h1>Settings</h1><p>Review local control preferences, or adjust vehicle and sound settings in Classic.</p><button id="workflow">Workflow preferences</button> <button id="advanced">Classic settings</button>'
    );
    $('workflow').onclick = () => {
      $('info').close();
      classic('phase4Workflow');
    };
    $('advanced').onclick = () => {
      $('info').close();
      navigate('classic');
    };
  };
  $('undo').onclick = () => host.history(-1);
  $('redo').onclick = () => host.history(1);
  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return;
    if (e.code === 'KeyK') {
      e.preventDefault();
      $('finder').click();
    }
    if (e.code === 'KeyZ' && !blocked() && !e.target.closest('input,textarea,[contenteditable]')) {
      e.preventDefault();
      host.history(e.shiftKey ? 1 : -1);
    }
  });
  const refresh = () => {
    const s = api.session.snapshot(),
      names = browser?.current();
    $('project').textContent = names?.project || 'Untitled project';
    $('sound').textContent = $('active').textContent =
      names?.instrument || api.session.getActiveInstrument() || 'Untitled instrument';
    $('audio').textContent = s.audioContext === 'running' ? '● Audio live' : 'Enable audio';
    $('ready').textContent = host.ready() ? 'Engine source loaded' : 'Engine WAV missing';
    const [undo, redo] = host.undoState();
    const locked = blocked();
    $('undo').disabled = locked || !undo;
    $('redo').disabled = locked || !redo;
    for (const id of ['save', 'open', 'project']) $(id).disabled = locked;
    $('path').textContent =
      Math.round(s.rpm) +
      ' RPM   ·   ' +
      (s.gear || 'N') +
      '   ·   ' +
      studio.data().nodes.length +
      '/48 nodes   ·   ' +
      studio.data().links.length +
      '/120 links (Studio)';
  };
  $('audio').onclick = () => native('studioAudio').click();
  $('hear').onclick = () => native('acHear').click();
  $('silence').onclick = () => native('studioSilence').click();
  $('power').onclick = () => {
    const button = native(host.ready() ? 'powerBtn' : 'studioDrive');
    if (button.disabled) {
      notify('The engine source is still loading.');
      return;
    }
    button.click();
  };
  displays = (await import('./desk.js')).install(context);
  browser = (await import('./instruments/index.js')).init({ ...context, root: $('instruments') });
  navigate('cockpit');
  $('loading').hidden = true;
  setInterval(refresh, 450);
  refresh();
  const params = new URLSearchParams(location.search);
  const page = params.get('view');
  if (page) navigate(page);
  window.stage08 = { ...context };

  doc.addEventListener('apex:example', (event) => {
    if (navigate('instruments')) browser.browse(event.detail);
  });
  $('project').onclick = $('open').onclick = () => browser.open();
  $('save').onclick = () => browser.save();
  if (params.has('instrument')) {
    try {
      await browser.launch(params.get('instrument'));
    } catch (error) {
      navigate('instruments');
      notify(error.message);
    }
  }
  if (win.ApexPersistence.apexSession.waiting) {
    const resume = () => {
      panel(
        '<h1>Previous session</h1><p>Restore the last Stage 08 patch and settings? Local recordings require reconnection.</p><button id="restore">Restore session</button> <button id="fresh">Start fresh</button>'
      );
      const buttons = native('apexSessionBanner').querySelectorAll('button');
      ['restore', 'fresh'].forEach(
        (id, i) =>
          ($(id).onclick = () => {
            buttons[i].click();
            $('info').close();
            const waiting = win.ApexPersistence.apexSession.waiting;
            $('recover').hidden = !waiting;
            notify(
              waiting
                ? native('apexSessionMessage').textContent
                : i
                  ? 'Started fresh'
                  : 'Session restored. Reconnect recordings in Library.'
            );
          })
      );
    };
    $('recover').hidden = false;
    $('recover').onclick = resume;
    if (!params.has('instrument')) resume();
  }
}
start().catch((error) => {
  console.error(error);
  $('loading').hidden = false;
  $('loading').textContent = error.message;
});
