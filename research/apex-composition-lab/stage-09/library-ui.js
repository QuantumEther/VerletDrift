let libraryMode = '',
  librarySampler = null,
  librarySelection = '',
  libraryNote = '';

function stopAudition() {
  const voice = auditioner;
  auditioner = null;
  if (!voice) return;
  const now = ctx.currentTime;
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setTargetAtTime(0, now, 0.012);
  try {
    voice.src.stop(now + 0.08);
  } catch {}
}
function auditionEntry(e) {
  stopAudition();
  audioOn();
  const src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  src.buffer = e.raw;
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.17, now + 0.025);
  gain.gain.setTargetAtTime(0, now + Math.min(0.95, Math.max(0.03, e.raw.duration - 0.06)), 0.024);
  src.connect(gain).connect(master);
  auditioner = { src, gain };
  src.onended = () => {
    src.disconnect();
    gain.disconnect();
    if (auditioner?.src === src) auditioner = null;
  };
  src.start();
  src.stop(now + 1.1);
}

function progressLibrary(s) {
  if ($('libraryProgress')) $('libraryProgress').textContent = s;
}
function setEnginePreference(record) {
  const m = first('motor');
  if (!live() && !busy)
    change(() => {
      if (m) m.p.source = record.ref;
      g.engine = record.ref;
    });
  preferredEngine = record.ref.digest;
}
async function scanEngine(item, task) {
  if (live() || busy) throw Error('Stop the engine before validating the engine WAV.');
  if (item.file.size > 160000000) throw Error('Choose an engine WAV under 160 MB.');
  progressLibrary('Validating engine recording');
  const bytes = await item.file.arrayBuffer();
  const header = new TextDecoder().decode(bytes.slice(0, 12));
  if (!header.startsWith('RIFF') || !header.endsWith('WAVE')) throw Error('Choose the original engine WAV.');
  const digest = await BankFormat.digest(bytes);
  rememberHash(item.file, digest);
  const old = libraryEngines.get(digest);
  const ref = { kind: 'file', name: item.file.name.slice(0, 120), digest };
  if (!embeddedEngine(ref)) {
    const api = await mountEngine();
    checkImport(task);
    if (!old || !sameSource(ref, decodedAsset)) await acceptSource(api, item.file, ref);
  }
  checkImport(task);
  const result = embeddedEngine(ref) ? { ref } : { ref, file: item.file };
  if (missing() && choiceSource().name === ref.name && choiceSource().digest !== digest)
    task.report.errors.push('Engine WAV · same name, different audio. Saved recording remains missing.');
  // Exact fixture bytes already live in the player. Do not retain a second file.
  libraryEngines.set(digest, result);
  if (!embeddedEngine(ref)) engineAsset = result;
  task.report.notes.push('Engine WAV · validated · ' + ref.name);
  return result;
}
const fileChooser = (id) => {
  audioOn();
  $(id).click();
};
async function scanLibrary(files, type) {
  if (!files.length || libraryTask) return;
  const fileset = rememberImport(files);
  const task = { ready: [], report: { notes: [], errors: [], pending: [], seconds: 0 }, cancelled: false };
  const started = performance.now();
  audioOn();
  stopAudition();
  libraryTask = task;
  libraryView();
  const doPart = async (label, fn) => {
    checkImport(task);
    try {
      const result = await fn();
      checkImport(task);
      return result;
    } catch (e) {
      if (task.cancelled) throw e;
      task.report.errors.push(label + ' · ' + e.message);
      return null;
    }
  };
  try {
    if (type === 'engine') {
      await doPart('Engine WAV', () => scanEngine({ file: files[0] }, task));
    } else if (type === 'single') {
      const b = await doPart('Recording', () =>
        ordinaryBank([{ path: files[0].name, file: files[0] }], files[0].name.slice(0, 160), task, true)
      );
      if (b) reportBank(task, b);
    } else {
      const plan = await BankFormat.plan(files);
      for (const [role, items] of plan.roles) for (const item of items) fileset.roles.set(item.file, role);
      task.report.errors.push(...plan.problems);
      for (const [role, group] of plan.roles)
        if (!['engine', 'left', 'right'].includes(role) && group.length)
          task.report.pending.push(
            role +
              (role === 'DG R4'
                ? ' · Requires a different playback engine'
                : ' · Recognized · playback unavailable')
          );
      const engine = plan.roles.get('engine')?.[0],
        left = plan.roles.get('left')?.[0],
        right = plan.roles.get('right')?.[0];
      if (engine) await doPart('Engine WAV', () => scanEngine(engine, task));
      if (left) {
        const b = await doPart('Bayan · Left hand', () => leftBank(left, task));
        if (b) reportBank(task, b);
      }
      if (right) {
        const b = await doPart('Bayan · Right hand', () => rightBank(right, plan.paths, task));
        if (b) reportBank(task, b);
      }
      const groups =
        type === 'bank' && plan.loose.size ? [['', [...plan.loose.values()].flat()]] : [...plan.loose];
      for (const [dir, items] of groups) {
        const path = items[0].path;
        const label = (
          dir.split('/').filter(Boolean).at(-1) ||
          path.split('/').at(-2) ||
          'Selected notes'
        ).slice(0, 160);
        const b = await doPart(label, () => ordinaryBank(items, label, task));
        if (b) reportBank(task, b);
      }
      if (!task.report.notes.length && !task.report.pending.length && !task.report.errors.length)
        task.report.errors.push(
          'No supported recordings identified. Extract ZIPs and choose the folder again.'
        );
    }
  } catch (e) {
    task.report.errors.push(task.cancelled ? 'Import cancelled. Completed banks were retained.' : e.message);
  } finally {
    task.worker?.terminate();
    task.report.seconds = (performance.now() - started) / 1000;
    fileset.report = task.report;
    libraryReport = task.report;
    libraryTask = null;
    librarySelection = task.ready[0]?.id || librarySelection;
    if (task.ready.length) libraryNote = '';
    if (libraryMode && modal.open) libraryView();
    if (g) {
      syncRack();
      buttons();
      inspect();
      paint();
    }
  }
}

