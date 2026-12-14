// File planning and pitch identification have no dependencies on the editor.
const BankFormat = (() => {
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const midi = (f) => 69 + 12 * Math.log2(f / 440);
  const validHz = (f) => Number.isFinite(f) && f >= 8 && f <= 12000;
  const audioFile = (name) => /\.(wav|mp3|flac|ogg|opus|aiff?|m4a|aac)$/i.test(name);
  const cents = (a, b) => 1200 * Math.log2(a / b);
  const digest = async (data) =>
    Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (x) =>
      x.toString(16).padStart(2, '0')
    ).join('');
  const hashText = (s) => digest(new TextEncoder().encode(s));
  const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  function filename(name) {
    const stem = name.normalize('NFC').replace(/\.[^.]+$/, '');
    const found = [...stem.matchAll(/(?:^|[\s_()\-])([A-Ga-g])([#♯sb♭]?)(-?[0-8])(?=$|[\s_().\-])/g)];
    if (found.length !== 1) return null;
    const [, letter, accidental, octave] = found[0];
    const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return (
      semitones[letter.toUpperCase()] +
      12 * (Number(octave) + 1) +
      (accidental ? ('#♯s'.includes(accidental) ? 1 : -1) : 0)
    );
  }

  function variant(name) {
    const suffix = name.replace(/\.[^.]+$/, '');
    const read = (label) =>
      Number(suffix.match(new RegExp('(?:^|[-_ ])(?:' + label + ')([0-9]+)(?=$|[-_ ])', 'i'))?.[1]);
    const v = read('v|vel');
    return { velocity: v >= 1 && v <= 127 ? v : null, variation: read('rr|take|var') || 0 };
  }

  function embedded(bytes) {
    const d = new DataView(bytes);
    if (d.byteLength < 12 || d.getUint32(0) !== 0x52494646 || d.getUint32(8) !== 0x57415645) return null;
    for (let i = 12; i + 8 <= d.byteLength; ) {
      const size = d.getUint32(i + 4, true),
        end = i + 8 + size;
      if (end > d.byteLength) break;
      // RIFF smpl MIDI unity note and unsigned fractional semitone.
      if (d.getUint32(i) === 0x736d706c && size >= 36) {
        const root = d.getUint32(i + 20, true);
        if (root <= 127) return root + d.getUint32(i + 24, true) / 4294967296;
      }
      i = end + (size & 1);
    }
    return null;
  }

  function roleName(name) {
    if (/^(base|audacity_rpms_01_original(?:\s*\(\d+\))?)\.wav$/i.test(name)) return 'engine';
    if (/^(source|bayan_test_48khz_256kbps(?:\s*\(\d+\))?)\.mp3$/i.test(name)) return 'left';
    if (/^instrument\.json$/i.test(name)) return 'right';
    if (/^(rpm-x1p5|sped_up_x1\.5)\.wav$/i.test(name)) return 'x1.5';
    if (/^(rpm-x2p0|sped_up_x2)\.wav$/i.test(name)) return 'x2';
    if (/^(rpm-x2p5|sped_up_x2\.5)\.wav$/i.test(name)) return 'x2.5';
    if (/^(shift|gear_shift_knob_sounds)\.wav$/i.test(name)) return 'shift';
    if (/^coasting(?:[-_]loop\.wav|_engine(?:\s*\(\d+\))?\.mp3)$/i.test(name)) return 'coasting';
    if (/\.(mid|midi|rmi|kar)$/i.test(name)) return 'midi';
    if (/^engine\.json$/i.test(name)) return 'DG R4';
    if (railNames.has(name.toLowerCase())) return 'Rail R2';
    return '';
  }

  function safePath(path) {
    return (
      typeof path === 'string' &&
      path.length <= 2048 &&
      !/[\x00-\x1f\\:]/.test(path) &&
      path.split('/').every((part) => part && part !== '.' && part !== '..')
    );
  }
  async function manifest(file) {
    if (file.size > 2000000) throw Error('Manifest exceeds 2 MB.');
    return JSON.parse(await file.text());
  }
  const parent = (path) => path.slice(0, path.lastIndexOf('/') + 1);
  function resolve(paths, base, path) {
    if (!safePath(path)) throw Error('Invalid manifest-relative path.');
    const file = paths.get(parent(base) + path.normalize('NFC'));
    if (!file) throw Error('Missing explicit path ' + path);
    return file;
  }

  // Optional folder-local note tables. Treat a named partial as a playback
  // reference, never a measured fundamental. Only simple filenames are accepted.
  async function noteTables(paths, loose, problems) {
    const files = new Map([...loose.values()].flat().map((x) => [x.file, x]));
    for (const [path, file] of paths) {
      if (!/^manifest\.(json|csv)$/i.test(file.name)) continue;
      if (![...loose.keys()].includes(parent(path))) continue;
      try {
        if (file.size > 2e6) throw Error('Note table exceeds 2 MB.');
        let rows = [],
          partial = false;
        if (/\.json$/i.test(file.name)) {
          const data = await manifest(file);
          if (!Array.isArray(data.notes)) continue;
          rows = data.notes.map((n) => [n.file, n.frequency_hz]);
        } else {
          const lines = (await file.text()).trim().split(/\r?\n/);
          const columns = lines.shift().split(','),
            a = columns.indexOf('file'),
            b = columns.indexOf('output_reference_partial_Hz');
          if (a < 0 || b < 0) continue;
          partial = true;
          rows = lines.map((line) => {
            const cells = line.split(',');
            return [cells[a], Number(cells[b])];
          });
        }
        for (const [name, root] of rows) {
          if (!safePath(name) || name.includes('/') || !validHz(root)) {
            problems.push('Invalid note table row.');
            continue;
          }
          const target = files.get(paths.get(parent(path) + name.normalize('NFC')));
          if (!target) {
            problems.push('Missing note file · ' + name);
            continue;
          }
          target.reference = { root, partial };
        }
      } catch (e) {
        problems.push('Note table · ' + e.message);
      }
    }
  }

  async function plan(files) {
    // v17Partition scopes archives by component. libPlan resolves explicit paths
    // relative to the selected manifest. Keep that contract even in wrappers.
    if (files.length > 10000) throw Error('Choose a folder with at most 10,000 files.');
    const paths = new Map(),
      problems = [],
      roles = new Map(),
      excluded = new Set();
    for (const file of files) {
      const path = (file.webkitRelativePath || file.name).normalize('NFC');
      if (path.split('/').some((p) => p.startsWith('.') || p === '__MACOSX')) continue;
      if (!safePath(path) || paths.has(path)) throw Error('Duplicate or invalid relative path: ' + path);
      paths.set(path, file);
    }
    const add = (role, path, file) => {
      if (!roles.has(role)) roles.set(role, []);
      roles.get(role).push({ path, file });
      excluded.add(file);
    };
    for (const [path, file] of paths) {
      const role = roleName(file.name);
      if (role) add(role, path, file);
    }
    const manifests = [...paths].filter(([, f]) => f.name.toLowerCase() === 'library.json');
    if (manifests.length > 1) throw Error('More than one library.json. Select one master folder.');
    if (manifests.length) {
      const [path, file] = manifests[0];
      const data = await manifest(file);
      if (
        data?.schema_version !== 1 ||
        !data.assets ||
        typeof data.assets !== 'object' ||
        Array.isArray(data.assets)
      )
        throw Error('library.json needs schema_version 1 and an assets object.');
      for (const role of ['engine', 'left', 'right', 'shift', 'coasting', 'midi', 'x1.5', 'x2', 'x2.5']) {
        const ref = role.startsWith('x') ? data.assets.extended?.[role.slice(1)] : data.assets[role];
        if (ref === undefined) continue;
        roles.set(role, []);
        try {
          add(role, parent(path) + ref, resolve(paths, path, ref));
        } catch (e) {
          problems.push(role + ' · ' + e.message);
        }
      }
    }
    for (const role of ['engine', 'left', 'right']) {
      if (roles.get(role)?.length > 1) {
        problems.push(role + ' · ambiguous filenames. Use explicit library.json paths.');
        roles.set(role, []);
      }
    }
    const skipTree = [...paths]
      .filter(([p, f]) => ['engine.json', 'instrument.json'].includes(f.name.toLowerCase()) && parent(p))
      .map(([p]) => parent(p));
    const loose = new Map();
    for (const [path, file] of paths) {
      if (
        !audioFile(path) ||
        excluded.has(file) ||
        skipTree.some((root) => path.startsWith(root)) ||
        /(^|\/)(?:03_Rail_Acoustics_R2|Rail_Acoustic_Library_R2)(?:\/|$)/i.test(path)
      )
        continue;
      const folder = parent(path);
      if (!loose.has(folder)) loose.set(folder, []);
      loose.get(folder).push({ path, file });
    }
    await noteTables(paths, loose, problems);
    return { paths, roles, loose, problems };
  }

  function choose(entries, wanted, held, limit, overrides, hysteresis, roundRobin = 0, velocity = 96) {
    let best = null,
      bestCost = Infinity,
      heldCost = Infinity;
    for (const e of entries) {
      const root = overrides[e.key] ?? e.root;
      if (!validHz(root) || (validHz(e.low) && wanted < e.low) || (validHz(e.high) && wanted > e.high))
        continue;
      const shift = cents(wanted, root);
      if (Math.abs(shift) > limit) continue;
      const cost = Math.abs(cents(wanted, overrides[e.key] ?? e.nominal ?? root));
      if (e.key === held?.key) heldCost = cost;
      if (
        cost < bestCost - 1e-8 ||
        (Math.abs(cost - bestCost) <= 1e-8 && root < (overrides[best.key] ?? best.root))
      ) {
        best = e;
        bestCost = cost;
      }
    }
    if (!best) return null;
    if (heldCost <= bestCost + hysteresis) return held;
    const group = entries.filter((e) => {
      const root = overrides[e.key] ?? e.root;
      return (
        validHz(root) &&
        (overrides[e.key] ?? e.nominal ?? root) === (overrides[best.key] ?? best.nominal ?? best.root) &&
        Math.abs(cents(wanted, root)) <= limit &&
        !(validHz(e.low) && wanted < e.low) &&
        !(validHz(e.high) && wanted > e.high)
      );
    });
    const distance = (e) =>
      e.velocity === null || e.velocity === undefined ? 128 : Math.abs(e.velocity - velocity);
    group.sort(
      (a, b) => distance(a) - distance(b) || (a.variation || 0) - (b.variation || 0) || order(a.key, b.key)
    );
    const eligible = group.filter((e) => distance(e) === distance(group[0]));
    return eligible[roundRobin % eligible.length] || best;
  }
  return {
    hz,
    midi,
    filename,
    roleName,
    audioFile,
    variant,
    embedded,
    choose,
    cents,
    validHz,
    digest,
    hashText,
    order,
    plan,
    parent,
    resolve,
    manifest
  };
})();
