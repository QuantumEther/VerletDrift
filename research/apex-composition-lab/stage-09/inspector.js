const section = (t) => '<div class="section">' + t + '</div>',
  diag = (t, v, id = '') =>
    '<div class="diag"><span>' + t + '</span><b ' + (id ? 'id="' + id + '"' : '') + '>' + v + '</b></div>';
function dropdown(id, label, o, v) {
  return (
    '<label class="field">' +
    label +
    '<select id="' +
    id +
    '">' +
    Object.entries(o)
      .map(
        ([a, b]) => '<option value="' + a + '" ' + (a === v ? 'selected' : '') + '>' + esc(b) + '</option>'
      )
      .join('') +
    '</select></label>'
  );
}
function field(k, label, v, lo, hi, step = 0.01, disabled = false) {
  return (
    '<label class="field"><span>' +
    label +
    '<input aria-label="' +
    label +
    '" type="number" data-field="' +
    k +
    '" min="' +
    lo +
    '" max="' +
    hi +
    '" step="' +
    step +
    '" value="' +
    fmt(v, 4) +
    '" ' +
    (disabled ? 'disabled' : '') +
    '></span>' +
    (disabled
      ? ''
      : '<input type="range" aria-label="Adjust ' +
        label +
        '" data-field="' +
        k +
        '" min="' +
        lo +
        '" max="' +
        hi +
        '" step="' +
        step +
        '" value="' +
        v +
        '">') +
    '</label>'
  );
}
function bindFields(root, f) {
  let prev;
  for (const el of all('[data-field]', root)) {
    progress(el);
    el.oninput = () => {
      if (el.type === 'number') return;
      if (!prev) prev = snapshot();
      f(el.dataset.field, +el.value, false);
      progress(el);
      root.querySelector('[data-field="' + el.dataset.field + '"][type=number]').value = el.value;
    };
    el.onchange = () => {
      if (!prev) prev = snapshot();
      let v = clamp(el.valueAsNumber || 0, +el.min, +el.max);
      f(el.dataset.field, v, true);
      push(prev);
      prev = null;
    };
    if (el.type === 'number')
      el.onkeydown = (e) => {
        if (e.key === 'Enter') el.blur();
      };
  }
}
function remove() {
  if (wireSel) {
    let w = wireSel;
    change(() => {
      releaseAutomation(w.b);
      releaseAutomation(w.a);
      g.links = g.links.filter((l) => l !== w);
    });
    return;
  }
  if (assembly(selected)) {
    const ids = [...assembly(selected).members];
    change(() => removeNodes(ids, true));
  } else if (by(selected)) change(() => removeNodes([selected]));
}
function inspect() {
  const el = $('inside'),
    n = by(selected),
    scroll = el.scrollTop;
  if (assembly(selected)) return inspectAssembly(assembly(selected));
  if (!n) {
    el.innerHTML =
      '<h2>Choose a node</h2><p>Press Add node to choose a source, effect or output. Connect its colored sockets.</p>';
    return;
  }
  let { id, k, p } = n,
    l = wireSel;
  const audible = cls(out(n)) === 'ac',
    c = cls(out(n));
  let h =
    '<h2 class="' +
    c +
    '">' +
    icon(spec[k][3], 21) +
    esc(l ? 'Cable' : spec[k][0]) +
    '</h2><p>' +
    esc(l ? graphTitle(n) + ' → ' + graphTitle(by(l.b)) + ' / ' + l.i : nodeDescription(k)) +
    '</p>';
  function param(key, label, step = 0.01, port = '', r = limits[key]) {
    let f = srcOf(id, port);
    return f
      ? section(label) +
          diag('Driven by', esc(graphTitle(f))) +
          '<button class="wide" data-jump="' +
          f.id +
          '">Edit source</button>'
      : '<div class="pinField">' +
          field(key, label, p[key], r[0], r[1], step) +
          (pinnable(n, key) ? pinHTML(id, key) : '') +
          '</div>';
  }
  if (!l) {
    if (k === 'motor') {
      h +=
        param('level', 'Level') +
        section('Engine recording') +
        diag('Source', esc(p.source.name)) +
        (sameSource(decodedAsset, p.source)
          ? diag('Recording', fmt(sourceInfo.duration, 3) + ' s · ' + sourceInfo.rate + ' Hz')
          : '') +
        (live() || busy
          ? '<p>Stop to change the recording.</p>'
          : '<button id="chooseEngine" class="wide">' +
            icon('record') +
            (missing() ? 'Relink WAV' : 'Load engine WAV') +
            '</button><p>Original 92.107 s WAV · stays on this device.</p>' +
            (p.source.kind === 'file'
              ? '<button id="demoEngine" class="wide">Use generated demo</button>'
              : '')) +
        diag('RPM', '—', 'actualRpm') +
        diag('Pedal → opening', '—', 'opening') +
        diag('Clutch travel', '—', 'travel');
    } else if (k === 'mix') {
      h +=
        dropdown('monitorMix', 'Monitor', { '': 'Both', a: 'Input A', b: 'Input B' }, p.listen) +
        param('a', 'A · ' + esc(branchName(n, 'a'))) +
        param('b', 'B · ' + esc(branchName(n, 'b'))) +
        diag('A after level', '—', 'meterA') +
        diag('B after level', '—', 'meterB');
    } else if (k === 'scale') {
      let key = Object.keys(scales).find((a) => JSON.stringify(scales[a]) === JSON.stringify(p.cents));
      h += dropdown(
        'scaleSelect',
        'Tuning',
        {
          rast: 'Rast',
          hijaz: 'Hijaz',
          custom: 'Phase IV · custom',
          ...(!key ? { edited: 'Edited intervals' } : {})
        },
        key || 'edited'
      );
      h += dropdown(
        'tonic',
        'Tonic',
        Object.fromEntries(
          [...Array.from({ length: 49 }, (_, i) => C1 * 2 ** (i / 12)), p.root].map((hz) => [
            String(hz),
            note(hz) + '   ·   ' + fmt(hz, 2) + ' Hz'
          ])
        ),
        String(p.root)
      );
      h +=
        section('Intervals · cents') +
        p.cents
          .map(
            (v, i) =>
              '<div class="tune"><button data-degree="' +
              i +
              '" ' +
              (!playableScales().includes(n) ? 'disabled' : '') +
              '>' +
              (i + 1) +
              '</button>' +
              (i === 0
                ? '<span class="help">Fixed tonic</span><span class="small">0 ¢</span>'
                : '<input aria-label="Tune degree ' +
                  (i + 1) +
                  '" type="range" min="' +
                  (p.cents[i - 1] + 1) +
                  '" max="' +
                  ((p.cents[i + 1] ?? 1200) - 1) +
                  '" value="' +
                  v +
                  '" data-field="d' +
                  i +
                  '"><input aria-label="Degree ' +
                  (i + 1) +
                  ' cents" type="number" min="' +
                  (p.cents[i - 1] + 1) +
                  '" max="' +
                  ((p.cents[i + 1] ?? 1200) - 1) +
                  '" value="' +
                  v +
                  '" data-field="d' +
                  i +
                  '">') +
              '</div>'
          )
          .join('');
    } else if (k === 'map') {
      const f = srcOf(id, 'Value');
      h +=
        section('Input · ' + (f ? plan.types.get(f.id) : 'unconnected')) +
        '<div class="row">' +
        field('min', 'From', p.min, -20000, 20000, 1, true).replace('disabled', '') +
        field('max', 'To', p.max, -20000, 20000, 1, true).replace('disabled', '') +
        '</div>';
      const u = plan.types.get(id),
        ds = g.links.find((l) => l.a === id);
      const rng =
        u === 'Hz'
          ? [16, 16000]
          : u === 'Degree'
            ? [0, ds ? by(ds.b).p.cents.length : 7]
            : ranges[u] || [-1000, 1000];
      h +=
        section('Output · ' + u) +
        param('lo', 'Low', u === 'Degree' || u === 'Hz' ? 1 : 0.01, '', rng) +
        param('hi', 'High', u === 'Degree' || u === 'Hz' ? 1 : 0.01, '', rng);
    } else if (k === 'voice') {
      h += dropdown(
        'sound',
        'Recording',
        {
          Authority: (assets.private ? 'Bayan' : 'Generated') + ' · Authority',
          Natural: (assets.private ? 'Bayan' : 'Generated') + ' · Natural',
          Blip: 'Demo · engine blip',
          ...(userSample ? { Local: userSample.name } : {}),
          ...(isBank(n) ? { Bank: n.p.bankRef.name } : {})
        },
        p.sound
      );
      h +=
        '<div class="row"><button id="chooseBank">' +
        icon('bank') +
        'Choose bank</button>' +
        '<button id="importAudio" title="One audio clip from 25 ms to 30 s">' +
        icon('record') +
        'Load one sample</button></div>';
      if (isBank(n)) {
        const b = bankFor(n);
        h +=
          '<p id="bankReading" class="bank-reading">' +
          esc(bankReading(n)) +
          '</p><details><summary>Advanced</summary>' +
          dropdown(
            'bankMode',
            'Playback',
            {
              sustain: 'Prepared sustain',
              once: 'One shot',
              ...(b && ['left', 'right'].includes(b.kind) ? { original: 'Original loop' } : {})
            },
            p.bankMode
          ) +
          field('bankSpan', 'Max shift · cents', p.bankSpan, 0, 2400, 1) +
          field('bankVelocity', 'Sample velocity', p.bankVelocity, 1, 127, 1) +
          '</details>';
      }
      if (p.sound !== 'Local' && !isBank(n)) h += diag('Sample root', fmt(p.root, 3) + ' Hz');
      if (p.sound === 'Local') h += param('root', 'Sample root · Hz', 0.01);
      h += param('hz', 'Pitch · Hz', 0.1, 'Pitch') + param('level', 'Amplitude');
    } else if (k === 'filter') h += param('cut', 'Cutoff · Hz', 1, 'Cutoff') + param('q', 'Resonance', 0.05);
    else if (k === 'osc')
      h +=
        dropdown(
          'waveType',
          'Waveform',
          { sine: 'Sine', triangle: 'Triangle', sawtooth: 'Sawtooth', square: 'Square' },
          p.wave
        ) +
        param('hz', 'Pitch · Hz', 1, 'Pitch') +
        param('level', 'Amplitude');
    else if (k === 'engine') h += param('rpm', 'RPM', 1, 'RPM') + param('level', 'Amplitude');
    else if (k === 'pan') h += param('pan', 'Position', 0.01, 'Pan') + param('wet', 'Reflection');
    else if (k === 'gain') h += param('gain', 'Level', 0.01, 'Level');
    else if (k === 'edge')
      h +=
        dropdown(
          'direction',
          'Direction',
          { press: 'Press', release: 'Release' },
          p.release ? 'release' : 'press'
        ) +
        param('limit', 'Threshold · /s', 0.1) +
        param('cool', 'Cooldown · seconds', 0.01);
    else if (pedals.includes(k)) h += testControl(n);
  }
  h += section('Live signal') + diag('Current value', '—', 'numeric') + diag('Output path', '—', 'route');
  if (audible)
    h +=
      diag('Applied', '—', 'applied') +
      diag('Signal peak', '—', 'signal') +
      '<canvas id="probe"></canvas><div class="row"><button id="solo">' +
      (id === solo && !soloSource ? 'End monitor' : sounds.includes(k) ? 'Audition raw' : 'Monitor node') +
      '</button><button id="mute" class="' +
      (n.mute ? 'on' : '') +
      '">' +
      (n.mute ? 'Unmute' : 'Mute') +
      '</button></div>';
  if (l)
    h +=
      diag('Destination', esc(graphTitle(by(l.b)))) +
      diag('Input', l.i) +
      diag('At destination', '—', 'receiving');
  else {
    for (const [i, t] of Object.entries(ins(n))) {
      let a = srcOf(id, i);
      h += diag(i, a ? esc(graphTitle(a)) : i === 'In' || k === 'map' ? 'Unconnected' : 'Local');
    }
    if (k === 'edge') h += diag('Events', '0', 'hits');
    if (k === 'voice' && srcOf(id, 'Strike')) h += '<button id="hit" class="wide">Test hit</button>';
  }
  h +=
    section('Edit') +
    '<button class="trash wide" id="del">' +
    (l ? 'Disconnect cable' : 'Remove node') +
    '</button>';
  if (!room && !l && cls(out(n)) !== 'ac') {
    const owners = ownersOf(n);
    if (owners.length)
      h =
        section(owners.length > 1 ? 'Shared by' : 'Instrument') +
        owners
          .map((a) => '<button class="wide" data-jump="' + a.id + '">' + esc(a.name) + '</button>')
          .join('') +
        h;
  }
  if (n.auto && !l)
    h +=
      '<button id="retain" class="wide" title="Keep this component when its instrument is removed">Keep as independent node</button>';
  el.innerHTML = h;
  if ($('retain'))
    $('retain').onclick = () =>
      change(() => {
        delete n.auto;
      });
  bindParameters(el);
  bindTest(n);
  el.scrollTop = scroll;
  const bind = (id, fn) => {
    if ($(id)) $(id).onchange = (e) => change(() => fn(e.target.value));
  };
  if ($('chooseBank')) $('chooseBank').onclick = () => openLibrary('choose', n);
  bind('monitorMix', (x) => (p.listen = x));
  bind('bankMode', (x) => {
    p.bankMode = x;
  });
  bind('sound', (x) => {
    if (x === 'Bank') return;
    delete p.bankRef;
    delete p.bankRoots;
    delete p.bankPitch;
    delete p.bankMode;
    delete p.bankSpan;
    delete p.bankVelocity;
    p.sound = x;
    p.root = x === 'Local' ? userSample.root : C1;
  });
  bind('waveType', (x) => (p.wave = x));
  bind('direction', (x) => (p.release = x === 'release'));
  bind('scaleSelect', (x) => {
    if (!scales[x]) return;
    p.name = x[0].toUpperCase() + x.slice(1);
    p.cents = copy(scales[x]);
    degree = 0;
    if (/^Maqam /.test(g.name)) g.name = 'Maqam ' + p.name;
    const a = srcOf(id, 'Degree');
    if (!a) p.degree = 0;
    if (a?.k === 'keys') a.p.degree = 0;
    if (a?.k === 'map') a.p.hi = p.cents.length;
  });
  bind('tonic', (v) => (p.root = +v));
  all('[data-degree]', el).forEach(
    (b) =>
      (b.onclick = () => {
        choosePads(id);
        one(+b.dataset.degree);
      })
  );
  all('[data-jump]', el).forEach(
    (b) =>
      (b.onclick = () => {
        if (room && !assembly(room).members.includes(b.dataset.jump)) home();
        focusNode(viewId(b.dataset.jump));
      })
  );
  bindFields(el, (key, v, final) => {
    let cents = key.startsWith('d'),
      old = cents ? p.cents[+key.slice(1)] : p[key];
    const put = (x) => {
      if (cents) p.cents[+key.slice(1)] = x;
      else p[key] = x;
    };
    put(v);
    try {
      const c = compile(g);
      if (k === 'scale' || k === 'edge') plan.ops.set(n.id, c.ops.get(n.id));
      if (cents) {
        p.name = 'Edited';
        if (/^Maqam /.test(g.name)) g.name = 'Maqam · edited';
        renderedKeys();
      }
      compute();
      refreshParameters();
    } catch (e) {
      put(old);
      warn(e.message);
    }
    if (final) {
      if (k === 'scale') render();
      else if (!['bankSpan', 'bankVelocity'].includes(key)) inspect();
    }
  });
  $('del').onclick = remove;
  if ($('hit'))
    $('hit').onclick = () => {
      play();
      strike(n);
    };
  if ($('chooseEngine')) $('chooseEngine').onclick = () => $('engineFile').click();
  if ($('demoEngine')) $('demoEngine').onclick = () => change(() => (n.p.source = copy(demoSource)));
  if ($('importAudio')) $('importAudio').onclick = () => $('samplefile').click();
  if ($('solo')) $('solo').onclick = () => isolate(id);
  if ($('mute')) $('mute').onclick = () => change(() => (n.mute = !n.mute));
  updateInspector();
}
function updateInspector() {
  let n = by(selected);
  if (!n || !$('numeric')) return;
  $('numeric').textContent = val(n);
  if ($('bankReading')) $('bankReading').textContent = bankReading(n);
  let route = plan.paths.has(wireSel?.b ?? n.id);
  const issue = pathIssue(n, wireSel);
  if ($('actualRpm')) {
    $('actualRpm').textContent = fmt(vehicle.rpm, 0);
    $('opening').textContent =
      fmt(100 * vehicle.rawThrottle, 0) + ' → ' + fmt(100 * vehicle.throttle, 1) + '%';
    $('travel').textContent = fmt(vehicle.clutch * 100, 0) + '%';
  }
  if ($('meterA'))
    for (const side of ['a', 'b'])
      $('meter' + side.toUpperCase()).textContent = levelDB(peak(rack.get(n.id)?.[side + 'Meter']));
  if ($('receiving') && wireSel) {
    const dst = by(wireSel.b);
    $('receiving').textContent =
      dst.k === 'mix'
        ? levelDB(peak(rack.get(dst.id)?.[wireSel.i.toLowerCase() + 'Meter']))
        : cls(out(dst)) === 'ac'
          ? applied(dst)
          : val(dst);
  }
  $('route').textContent =
    issue || (solo === n.id ? 'Solo' : !route ? 'Disconnected' : n.mute ? 'Muted' : 'Connected');
  $('route').className = route && !n.mute && !issue ? 'good' : 'bad';
  if ($('signal')) {
    $('signal').textContent = levelDB(peaks.get(n.id));
    $('applied').textContent = applied(n);
    plotWave($('probe'), rack.get(n.id)?.meter?.buf || [], '#62dfbf', false);
  }
  if ($('hits')) $('hits').textContent = pulseCount;
  if ($('tracebody')) $('tracebody').innerHTML = trace();
}
function trace() {
  return (
    section('Listening path') +
    '<p class="' +
    (silence() ? 'bad' : 'good') +
    '">' +
    esc($('status').textContent) +
    '</p>' +
    diag('Master', fmt(volume * 100) + '%') +
    diag('Measured final peak', levelDB(peak(finalMeter))) +
    section('Evaluation order') +
    plan.order
      .map((n) =>
        diag(
          esc(graphTitle(n)) + (plan.paths.has(n.id) ? '' : ' · detached'),
          esc(val(n)) + (cls(out(n)) === 'ac' && n.k !== 'out' ? ' / ' + levelDB(peaks.get(n.id)) : '')
        )
      )
      .join('') +
    section('Processing') +
    '<p>' +
    (live() ? 'Measured vehicle signals' : 'Vehicle stopped') +
    ' → graph → master → limiter. Peaks are measured before your device volume. Local sample playback uses the root pitch set in Sampler.</p>'
  );
}

