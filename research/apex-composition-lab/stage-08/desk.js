import { dial, monitors } from './monitor.js';
function el(tag, text) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  return item;
}
function action(text, handler) {
  const button = el('button', text);
  button.onclick = handler;
  return button;
}
const fmt = (value) => (Number.isFinite(value) ? String(+value.toFixed(3)) : (value ?? '—'));

export function install(context) {
  const { $, native, api, studio, host, win, navigate, notify, page } = context;
  const monitor = monitors(context);
  const statusObserver = new MutationObserver(() => {
    const message = native('studioStatus').textContent;
    if (
      page() === 'cockpit' &&
      /unavailable|missing|failed|error|required|could not|must load|no sample/i.test(message)
    )
      notify(message);
  });
  statusObserver.observe(native('studioStatus'), { subtree: true, childList: true, characterData: true });
  const pins = new Set();
  try {
    const prefs = JSON.parse(localStorage.getItem('apex.phase4.workflow.v1'));
    const saved = localStorage.getItem('apex.08.pins');
    if (saved) {
      for (const id of JSON.parse(saved)) pins.add(id);
    } else {
      for (const [id, p] of Object.entries(prefs?.decisions ?? {}))
        if (p === 'Always visible on Main') pins.add(id);
    }
  } catch {}
  const send = (node, type) => node.dispatchEvent(new win.Event(type, { bubbles: true }));
  const click = (id) => () => native(id).click();
  const listen = native('acListen');
  for (const option of listen.options) $('listen').add(new Option(option.text, option.value));
  $('listen').onchange = () => {
    listen.value = $('listen').value;
    send(listen, 'change');
  };
  for (const gear of [-1, 0, 1, 2, 3, 4, 5, 6]) {
    const button = action(gear === -1 ? 'R' : gear || 'N', () => host.gear(gear));
    button.dataset.gear = gear;
    $('gears').append(button);
  }
  for (const pad of document.querySelectorAll('[data-pad]')) {
    pad.append(el('b', '0%'));
    const apply = (e) => {
      const rect = pad.getBoundingClientRect();
      host.pad(pad.dataset.pad, Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
    };
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      apply(e);
    };
    pad.onpointermove = (e) => {
      if (pad.hasPointerCapture(e.pointerId)) apply(e);
    };
    pad.onlostpointercapture = () => host.pad(pad.dataset.pad, null);
    pad.onkeydown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') host.pad(pad.dataset.pad, 1);
    };
    pad.onkeyup = () => host.pad(pad.dataset.pad, null);
  }
  const driveKeys = /^(Key[WASQEDN]|Digit[1-7]|ArrowUp|ArrowDown)$/;
  const pressed = new Set();
  function key(e) {
    if (!driveKeys.test(e.code)) return;
    if (e.type === 'keydown') {
      if (
        page() !== 'cockpit' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open]')
      )
        return;
      pressed.add(e.code);
    } else if (!pressed.delete(e.code)) return;
    e.preventDefault();
    win.dispatchEvent(new win.KeyboardEvent(e.type, { code: e.code, key: e.key, repeat: e.repeat }));
  }
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  window.addEventListener('blur', () => {
    pressed.clear();
    host.release();
  });

  function inspect(id) {
    navigate('classic');
    host.owner(id);
  }
  function control(id, name, main = false) {
    const p = api.parameters.inspect(id),
      source = native(id);
    if (!p || !source || !['range', 'number'].includes(source.type)) return null;
    const row = el('div');
    row.className = 'control';
    row.dataset.control = id;
    const label = el('label', name || p.name),
      input = el('input'),
      output = el('output');
    input.type = source.type;
    input.min = source.min;
    input.max = source.max;
    input.step = source.step;
    input.id = (main ? 'desk-' : 'mix-') + id;
    input.setAttribute('aria-label', label.textContent);
    label.htmlFor = input.id;
    input.value = source.value;
    function write(type) {
      if (input.value === '' || !input.checkValidity()) return;
      source.value = input.value;
      send(source, type);
      output.textContent = fmt(source.valueAsNumber);
    }
    input.oninput = () => write('input');
    input.onchange = () => write('change');
    row.append(
      label,
      input,
      output,
      action('Inspect', () => inspect(id))
    );
    const status = el('small');
    if (!main) {
      status.style.gridColumn = '1 / -1';
      row.append(status);
      if (Number.isFinite(p.default)) {
        const reset = action('Reset', () => {
          input.value = p.default;
          write('input');
          write('change');
        });
        reset.title = 'Restore manual default · ' + p.default;
        row.lastElementChild.before(reset);
        row.classList.add('has-reset');
      }
    }
    row.refresh = () => {
      const current = api.parameters.inspect(id);
      if (document.activeElement !== input) input.value = source.value;
      input.disabled = source.disabled;
      output.textContent = fmt(current.effective ?? current.base);
      output.title = 'Base ' + fmt(current.base) + ' · ' + current.writer + ' · ' + (current.unit || '');
      label.title = output.title;
      status.textContent =
        output.title + (Number.isFinite(current.scheduled) ? ' · scheduled ' + fmt(current.scheduled) : '');
    };
    row.refresh();
    return row;
  }
  $('master').append(control('vol', 'Master gain', true));
  function pin(id, b) {
    if (pins.has(id)) pins.delete(id);
    else pins.add(id);
    b.textContent = pins.has(id) ? 'Unpin' : 'Pin to Cockpit';
    try {
      localStorage.setItem('apex.08.pins', JSON.stringify([...pins]));
    } catch {
      notify('Pin active for this session only');
    }
  }
  const mixer = $('mixer');
  mixer.innerHTML = `<div class="tools"><h1>Mixer</h1><button id="owner">Find parameter</button><button id="spatial">Listener & space</button></div>
    <div class="track"><div class="pane"><h2>Vehicle &amp; output</h2><div class="strip">Combined mix <meter id="mixMeter" min="0" max="1"></meter><output id="outDb"></output></div><div id="levels"></div><small id="listener"></small><h2>Pin a control</h2><input type="search" id="match" placeholder="Search by name or unit" aria-label="Find control to pin"><div id="matches"></div></div>
    <div class="pane"><h2 id="instrumentPath">Instrument signal path</h2><div class="strip">Instrument return <meter id="studioMeter" min="0" max="1"></meter><output id="inDb"></output></div><div id="paths"></div></div></div>`;
  $('owner').onclick = clickParent('finder');
  function clickParent(id) {
    return () => $(id).click();
  }
  $('spatial').onclick = () => {
    navigate('classic');
    win.document.querySelector('[data-tab="spatial"]')?.click();
  };
  function matches() {
    const entries = api.search
      .query('type:parameter ' + $('match').value, 400)
      .filter((p) => ['range', 'number'].includes(native(p.id)?.type) && p.id !== 'vol');
    $('matches').replaceChildren(
      ...entries.slice(0, 9).map((p) => {
        const r = el('div');
        r.className = 'strip';
        const name = el('span', p.name);
        name.style.flex = 1;
        r.append(
          name,
          action('Inspect', () => inspect(p.id)),
          action(pins.has(p.id) ? 'Unpin' : 'Pin to Cockpit', (e) => pin(p.id, e.target))
        );
        return r;
      })
    );
  }
  $('match').oninput = matches;
  function address(field) {
    return JSON.stringify([studio.data().name, field.id, field.key]);
  }
  function instrumentControl(field, main) {
    const row = el('div'),
      input = el('input'),
      output = el('output', fmt(field.base));
    row.className = 'control';
    input.type = 'range';
    input.min = field.min;
    input.max = field.max;
    input.step = 'any';
    input.value = field.base;
    input.setAttribute('aria-label', field.name);
    input.oninput = () => (output.textContent = fmt(input.valueAsNumber));
    input.onchange = () => {
      try {
        studio.draftLiveField(field.id, field.key).apply(input.valueAsNumber);
      } catch (error) {
        notify(error.message);
        trace();
      }
    };
    const id = address(field);
    const button = action(pins.has(id) ? 'Unpin' : 'Pin to Cockpit', (event) => pin(id, event.target));
    row.append(el('span', main ? field.name : field.key), input, output, button);
    return row;
  }
  function trace() {
    const controls = studio.draftFields();
    const parts = [];
    for (const n of studio.nodes().values()) {
      const edges = studio.links().filter((l) => l.target === n.id);
      const out = studio.links().filter((l) => l.source === n.id);
      if (!edges.length && !out.length) continue;
      const box = el('div');
      const header = el('div');
      header.className = 'strip';
      header.append(
        el('strong', studio.label(n.id)),
        action('Show in graph', () => {
          if (navigate('editor')) api.graph.locateNode(n.id);
        })
      );
      box.append(header);
      for (const link of edges) {
        const label = el(
          'small',
          (studio.label(link.source) || link.source) + ' → ' + link.port + (link.muted ? ' · muted' : '')
        );
        label.style.display = 'block';
        box.append(label);
      }
      for (const field of controls.filter((f) => f.id === n.id)) {
        box.append(instrumentControl(field, false));
      }
      parts.push(box);
    }
    $('paths').replaceChildren(...parts);
  }
  const library = $('library');
  library.innerHTML = `<div class="tools"><h1>Library</h1><button id="folder" class="primary">Choose master folder</button><button id="details">Import details</button></div>
    <p id="condition"></p><h2 id="sampleTitle">Instrument samples</h2><div id="samples"></div><p id="bankMessage" role="status"></p>
    <h2>Vehicle and performance files</h2><table><thead><tr><th>Role</th><th>Assignment</th><th>Decoder</th><th>Source status</th><th>Local files</th></tr></thead><tbody id="resources"></tbody></table>
    <p id="banks"></p><small>Local files stay on this device. Reconnect missing recordings after reopening a project. Manage individual sample banks in Node Editor → Patch &amp; assets.</small>`;
  $('folder').onclick = click('soundFolder');
  $('details').onclick = () => {
    navigate('classic');
    api.navigation.open('library');
  };
  function sampleRequirements(data) {
    const requirements = new Map(
      data.banks.map((b) => [b.name, new Set(b.entries.map((item) => item.file))])
    );
    for (const node of data.nodes) {
      if (node.kind !== 'sample' || node.params.sound !== 'local') continue;
      const { bank, sampleFile } = node.params;
      if (!requirements.has(bank)) requirements.set(bank, new Set());
      if (sampleFile) requirements.get(bank).add(sampleFile);
    }
    return Array.from(requirements, ([name, entries]) => {
      const files =
        studio
          .motionAudio()
          ?.banks.get(name)
          ?.map((item) => item.file) ?? [];
      return { name, files, missing: [...entries].filter((file) => !files.includes(file)) };
    });
  }
  function bankRow({ name, files, missing }) {
    const row = el('div');
    row.className = 'strip';
    row.append(el('strong', name));
    if (name === 'Workshop') {
      row.append(el('span', 'Generated Workshop samples'));
      return row;
    }
    const label = files.length + ' assigned' + (missing.length ? ' · Missing ' + missing.join(', ') : '');
    row.append(
      el('span', label),
      action('Reconnect files', () => {
        native('studioBankName').value = name;
        native('studioBankFiles').click();
      })
    );
    return row;
  }
  let libraryStamp = '';
  function resources() {
    const state = api.library.getReadiness(),
      data = studio.data();
    const requirements = sampleRequirements(data);
    const key = JSON.stringify([
      state,
      host.origin(),
      data.name,
      requirements,
      native('studioStatus').textContent
    ]);
    if (key === libraryStamp) return;
    libraryStamp = key;
    $('condition').textContent = state.loadingBlocked || state.engineCondition;
    $('folder').disabled = Boolean(state.loadingBlocked);
    $('sampleTitle').hidden = !requirements.length;
    $('samples').replaceChildren(...requirements.map(bankRow));
    $('bankMessage').textContent = requirements.length ? native('studioStatus').textContent : '';
    $('banks').textContent =
      data.name +
      ' · ' +
      (data.banks?.map((b) => b.name + ' (' + b.entries.length + ' references)').join(', ') ||
        'No saved bank references');
    $('resources').replaceChildren(
      ...state.rows.map((r) => {
        const row = el('tr');
        const available = r.available;
        const evidence = r.id === 'engine' && host.ready() ? host.origin() : r.evidence;
        const status =
          r.status === 'pending'
            ? 'Decoding'
            : available
              ? 'Ready'
              : available === false
                ? 'Missing'
                : 'Unknown';
        for (const text of [r.name, r.assignment || '—', status, evidence]) row.append(el('td', text));
        const cell = el('td');
        const choose = action(available ? 'Replace' : 'Choose', () => host.choose(r.id));
        choose.disabled =
          Boolean(state.loadingBlocked) || state.rows.some((item) => item.status === 'pending');
        cell.append(choose);
        row.append(cell);
        return row;
      })
    );
  }
  let stamp = '';
  function macros() {
    const controls = studio.groupControls().filter((p) => p.main);
    const live = studio.draftFields().filter((field) => pins.has(address(field)));
    const signature = JSON.stringify([
      controls.map((p) => [p.id, p.name, p.range]),
      live.map(address),
      [...pins]
    ]);
    if (stamp !== signature) {
      stamp = signature;
      const rows = [];
      for (const p of controls) {
        const row = el('div'),
          input = el('input');
        row.className = 'control';
        input.type = 'range';
        input.min = p.range[0];
        input.max = p.range[1];
        input.step = p.step ?? 'any';
        input.value = p.base;
        input.setAttribute('aria-label', p.name);
        input.onchange = () => {
          try {
            host.group(p.id, input.valueAsNumber);
          } catch (error) {
            notify(error.message);
          }
        };
        row.dataset.exposed = p.id;
        row.append(el('label', p.name), input, el('output'));
        rows.push(row);
      }
      for (const field of live) {
        const row = instrumentControl(field, true);
        row.dataset.instrument = field.id;
        rows.push(row);
      }
      for (const id of pins) {
        if (id === 'vol' || id.startsWith('[')) continue;
        const row = control(id, null, true);
        if (row) rows.push(row);
      }
      if (!rows.length) rows.push(action('Pin controls from Mixer', () => navigate('mixer')));
      $('macros').replaceChildren(...rows);
    }
    $('macros')
      .querySelectorAll('[data-instrument]')
      .forEach((row, i) => {
        const input = row.querySelector('input');
        if (input !== document.activeElement) {
          input.value = live[i].base;
          row.querySelector('output').textContent = fmt(live[i].base);
        }
      });
    $('macros')
      .querySelectorAll('[data-exposed]')
      .forEach((row, i) => {
        const p = controls[i],
          input = row.querySelector('input');
        if (input !== document.activeElement) input.value = p.base;
        row.querySelector('output').textContent = fmt(p.effective) + (p.writer ? ' · driven' : '');
      });
  }
  function cockpit(s) {
    $('mode').textContent = s.mode.toUpperCase();
    $('rpm').textContent = Math.round(s.rpm).toLocaleString('en');
    $('speed').textContent = s.speedKmh.toFixed(1);
    $('gear').textContent = s.gear === -1 ? 'R' : s.gear || 'N';
    $('power').textContent =
      s.mode !== 'off' ? 'Stop engine' : host.ready() ? 'Start engine' : 'Start demo engine';
    $('origin').textContent = host.ready()
      ? host.origin()
      : 'Demo uses a generated recording. Choose your WAV for the original sound.';
    const audio = studio.motionAudio();
    const count = (audio?.active.size ?? 0) + (audio?.bodyVoices ?? 0);
    $('voices').textContent = count + (count === 1 ? ' voice' : ' voices');
    $('power').disabled = !host.ready() && native('studioDrive').disabled;
    if ($('power').disabled) $('power').textContent = 'Loading demo…';
    $('listen').value = listen.value;
    dial($('tach'), s.rpm, parseInt(native('specRedline').textContent.replace(/,/g, ''), 10) || 6500);
    for (const b of $('gears').children)
      b.setAttribute('aria-pressed', String(Number(b.dataset.gear) === s.gear));
    for (const pad of document.querySelectorAll('[data-pad]')) {
      const key = pad.dataset.pad;
      const pct = Math.round(100 * Number(key === 'throttle' ? s.rawThrottle : s[key])) + '%';
      pad.querySelector('b').textContent = pct;
      pad.style.setProperty('--level', pct);
    }
  }
  const waveform = new Float32Array(2048);
  function levels() {
    const analyser = host.channels().get('mix');
    let peak = 0;
    if (analyser) {
      analyser.getFloatTimeDomainData(waveform);
      for (const sample of waveform) peak = Math.max(peak, Math.abs(sample));
    }
    const instrument = studio.motionAudio()?.peak() || 0;
    const db = (n) => (n ? (20 * Math.log10(n)).toFixed(1) + ' dBFS' : '— dBFS');
    $('mixMeter').value = peak;
    $('outDb').textContent = db(peak);
    $('studioMeter').value = instrument;
    $('inDb').textContent = db(instrument);
  }
  let last = 0,
    lastSlow = 0,
    history = -1;
  function tick(t) {
    requestAnimationFrame(tick);
    if (document.hidden || t - last < 45) return;
    last = t;
    const s = api.session.snapshot();
    if (page() === 'cockpit') cockpit(s);
    if (page() === 'mixer') levels();
    monitor.tick(s);
    if (t - lastSlow < 240) return;
    lastSlow = t;
    if (page() === 'library') resources();
    if (page() === 'cockpit') {
      macros();
      const fields = studio
        .links()
        .filter((r) => r.type === 'control' && !r.muted && win.ApexStudioModel.fields[r.port])
        .slice(0, 3);
      const items = fields.map((r) => {
        const value = studio.signalMotion(r);
        const label = win.ApexStudioModel.fields[r.port].label;
        return label + '  ' + fmt(value?.applied ?? value?.value);
      });
      const l = s.listener;
      if (!items.length)
        items.push(
          'Listener  ' + [l.x, l.y, l.z].map(fmt).join(', ') + ' m · ' + (l.active ? 'active' : 'inactive')
        );
      $('signals').textContent = items.join('    /    ');
      const active = studio.motionAudio()?.active;
      const soundNames = new Set();
      if (active)
        for (const voice of active) {
          const name = voice.sample?.file || studio.label(voice.id);
          if (name) soundNames.add(name);
        }
      const sources = [...soundNames];
      if (s.running && listen.value !== 'patch') sources.unshift('Engine');
      const audioLabel = sources.length ? sources.join(' · ') : 'Waiting for engine or notes';
      $('playing').textContent = audioLabel;
      $('playing').title = 'Active sources before output gain · ' + audioLabel;
      $('signals').title = fields
        .map((r) => (studio.label(r.source) || r.source) + ' → ' + studio.label(r.target))
        .join(', ');
    }
    if (page() === 'mixer') {
      const p = s.listener;
      $('listener').textContent =
        'Listener ' + [p.x, p.y, p.z].map(fmt).join(', ') + ' m · ' + (p.active ? 'active' : 'inactive');
      if (history !== s.historyIndex && !$('paths').contains(document.activeElement)) {
        trace();
        history = s.historyIndex;
      }
    }
    for (const row of document.querySelectorAll('main>section:not([hidden]) [data-control]')) row.refresh();
  }
  requestAnimationFrame(tick);
  return {
    show(view) {
      if (view !== 'analysis') monitor.detach();
      if (view === 'mixer') {
        $('levels').replaceChildren(
          ...[
            ['vol', 'Master gain'],
            ['ebLevel', 'Primary Bayan'],
            ['rbLevel', 'Right manual'],
            ['eb7Primary', 'Maqam'],
            ['rbImprint', 'Reed imprint'],
            ['spImmersion', 'Immersion']
          ]
            .map((args) => control(...args))
            .filter(Boolean)
        );
        trace();
        matches();
        history = api.session.snapshot().historyIndex;
      }
      if (view === 'library') resources();
    }
  };
}