function openLibrary(mode = 'library', n = null) {
  libraryMode = mode;
  const candidates =
    assembly(selected)
      ?.members.map(by)
      .filter((x) => x.k === 'voice') || [];
  librarySampler =
    n?.id ||
    (candidates.length === 1 ? candidates[0].id : null) ||
    (by(selected)?.k === 'voice'
      ? selected
      : !candidates.length && g.nodes.filter((x) => x.k === 'voice').length === 1
        ? first('voice').id
        : null);
  if (isBank(n)) {
    librarySelection = n.p.bankRef.id;
    libraryNote = '';
  }
  libraryView();
}
function libraryView() {
  const mode = libraryMode,
    n = by(librarySampler),
    picked = libraryBanks.get(librarySelection);
  const entries = picked?.entries || [];
  const e = entries.find((x) => x.key === libraryNote) || entries.find((x) => x.root) || entries[0];
  const missingBanks = [
    ...new Set(g.nodes.filter((x) => isBank(x) && !bankFor(x)).map((x) => x.p.bankRef.name))
  ];
  const missingResources = [...missingBanks, ...(missing() ? [choiceSource().name] : [])];
  const scale = scaleFor(n);
  const fit = picked && scale ? fittedTonic(picked, scale.p.root, scale.p.cents) : null;
  const roots = isBank(n) && bankFor(n) === picked ? n.p.bankRoots : null;
  const bcount = libraryBanks.size;
  const untuned = [...libraryBanks.values()].reduce(
    (count, b) => count + b.entries.filter((x) => !x.root).length,
    0
  );
  const engineRows = [...libraryEngines.values()];
  const samplers = g.nodes.filter((x) => x.k === 'voice');
  const noteName = (x) => (x.nominal ? note(x.nominal) : 'Unassigned');
  const few = (xs) =>
    xs
      .slice(0, 100)
      .map((x) => '<li>' + esc(x) + '</li>')
      .join('') + (xs.length > 100 ? '<li>' + (xs.length - 100) + ' more</li>' : '');
  const action = (id, iconName, title, description) =>
    '<button class="choice" id="' +
    id +
    '">' +
    icon(iconName, 21) +
    '<span>' +
    title +
    '<small>' +
    description +
    '</small></span></button>';
  let html = libraryTask
    ? '<p id="libraryProgress" aria-live="polite">Scanning…</p><button id="cancelLibrary">Cancel import</button>'
    : '<div class="library-choices">' +
      action('masterPick', 'folder', 'Load master folder', 'Extracted APEX library, including subfolders') +
      action('bankPick', 'bank', 'Add sample bank', 'Bayan or chromatic instrument folder') +
      action('demoPick', 'bank', 'Load included demo bank', 'Generated reeds used by the examples') +
      action('recordPick', 'record', 'Add recording', 'One WAV or audio clip, with a named role') +
      '</div><label class="check"><input type="checkbox" id="largeCollection" ' +
      (libraryBudget > 256 * 1048576 ? 'checked' : '') +
      '>Large collections · allow 384 MiB of sample buffers</label><details><summary>More import options</summary><p>Use individual files for loose notes. Nested manifest paths require folder selection. Ordinary audio is limited to 30 s per take. WAV, MP3 and browser-supported audio can be decoded.</p>' +
      '<button id="multiPick">Choose individual files</button></details>';
  html +=
    '<p role="status">' +
    bcount +
    ' decoded ' +
    (bcount === 1 ? 'bank' : 'banks') +
    ' · ' +
    engineRows.length +
    ' validated engine WAV · ' +
    missingResources.length +
    ' missing · ' +
    libraryReport.errors.length +
    ' issue' +
    (libraryReport.errors.length === 1 ? '' : 's') +
    (untuned ? ' · ' + untuned + ' without inferred roots' : '') +
    '</p>';
  if (first('motor')) {
    const m = first('motor');
    html +=
      diag('Assigned engine', esc(engineLabel(choiceSource()))) +
      diag(
        'Engine path',
        esc(enginePath()) +
          ' · ' +
          (live() && peak(rack.get(m.id)?.meter) > 0.00001 && !pathIssue(m) && volume
            ? 'Passing signal'
            : 'Silent')
      );
  }
  if (missingResources.length)
    html +=
      '<p class="bad">Relink by choosing the folder again. Missing: ' +
      esc(missingResources.join(', ')) +
      '</p>';
  if (live() && !libraryTask)
    html +=
      '<p>Stop the engine to validate a new engine WAV. You can still add and audition sample banks.</p><button id="stopForImport">Stop the engine</button>';
  const statuses = g.nodes.filter((n) => sounds.includes(n.k));
  if (statuses.length) html += instrumentStatuses(statuses, 'library');
  if (bcount) {
    html +=
      dropdown(
        'libraryBank',
        'Bank',
        Object.fromEntries(
          [...libraryBanks].map(([id, b]) => [id, b.name + ' · ' + b.entries.length + ' notes'])
        ),
        picked?.id || ''
      ) +
      (picked
        ? (isBank(n) && bankFor(n) === picked ? '<p>Assigned to ' + esc(componentLabel(n)) + '.</p>' : '') +
          (samplers.length
            ? dropdown(
                'bankTarget',
                'Use in',
                {
                  '': 'Choose an instrument…',
                  ...Object.fromEntries(samplers.map((x) => [x.id, componentLabel(x)]))
                },
                n?.id || ''
              )
            : '') +
          '<div class="row"><button id="auditionBank">Audition</button><button id="quietBank">Stop audition</button>' +
          (n?.k === 'voice'
            ? '<button id="applyLibraryBank" class="mint">Use in ' + esc(componentLabel(n)) + '</button>'
            : !samplers.length
              ? '<button id="createBankBayan" class="mint">Create Bayan with this bank</button>'
              : '') +
          '</div>' +
          '<label class="row"><input id="preferBank" type="checkbox" ' +
          (preferredBank === picked.id ? 'checked' : '') +
          '>Use for new Bayan and Maqam instruments</label>'
        : '');
  }
  if (picked?.oneShot) html += '<p>One shot · mapped to the reference partial in the note table.</p>';
  if (n?.k === 'voice' && fit !== null && fit !== scale.p.root)
    html +=
      '<p>Some degrees are outside this bank. Keep the tuning or shift the tonic to ' +
      esc(note(fit)) +
      ' for more coverage.</p><button id="applyFitted">Use bank and fit tonic</button>';
  if (e) {
    const assigned = roots?.[e.key] ?? (roots ? n.p.bankPitch[e.key]?.[0] : null) ?? e.root;
    html +=
      '<details id="bankAdvanced"><summary>Notes and mapping</summary>' +
      dropdown(
        'bankNote',
        'Note',
        Object.fromEntries(entries.map((x) => [x.key, noteName(x) + ' · ' + x.name])),
        e.key
      ) +
      '<p>' +
      esc(e.name) +
      ' · ' +
      esc(e.source) +
      ' · ' +
      (e.raw.numberOfChannels === 1 ? 'mono' : e.raw.numberOfChannels + ' channels') +
      '<br>Root ' +
      (assigned ? fmt(assigned, 3) + ' Hz' : 'unassigned') +
      (e.measured
        ? ' · estimated ' + fmt(e.measured, 3) + ' Hz (' + fmt(e.confidence * 100, 0) + '% periodicity)'
        : '') +
      (e.warning ? '<br>' + esc(e.warning) : '') +
      '<br>' +
      (e.sustain ? 'Prepared sustain available' : 'Original recording plays once') +
      '</p>' +
      (roots
        ? '<label class="field">Root Hz<input id="rootOverride" type="number" step=".001" min="8" max="12000" value="' +
          (assigned ?? (e.measured ? e.measured.toFixed(3) : '')) +
          '"></label><div class="row"><button id="saveRoot">Set root</button><button id="resetRoot">Clear override</button></div>' +
          '<p id="mappingMessage" role="status"></p>'
        : '<p>Assign the bank to a sampler to edit its pitch mapping.</p>') +
      '</details>';
  }
  if (engineRows.length) {
    html +=
      '<details open><summary>Engine recordings</summary><p>Validated recordings. Use a recording while the engine is stopped.</p>' +
      engineRows
        .map(
          ({ ref }) =>
            '<button data-use-engine="' +
            ref.digest +
            '"' +
            (live() || busy || choiceSource().digest === ref.digest ? ' disabled' : '') +
            '>' +
            (choiceSource().digest === ref.digest ? 'Assigned · ' : 'Use · ') +
            esc(engineLabel(ref)) +
            '</button>'
        )
        .join('') +
      '</details>';
  }
  if (libraryReport.notes.length || libraryReport.pending.length || libraryReport.errors.length)
    html +=
      '<details><summary>Import details</summary><ul>' +
      few([...libraryReport.notes, ...libraryReport.pending, ...libraryReport.errors]) +
      '</ul><p>' +
      fmt(libraryReport.seconds, 2) +
      ' s · ' +
      fmt(libraryBytes() / 1048576, 1) +
      ' MiB retained sample buffers</p></details>';

  if (!libraryTask && imports09.length)
    html +=
      '<p>' +
      imports09.length +
      ' imports this session · added folders stay available together.</p><button class="wide" id="inventory">Download private inventory</button>';
  const advanced = $('bankAdvanced')?.open;
  show(mode === 'choose' ? 'Choose bank' : 'Library', html);
  if (advanced && $('bankAdvanced')) $('bankAdvanced').open = true;
  if ($('masterPick')) {
    if ($('inventory')) $('inventory').onclick = exportInventory;
    $('largeCollection').disabled = libraryBytes() > 256 * 1048576;
    $('largeCollection').onchange = (e) => (libraryBudget = (e.target.checked ? 384 : 256) * 1048576);
    $('demoPick').onclick = loadDemoBank;
    $('masterPick').onclick = () => fileChooser('masterFolder');
    $('bankPick').onclick = () => fileChooser('bankFolder');
    $('multiPick').onclick = () => fileChooser('bankFiles');
    $('recordPick').onclick = () => recordingRole();
  }
  if ($('cancelLibrary'))
    $('cancelLibrary').onclick = () => {
      libraryTask.cancelled = true;
      progressLibrary('Cancelling after current operation…');
    };
  if ($('stopForImport'))
    $('stopForImport').onclick = () => {
      go();
      libraryView();
    };
  if ($('libraryBank')) {
    $('libraryBank').onchange = (event) => {
      stopAudition();
      librarySelection = event.target.value;
      libraryNote = '';
      libraryView();
    };
  }
  if (!picked && bcount) {
    librarySelection = libraryBanks.keys().next().value;
    libraryView();
    return;
  }
  if ($('bankNote'))
    $('bankNote').onchange = (event) => {
      libraryNote = event.target.value;
      libraryView();
      $('bankNote').focus();
    };
  if ($('bankTarget'))
    $('bankTarget').onchange = (e) => {
      librarySampler = e.target.value || null;
      libraryView();
      $('bankTarget').focus();
    };
  if ($('createBankBayan'))
    $('createBankBayan').onclick = () => {
      const d = bayan(picked);
      closeModal();
      stopAudition();
      if (insertGraph(d)) warn('Bank assigned. Click a pad or press C.', false);
    };
  if ($('auditionBank')) $('auditionBank').onclick = () => auditionEntry(e);
  if ($('quietBank')) $('quietBank').onclick = stopAudition;
  if ($('applyLibraryBank'))
    $('applyLibraryBank').onclick = () => {
      if (by(n.id) === n && (!isBank(n) || n.p.bankRef.id !== picked.id)) change(() => applyBank(picked, n));
      stopAudition();
      closeModal();
      focusNode(viewId(n.id));
    };
  if ($('applyFitted'))
    $('applyFitted').onclick = () => {
      change(() => {
        if (!isBank(n) || n.p.bankRef.id !== picked.id) applyBank(picked, n);
        scale.p.root = fit;
      });
      closeModal();
    };
  if ($('preferBank'))
    $('preferBank').onchange = (event) => {
      preferredBank = event.target.checked ? picked.id : null;
    };
  if ($('saveRoot'))
    $('saveRoot').onclick = () => {
      const f = $('rootOverride').valueAsNumber;
      if (!BankFormat.validHz(f)) {
        $('mappingMessage').textContent = 'Enter a root from 8 to 12,000 Hz.';
        return;
      }
      change(() => {
        n.p.bankRoots[e.key] = f;
      });
      libraryView();
    };
  if ($('resetRoot'))
    $('resetRoot').onclick = () => {
      change(() => {
        delete n.p.bankRoots[e.key];
      });
      libraryView();
    };
  for (const el of all('[data-use-engine]', body9))
    el.onclick = () => {
      setEnginePreference(engineRows.find((r) => r.ref.digest === el.dataset.useEngine));
      libraryView();
    };
}
function recordingRole() {
  show(
    'Add recording',
    '<p>Choose the role before selecting a file.</p><button id="recordEngine" class="wide">Engine WAV</button>' +
      '<p>Original recorded engine take, approximately 92.107 s. Stop the engine before validating.</p>' +
      '<button id="recordSample" class="wide">Sampler clip</button><p>One clip of 25 ms to 30 s. Stereo is retained.</p>' +
      '<button id="backLibrary">Back to Library</button>'
  );
  $('recordEngine').disabled = !!(live() || busy);
  $('recordEngine').onclick = () => fileChooser('libraryEngine');
  $('recordSample').onclick = () => fileChooser('libraryClip');
  $('backLibrary').onclick = libraryView;
}
function initLibrary() {
  for (const [id, type] of Object.entries({
    masterFolder: 'master',
    bankFolder: 'bank',
    bankFiles: 'bank',
    libraryEngine: 'engine',
    libraryClip: 'single'
  }))
    $(id).onchange = (event) => {
      const files = Array.from(event.target.files);
      event.target.value = '';
      scanLibrary(files, type);
    };
  $('library').onclick = () => openLibrary();
  modal.addEventListener('close', () => {
    if (!modal.open) {
      libraryMode = '';
      stopAudition();
    }
  });
  window.addEventListener('blur', stopAudition);
}
// Private, on-demand file audit. File handles live only in this page, never
// in a project. No sample bytes, hashes or paths leave the browser.
const imports09 = [],
  seenHashes = new WeakMap();
