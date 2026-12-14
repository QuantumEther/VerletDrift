// Stage 08 owns discovery and files. The existing editor owns graph compilation,
// history, listening modes, sample banks and all audio.
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = new URL('./index.css', import.meta.url);
document.head.append(css);

const examples = [
  [
    'filter',
    'Throttle-controlled filter',
    'Brighten a long ringing plate as you open the throttle. Cutoff = 200 + 7,800 × throttle Hz.'
  ],
  [
    'pitch',
    'Throttle-controlled pitch',
    'Sweep a ringing plate up an octave. Live pitch = throttle × 12 semitones.'
  ],
  [
    'rpm',
    'RPM-driven harmonic',
    'Strike a generated bronze note at RPM ÷ 60 × harmonic order. Order starts at 12. Pitch tracks each new strike, with a 55 Hz floor and ±36 semitone limit.'
  ],
  [
    'condition',
    'Conditional low-RPM response',
    'Cutoff jumps from 640 to 6,500 Hz when RPM < 2,000 and throttle > 80%.'
  ],
  [
    'blip',
    'Recorded throttle blip',
    'A timestamped pedal rise above 55% at over 5 units/s triggers a slice at 700–2,000 RPM. The specialist editor keeps its own graph.'
  ],
  [
    'rast',
    'Editable Maqam · Rast',
    'Audition a seven-degree scale with a 350-cent third. Change the degree table, tonic and degree index.'
  ],
  [
    'hijaz',
    'Editable Maqam · Hijaz',
    'Hear a narrow second and wide jump to the third. Tune intervals in cents above the root.'
  ],
  [
    'custom',
    'Editable Maqam · Custom tuning',
    'Start with four degrees. Edit the table and fixed tonic. Frequency = tonic × 2^(cents / 1,200).'
  ],
  [
    'group',
    'Twin filter groups',
    'Strike two bodies with separate filter ceilings and decay times. Edit one without affecting the other.'
  ],
  [
    'rods',
    'Nearest resonating rod',
    'Throttle moves the listening point from −3 to 8 metres. Distance selects a rod pitch and attenuates it linearly out to 6 metres.'
  ],
  [
    'harmonics',
    'Harmonic series',
    'Choose one of eight multiples of 110 Hz. Hear the fourth on a generated bronze strike. The second branch sums inverse-power weights.'
  ]
];
const lessons = {
  filter: [
    'Start empty. Add Throttle, Multimode filter, Modal resonator, Manual trigger and Patch output.',
    'Drag Throttle to Cutoff. Insert Map Range with input 0–1 and output 200–8,000 Hz.',
    'Connect Manual trigger → Resonator trigger. Route its audio through the filter to Patch output. Give the resonator a long decay.',
    'Audition in Cockpit. Start a vehicle source, then hold W during the tail. Check the cutoff below.'
  ],
  pitch: [
    'Select Map Range and change the high endpoint from 12 to 7 semitones.',
    'In Cockpit, audition and hold W as the note rings. The live pitch now climbs a fifth.'
  ],
  rpm: [
    'Start the engine and strike at idle. Locate Harmonic order and change B from 12 to 6.',
    'Strike again at the same RPM. The target drops one octave above the 55 Hz floor.'
  ],
  condition: [
    'Inspect the two comparators and the AND gate. Lower the throttle threshold to 0.5.',
    'Strike and open throttle above half below 2,000 RPM. Watch the selected cutoff.'
  ],
  maqam: [
    'Enter Editable Maqam tuning. Choose the editable table and change the second degree to 300 cents.',
    'Change Fixed tonic to 240 Hz. With degree index 1 and tracking off, the target should be about 285.41 Hz.',
    'Audition again. Use Save → Instrument to retain the edited table and root.'
  ],
  group: [
    'Select Swept body A. Change its ceiling and compare with B in Cockpit.',
    'Expand Reusable group library in the group inspector. Save group to library, then Instantiate saved group.',
    'Connect throttle, strike and the new audio output. Change the new instance independently.'
  ],
  rods: [
    'Inspect Rod X positions and Rod pitches. Keep the arrays the same length.',
    'Audition and vary throttle. Inspect Nearest rod index to see which pitch is selected.'
  ],
  harmonics: ['Select Choose harmonic. Set index 2 for 330 Hz. Strike the sample to hear it.']
};
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const wrap = (cls, ...nodes) => {
  const node = el('div', null, cls);
  node.append(...nodes);
  return node;
};
const row = (...nodes) => wrap('inst-row', ...nodes);
const download = (data, name) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = el('a');
  link.download = name.replace(/[^\p{L}\p{N} -]/gu, '_') + '.json';
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const ownKey = 'apex.stage08.files.v1';
const files = () => JSON.parse(localStorage.getItem(ownKey) || '[]');
const readExample = async (slug) => {
  const path = ['rast', 'hijaz', 'custom'].includes(slug)
    ? '../../stage-07-phase-iv/examples/maqam-' + slug + '.json'
    : './examples/' + slug + '.json';
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw Error('Unable to read ' + slug + ' · ' + response.status);
  return response.json();
};
export function init({ win, root, navigate, notify }) {
  const host = win.ApexPersistence;
  const { studio } = host;
  const native = (id) => win.document.getElementById(id);
  const app = win.ApexApplication;
  const model = win.ApexStudioModel;
  const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let project = 'Untitled project';
  const catalogue = examples.map(([id, name, description]) => ({ id, name, description, category: 'Learn' }));
  for (const [category, items] of [
    ['Gallery', win.ApexShowcase.instruments],
    ['Demos', model.demos]
  ]) {
    for (const item of items) {
      const name = item.patch.name;
      catalogue.push({
        name,
        id: category + '-' + slugOf(name),
        description: [item.description, item.tip].filter(Boolean).join(' '),
        category,
        patch: item.patch
      });
    }
  }
  const current = () => ({ project, instrument: studio.data().name });
  const handle =
    (fn) =>
    async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        notify(error.message);
        errorBox.textContent = error.message;
      }
    };
  const button = (text, run, primary = false) => {
    const b = el('button', text, primary ? 'primary' : '');
    b.type = 'button';
    b.onclick = handle(run);
    return b;
  };
  const dialog = el('dialog', null, 'inst-dialog');
  const errorBox = el('p', null, 'inst-error');
  errorBox.role = 'alert';
  document.body.append(dialog);
  function show(title, ...parts) {
    errorBox.textContent = '';
    dialog.replaceChildren(
      row(
        el('h2', title),
        button('Close', () => dialog.close())
      ),
      ...parts,
      errorBox
    );
    if (!dialog.open) dialog.showModal();
  }
  function fileData(type, name, item) {
    if (type === 'Project') {
      const roles = Object.fromEntries(
        app.library
          .getReadiness()
          .rows.filter((r) => r.assignment)
          .map((r) => [r.id, r.assignment])
      );
      return { ...host.presetSnapshot(), name, library_reference: { roles } };
    }
    const patch = structuredClone(item?.patch ?? studio.data());
    patch.name = name;
    const wireGraph = item?.wireGraph ?? (!item ? host.wireExportGraph() : null);
    const shared = new Set(wireGraph?.nodes.map((n) => n.id));
    return patch.links.some((link) => shared.has(link.source))
      ? { instrument_version: 1, studioPatch: patch, wireGraph }
      : patch;
  }
  function save(item) {
    const type = el('select');
    type.ariaLabel = 'Save scope';
    type.add(new Option('Instrument', 'Instrument'));
    if (!item) type.add(new Option('Entire project', 'Project'));
    const name = el('input');
    name.maxLength = 64;
    name.ariaLabel = 'Name';
    const what = el('p');
    function change() {
      name.value = item
        ? item.name.slice(0, 57) + ' copy'
        : type.value === 'Project'
          ? project
          : current().instrument;
      what.textContent =
        type.value === 'Project'
          ? 'Saves vehicle, mix, tuning, both main graphs, analysis settings and resource references. Reload recordings and MIDI separately. Export blip edits in its own editor.'
          : 'Saves the active instrument, groups and bank references. A linked vehicle math graph travels with it. Audio files stay local.';
    }
    type.onchange = change;
    change();
    function submit(local) {
      const title = name.value.trim();
      if (!title || title.length > 64) throw Error('Choose a name of up to 64 characters.');
      const data = fileData(type.value, title, item);
      if (local) {
        const store = files();
        store.unshift({ name: title, type: type.value, id: crypto.randomUUID(), data });
        try {
          localStorage.setItem(ownKey, JSON.stringify(store));
        } catch {
          throw Error('Local storage full. Use Download JSON instead.');
        }
      } else download(data, title);
      if (type.value === 'Project') project = title;
      dialog.close();
      if (local) {
        navigate('instruments');
        search.value = '';
        category.value = 'Mine';
        refresh();
      }
      notify((local ? 'Saved a copy on this device · ' : 'Downloaded · ') + title);
    }
    show(
      item ? 'Duplicate instrument' : 'Save as',
      row(type, name),
      what,
      row(
        button('Save on this device', () => submit(true), true),
        button('Download JSON', () => submit(false))
      )
    );
    name.select();
  }
  function install(patch, wireGraph) {
    // Prepare every affected graph before interrupting playback or mutating history.
    const stock = wireGraph && host.wirePrepareGraph(wireGraph);
    const compiled = studio.prepare(patch, stock ? host.wireStockScope(stock.nodes) : undefined);
    host.histCommit();
    native('studioSilence').click();
    if (stock) host.presetApply({ ...host.presetSnapshot(), studioPatch: compiled.data, wireGraph });
    else studio.restore(compiled);
    host.wireRender();
    host.histCommit();
    native('studioGuide').textContent = compiled.data.name;
    requestAnimationFrame(() => native('wireFit').click());
  }
  async function importData(data) {
    if (data.schema_version === 1) {
      host.presetImport(data, data.name || 'Project');
      project = data.name || 'Imported project';
      navigate('cockpit');
      const missing = Object.keys(data.library_reference?.roles ?? {}).filter((id) => {
        const role = app.library.getReadiness().rows.find((r) => r.id === id);
        return !role?.available || role.assignment !== data.library_reference.roles[id];
      });
      show(
        'Project opened',
        el('p', native('presetMigration').textContent),
        el(
          'p',
          'Check sample banks, recordings and MIDI separately. ' +
            (missing.length ? 'Check assignments for ' + missing.join(', ') + '.' : '')
        ),
        button('Locate resources', () => {
          dialog.close();
          navigate('library');
        })
      );
      return;
    }
    if (data.version === 1 && Array.isArray(data.nodes) && !data.links) {
      win.ApexBlip.compile(data, win.ApexTemporal);
      await launch('blip');
      const input = native('phase4BlipDialog').querySelector('input[type=file]');
      const list = new win.DataTransfer();
      list.items.add(new win.File([JSON.stringify(data)], 'blip.json', { type: 'application/json' }));
      input.files = list.files;
      await input.onchange();
      return;
    }
    if (data.instrument_version === 1) install(data.studioPatch, data.wireGraph);
    else if (data.version <= 3 && !data.name) install(studio.data(), data);
    else install(data.version === 1 ? model.migrate(data) : data);
    navigate('editor');
  }
  function confirmImport(data, name) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Choose an APEX JSON object.');
    const scope =
      data.schema_version === 1
        ? 'Project settings and both graphs'
        : data.instrument_version === 1
          ? 'Both graphs'
          : data.version === 1 && !data.links
            ? 'Blip graph and its local copy. Export current blip edits first'
            : data.version <= 3 && !data.name
              ? 'Vehicle graph'
              : 'Instrument graph';
    show(
      'Open ' + name,
      el('p', 'Replaces ' + scope + '. Recordings and MIDI must be loaded separately.'),
      button(
        'Open file',
        () => {
          dialog.close();
          return importData(data);
        },
        true
      )
    );
  }
  function open() {
    const input = el('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.ariaLabel = 'Open JSON file';
    input.onchange = handle(async () => {
      const f = input.files[0];
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) throw Error('Select a graph or project JSON under 8 MiB.');
      confirmImport(JSON.parse(await f.text()), f.name);
    });
    const saved = wrap('inst-files');
    for (const item of files()) {
      saved.append(button(item.name + ' · ' + item.type, () => confirmImport(item.data, item.name)));
    }
    show(
      'Open',
      el(
        'p',
        'Choose a project or instrument JSON. Use Load group in Node Editor to insert a group into your instrument.'
      ),
      input,
      saved
    );
  }
  function loaded(item) {
    return item?.patch ? Promise.resolve(item) : readExample(item.id).then((patch) => ({ ...item, patch }));
  }
  async function launch(slug, where = 'editor') {
    const item = typeof slug === 'string' ? catalogue.find((row) => row.id === slug) : slug;
    if (!item) throw Error('Unknown instrument');
    if (item.id === 'blip') {
      if (native('wire19Panel').open) native('wire19Panel').close();
      if (native('soundLibrary').open) native('soundClose').click();
      await navigate('classic');
      host.blipGraph.open();
      return;
    }
    if (item.type === 'Project') {
      confirmImport(item.data, item.name);
      return;
    }
    const { patch, wireGraph } = await loaded(item);
    install(patch, wireGraph);
    await navigate(where);
    requestAnimationFrame(() => native('wireFit').click());
    notify('Opened ' + item.name + ' · Undo restores the previous graph');
  }
  function preview(item) {
    if (item.wireGraph)
      throw Error('This copy also changes vehicle routing. Open it to audition, then Undo.');
    const next = studio.prepare(item.patch);
    const before = studio.prepare(studio.data());
    const previousMode = native('acListen').value;
    const listen = (value) => {
      const input = native('acListen');
      if (value === input.value) return;
      input.value = value;
      input.dispatchEvent(new win.Event('change'));
    };
    const hasTap = item.patch.nodes.some((n) => model.types[n.kind].group === 'Engine taps');
    const voice =
      item.patch.nodes.find((n) => n.kind === 'manual') ??
      item.patch.nodes.find((n) => model.types[n.kind].event);
    if (!voice && !hasTap) throw Error('Connect a voice to an output to audition.');
    if (!voice && hasTap && !app.session.snapshot().running)
      throw Error('Start the engine in Cockpit to hear this engine tap.');
    const status = el('p');
    const waiting = host.apexSession.waiting;
    host.apexSession.waiting = true;
    let done = false;
    const discard = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      window.removeEventListener('pagehide', discard);
      try {
        native('studioSilence').click();
        studio.restore(before);
        listen(previousMode);
      } finally {
        host.apexSession.waiting = waiting;
      }
    };
    const timer = setInterval(() => {
      status.textContent = native('studioStatus').textContent;
    }, 200);
    window.addEventListener('pagehide', discard);
    try {
      native('studioSilence').click();
      studio.restore(next);
      listen(hasTap ? 'patch' : 'original');
      const strike = () => {
        if (voice) studio.action(voice).click();
      };
      show(
        'Preview · ' + item.name,
        el('p', 'Close restores your graph and listening mode. This audition stops existing notes.'),
        status,
        row(
          ...(voice ? [button('Strike again', strike)] : []),
          button(
            'Open in editor',
            () => {
              discard();
              dialog.close();
              return launch(item);
            },
            true
          )
        )
      );
      dialog.addEventListener('close', discard, { once: true });
      strike();
    } catch (error) {
      discard();
      throw error;
    }
  }
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  const tips = el('aside', null, 'inst-lesson');
  tips.hidden = true;
  document.body.append(tips);
  let checkTimer;
  function endLesson() {
    clearInterval(checkTimer);
    tips.hidden = true;
  }
  function lesson(item) {
    endLesson();
    const key = ['rast', 'hijaz', 'custom'].includes(item.id) ? 'maqam' : item.id;
    const steps = lessons[key];
    const content = el('div');
    const list = el('ol');
    for (const step of steps) list.append(el('li', step));
    const status = el('output');
    status.ariaLive = 'off';
    const snapshot = studio.data();
    const inspect = () => {
      const data = studio.data();
      const read = (id) => studio.readCollection(id)?.value ?? studio.readFoundation(id)?.value;
      const showNumber = (value) => (Number.isFinite(value) ? Number(value.toFixed(3)) : '—');
      const from = (node, port) =>
        studio.links().find((link) => link.target === node.id && link.port === port && !link.muted);
      const cutoff = data.nodes.find((n) => ['lowpass', 'filter'].includes(n.kind) && from(n, 'cutoff'));
      const cable = cutoff && from(cutoff, 'cutoff');
      const hz = cable && studio.signalMotion(cable)?.applied;
      const state = app.session.snapshot();
      const text = [];
      if (key === 'filter' || key === 'condition') {
        const attached =
          cable &&
          studio.links().some((link) => link.type === 'audio' && link.target === cutoff.id && !link.muted);
        const reachesOut =
          attached &&
          studio
            .links()
            .some(
              (link) =>
                link.source === cutoff.id && !link.muted && studio.nodes().get(link.target)?.kind === 'output'
            );
        const expected =
          key === 'filter'
            ? 200 + 7800 * state.throttle
            : state.rpm < 2000 && state.throttle > 0.8
              ? 6500
              : 640;
        text.push(
          'Throttle ' + showNumber(state.throttle) + ' · ' + Math.round(state.rpm) + ' RPM',
          'Cutoff ' + showNumber(hz) + ' Hz · expected ' + showNumber(expected) + ' Hz',
          !cable
            ? 'Connect cutoff.'
            : !attached
              ? 'Connect audio to the filter.'
              : !reachesOut
                ? 'Connect the filter to Patch output.'
                : Math.abs(hz - expected) < 1
                  ? 'Audio path present · current value matches'
                  : 'Check Map endpoints or thresholds.'
        );
      } else if (key === 'maqam') {
        text.push('Selected pitch ' + showNumber(read('e3-degree-select')) + ' Hz');
      } else if (key === 'group') {
        text.push(
          data.groups.length +
            ' groups · ' +
            studio.groupControls().filter((p) => p.main).length +
            ' Main controls'
        );
      } else if (key === 'pitch') {
        text.push('Bend ' + showNumber(read('e3-sweep')) + ' st');
      } else if (key === 'rods') {
        text.push('Rod ' + showNumber(read('e3-nearest')) + ' · ' + showNumber(read('e3-tune')) + ' st');
      } else text.push('Target ' + showNumber(read('e3-target')) + ' Hz');
      if (data !== snapshot) text.push('Graph changed');
      status.textContent = text.join('\n');
    };
    const examples = button('Open example', async () => {
      await launch(item);
      lesson(item);
    });
    const focus = {
      maqam: [
        ['Degree table', 'degree-table'],
        ['Tonic', 'fixed-tonic'],
        ['Index', 'degree-select']
      ],
      group: [
        ['Body A', 'grp-A'],
        ['Body B', 'grp-B']
      ],
      rpm: [['Order', 'target']],
      filter: [
        ['Range', 'sweep'],
        ['Cutoff', 'filter']
      ],
      condition: [
        ['RPM test', 'slow'],
        ['Throttle test', 'wide']
      ],
      pitch: [['Range', 'sweep']],
      rods: [
        ['Positions', 'positions'],
        ['Pitches', 'pitches']
      ],
      harmonics: [['Index', 'target']]
    };
    const jump = (focus[key] ?? []).map(([title, short]) => {
      const id = short.startsWith('grp-') ? short : 'e3-' + short;
      return button(title, () => {
        if (!studio.nodes().has(id) && !studio.group(id))
          throw Error('Choose Open example to locate these nodes.');
        navigate('editor');
        studio.revealComponent(id);
      });
    });
    if (jump.length && studio.data().nodes.length) content.append(row(...jump));
    content.append(
      list,
      status,
      row(
        examples,
        button('Audition', () => native('acHear').click()),
        button('Cockpit', () => navigate('cockpit'))
      )
    );
    tips.replaceChildren(
      row(
        el('strong', item.name),
        button('Fold', (e) => {
          content.hidden = !content.hidden;
          e.currentTarget.textContent = content.hidden ? 'Expand' : 'Fold';
        }),
        button('Close', endLesson)
      ),
      content
    );
    tips.hidden = false;
    inspect();
    checkTimer = setInterval(() => {
      if (!content.hidden) inspect();
    }, 250);
  }
  function startEmpty() {
    const patch = model.empty();
    patch.name = 'Untitled instrument';
    install(patch);
    navigate('editor');
  }
  function guide() {
    const chooser = wrap('inst-files');
    for (const item of catalogue.filter((i) => i.category === 'Learn' && i.id !== 'blip')) {
      chooser.append(
        button(item.name, async () => {
          dialog.close();
          await launch(item);
          lesson(item);
        })
      );
    }
    show(
      'Guided constructions',
      el(
        'p',
        'Open a working example, then change its real controls. Opening replaces the instrument graph. Undo restores it.'
      ),
      button(
        'Build a throttle filter from scratch',
        () => {
          dialog.close();
          startEmpty();
          lesson(catalogue[0]);
        },
        true
      ),
      chooser
    );
  }
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search instruments';
  search.ariaLabel = search.placeholder;
  const category = el('select');
  category.ariaLabel = 'Instrument collection';
  for (const label of ['All', 'Learn', 'Gallery', 'Demos', 'Mine']) category.add(new Option(label, label));
  const results = wrap('inst-results');
  const detail = wrap('inst-detail');
  let selected,
    selectionRevision = 0;
  function resources(patch) {
    const info = new Set();
    for (const { kind, params } of patch.nodes) {
      if (model.types[kind].group === 'Engine taps')
        info.add(win.Desk.ready() ? 'Engine loaded' : 'Engine missing · start demo or load WAV');
      if (kind === 'body') info.add('Body · ' + params.body + ' · check recording selection in Classic');
      if (kind !== 'sample' || params.sound !== 'local') continue;
      const bank = params.bank;
      const available = studio.motionAudio()?.banks.get(bank);
      const expected = patch.banks?.find((b) => b.name === bank)?.entries.map((r) => r.file) ?? [];
      if (params.sampleFile) expected.push(params.sampleFile);
      const missing = [...new Set(expected)].filter(
        (file) => !available?.some((entry) => entry.file === file)
      );
      const generated =
        (bank === 'Workshop' || win.ApexShowcase.builtInBanks.includes(bank)) &&
        !patch.banks?.some((b) => b.name === bank);
      const label =
        bank === 'Workshop'
          ? 'Generated · ready'
          : available?.length
            ? missing.length
              ? 'Missing ' + missing.join(', ')
              : available.length + ' assigned'
            : generated
              ? 'Originals unconfirmed · generated bank available'
              : 'Bank missing · load files in Classic';
      info.add(bank + ' · ' + label);
    }
    return [...info].join(' / ') || 'Synthesized · no external files required';
  }
  function topology(patch) {
    const labels = new Map(patch.nodes.map((n) => [n.id, n.title ?? model.types[n.kind].label]));
    const list = el('details');
    list.append(
      el(
        'summary',
        'Inspect graph · ' +
          patch.nodes.length +
          ' nodes, ' +
          patch.links.length +
          ' cables, ' +
          (patch.groups?.length ?? 0) +
          ' groups'
      )
    );
    for (const { source, target, port, muted } of patch.links) {
      list.append(
        el(
          'div',
          (labels.get(source) ?? source) +
            ' → ' +
            labels.get(target) +
            ' · ' +
            port +
            (muted ? ' (muted)' : '')
        )
      );
    }
    return list;
  }
  async function select(item) {
    const revision = ++selectionRevision;
    selected = item;
    for (const b of results.children) b.setAttribute('aria-pressed', String(b.dataset.id === item.id));
    const badge = item.category === 'Mine' ? 'On this device · ' + item.type : 'Factory · ' + item.category;
    const title = el('h1', item.name);
    detail.replaceChildren(el('h2', badge), title, el('p', item.description));
    if (item.type === 'Project') {
      detail.append(
        row(
          button('Open project', () => confirmImport(item.data, item.name), true),
          button('Download', () => download(item.data, item.name))
        )
      );
      return;
    }
    if (item.id === 'blip') {
      detail.append(
        el(
          'p',
          'In Classic, choose a compatible engine WAV or Start generated engine fixture. Enable the graph. Quickly tap W at idle and inspect the timeline. Choose Edit graph to change the threshold.'
        ),
        el(
          'small',
          'Experimental · generated fixture available. The original requires a compatible recording. Export and import this graph separately.'
        ),
        row(
          button('Open blip editor', () => launch(item), true),
          button('Locate resource', () => navigate('library'))
        )
      );
      return;
    }
    let loadedItem;
    try {
      loadedItem = await loaded(item);
    } catch (error) {
      if (selected === item) detail.append(el('p', error.message, 'inst-error'));
      return;
    }
    if (selected !== item || revision !== selectionRevision) return;
    const { patch, wireGraph } = loadedItem;
    const actions = row(
      button('▶ Preview', () => preview(loadedItem), true),
      button('Open', () => launch(loadedItem, 'cockpit')),
      button('Edit graph', () => launch(loadedItem)),
      button('Duplicate', () => save(loadedItem))
    );
    if (item.category === 'Learn')
      actions.append(
        button('Guided edit', async () => {
          await launch(loadedItem);
          lesson(item);
        })
      );
    const controls = new Set();
    for (const node of patch.nodes) {
      const type = model.types[node.kind];
      if (node.kind === 'foundation')
        controls.add(win.ApexOperations.operations[node.params.operation.op].label);
      else if (node.params.collection) controls.add(type.label);
      else
        for (const key of [...(type.numeric ?? []), ...(type.settings ?? [])])
          controls.add(model.fields[key]?.label ?? key);
    }
    detail.append(
      actions,
      el(
        'small',
        wireGraph
          ? 'Open replaces the instrument and vehicle graph. Undo restores both.'
          : 'Open and Edit replace the active instrument. Undo restores your previous graph.'
      ),
      el('h2', 'Resources'),
      row(
        el('span', resources(patch)),
        button('Locate resources', () => navigate('library'))
      ),
      el('h2', 'Editable controls'),
      el('p', [...controls].join(' · ') || 'Select a graph node to inspect its fields.'),
      topology(patch),
      row(button('Download instrument', () => download(item.data ?? patch, item.name)))
    );
  }
  function refresh() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let saved = [];
    try {
      saved = files().map((f) => ({
        ...f,
        category: 'Mine',
        description: 'Saved locally on this device.',
        patch: f.data.studioPatch ?? f.data,
        wireGraph: f.data.wireGraph
      }));
    } catch {
      notify('Saved items unavailable. Open a JSON file instead.');
    }
    const items = [...saved, ...catalogue].filter(
      (item) =>
        (category.value === 'All' || category.value === item.category) &&
        terms.every((word) =>
          (item.name + ' ' + item.description + ' ' + item.category).toLowerCase().includes(word)
        )
    );
    results.replaceChildren();
    for (const item of items) {
      const b = button(item.name, () => select(item));
      b.dataset.id = item.id;
      b.append(el('small', item.category));
      results.append(b);
    }
    if (items.length) select(items[0]);
    else {
      selected = null;
      detail.replaceChildren(el('p', 'No matching instruments. Try a different collection or search term.'));
    }
  }
  search.oninput = category.onchange = refresh;
  const sidebar = wrap('inst-sidebar', row(search, category), results);
  const toolbar = row(
    el('h2', 'Instruments'),
    button(
      'New instrument',
      () =>
        show(
          'Create an instrument',
          el(
            'p',
            'Start with an empty instrument graph. Vehicle settings and routing stay active. Undo restores the previous instrument.'
          ),
          row(
            button(
              'Start empty',
              () => {
                dialog.close();
                startEmpty();
              },
              true
            ),
            button('Guided constructions', guide)
          )
        ),
      true
    ),
    button('Save as…', () => save()),
    button('Open file…', open),
    button('Lessons', guide)
  );
  root.replaceChildren(toolbar, wrap('inst-grid', sidebar, detail));
  refresh();
  new MutationObserver(() => {
    if (!root.hidden && selected) select(selected);
  }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  function browse(slug) {
    search.value = '';
    category.value = 'Learn';
    refresh();
    const example = catalogue.find((item) => item.id === slug);
    if (example) select(example);
  }
  return { save, open, current, guide, launch, browse };
}