function nodeDescription(k) {
  if (!pedals.includes(k) || ['demand', 'gear'].includes(k)) return spec[k][4];
  return {
    rpm: 'Measured engine speed in RPM. Use W to rev. The stock idle is 930 RPM and redline is 6,500 RPM.',
    speed: 'Measured road speed in km/h. Select a gear to accelerate.',
    throttle: 'Actual engine opening, 0 to 100%. The pedal request precedes the opening.',
    brake: 'Brake demand · hold S for 100%.',
    clutch: 'Measured clutch travel · hold A to disengage fully.'
  }[k];
}
function branchIssue(mix, side) {
  let n = srcOf(mix.id, side.toUpperCase()),
    label = branchName(mix, side);
  if (!mix.p[side]) return label + ' level is zero. Raise it in Mix.';
  while (n) {
    if (n.mute) return graphTitle(n) + ' is muted. Select it to unmute.';
    if ((n.k === 'gain' && !values.get(n.id)) || n.p.level === 0) return graphTitle(n) + ' level is zero.';
    if (n.k === 'voice' && srcOf(n.id, 'Strike') && !rack.get(n.id)?.voice)
      return 'Waiting for trigger · press Test hit.';
    if (sounds.includes(n.k) || n.k === 'mix') return '';
    n = srcOf(n.id, 'In');
  }
  return label + ' needs an audio cable.';
}
function pathIssue(n, wire) {
  if (!volume) return 'Raise master';
  if (ctx?.state === 'suspended') return 'Audio suspended';
  if (n.k === 'motor' && missing()) return 'Relink WAV';
  if (n.k === 'motor' && !live()) return 'Start engine';
  if (n.k === 'voice' && samplerIssue(n)) return samplerIssue(n);
  if (n.k === 'voice' && srcOf(n.id, 'Strike') && !rack.get(n.id)?.voice) return 'Waiting for trigger';
  function walk(a, edge) {
    if (a.mute) return 'Unmute ' + graphTitle(a);
    if (a.p.level === 0 || (a.k === 'gain' && !values.get(a.id))) return 'Zero gain · ' + graphTitle(a);
    if (a.id === (solo || plan.master?.id)) return '';
    const next = edge ? [edge] : g.links.filter((l) => l.a === a.id);
    if (!next.length) return solo ? 'Outside solo' : 'Disconnected';
    const issues = next.map((l) => {
      const dest = by(l.b),
        side = l.i.toLowerCase();
      if (dest.k === 'mix') {
        if (dest.p.listen && dest.p.listen !== side) return 'Isolated · choose Both';
        if (!dest.p[side]) return 'Zero gain · Mix ' + l.i;
      }
      return walk(dest);
    });
    return issues.includes('') ? '' : issues[0];
  }
  return walk(n, wire);
}