function rememberHash(file, id) {
  seenHashes.set(file, id);
}
function rememberImport(files) {
  const item = { files, roles: new Map() };
  imports09.push(item);
  return item;
}
async function exportInventory() {
  const button = $('inventory');
  button.disabled = true;
  const seen = new Map(),
    rows = [],
    notes = new Map();
  for (const b of libraryBanks.values())
    for (const e of b.entries)
      for (const key of e.sourceKeys || [e.key])
        notes.set(key, {
          bank: b.name,
          status: e.root ? 'Playable sampler source' : 'Set root to play',
          rootHz: e.root,
          mode: b.oneShot ? 'One shot' : e.sustain ? 'Sustain available' : 'Original take'
        });
  const batches = imports09.slice();
  try {
    for (const [index, batch] of batches.entries()) {
      for (const file of batch.files) {
        const path = file.webkitRelativePath || file.name;
        const role = batch.roles.get(file) || BankFormat.roleName(file.name);
        let id = seenHashes.get(file);
        if (!id && file.size <= 160000000) {
          try {
            id = await BankFormat.digest(await file.arrayBuffer());
            rememberHash(file, id);
          } catch {}
        }
        let status = role
          ? 'Recognized · not loaded'
          : BankFormat.audioFile(path)
            ? 'Unassigned or unsupported audio'
            : 'Other file';
        if (libraryEngines.has(id)) status = 'Validated engine WAV';
        if (role === 'right' && [...libraryBanks.values()].some((b) => b.kind === 'right'))
          status = 'Right hand manifest';
        rows.push({
          batch: index + 1,
          path,
          role,
          size: file.size,
          sha256: id || null,
          duplicateOf: (id && seen.get(id)) || null,
          status,
          ...notes.get(id)
        });
        if (id && !seen.has(id)) seen.set(id, { batch: index + 1, path });
        if (rows.length % 20 === 0) {
          button.textContent = 'Checking ' + rows.length + ' files…';
          await pauseImport();
        }
      }
    }
    download('APEX-Private-Inventory', { imports: batches.map((b) => b.report), files: rows });
  } finally {
    button.disabled = false;
    button.textContent = 'Download private inventory';
  }
}

async function loadDemoBank() {
  const files = Object.entries(assets.demos).map(([name, data]) => {
    const file = new File([bytes(data)], name, { type: 'audio/wav' });
    Object.defineProperty(file, 'webkitRelativePath', { value: 'Demo reeds/' + name });
    return file;
  });
  await scanLibrary(files, 'bank');
}
