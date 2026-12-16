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
      .map(([a, b]) => '<option value="' + a + '" ' + (a === v ? 'selected' : '') + '>' + esc(b) + '</option>')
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
    fmt(v, ['min', 'max'].includes(k) ? 9 : 4) +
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
    esc(l ? 'Cable' : k === 'coupling' ? reedOwnerLabel(n) + ' · Reed coupling' : spec[k][0]) +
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
    if (k === 'coupling') {
      h += '<button class="wide" id="inspectReedControl">Control existing</button>' +
        reedRelationships(n) +
        dropdown('pitchBypass', 'Dynamic pitch offset', { off: 'Use cable', on: 'Bypass · 0 cents' }, p.pitchBypass ? 'on' : 'off') +
        param('primary', 'Primary trim') +
        param('fill', 'Extension fill') +
        param('harmonic', 'Harmonic ratio', 0.5) +
        param('cylinders', 'Firing cylinders', 1) +
        param('centsShift', 'Detune · cents', 1) +
        [
          ['fold', 'Fold foundation'],
          ['pressure', 'Pedal expression'],
          ['notes', 'Quantize notes']
        ]
          .map(([key, label]) => dropdown(key, label, { on: 'On', off: 'Off' }, p[key] ? 'on' : 'off'))
          .join('') +
        diag('Pressure / fill', '—', 'expression40') +
        diag('Texture seed', driveSeed);
    } else if (isRegister(n)) {
      h +=
        param('level', 'Register trim') +
        diag('Bank', esc(binding(n))) +
        '<button id="bankDrive" class="wide">Change sound</button>' +
        diag('Start offset', '—', 'offset40');
    } else if (k === 'motor') {
      h +=
        param('level', 'Level') +
        dropdown(
          'extended',
          'Redline',
          { off: '6,500 RPM', on: 'Extended · 10,000 RPM' },
          p.extended ? 'on' : 'off'
        ) +
        diag('Renderer', '—', 'renderer40') +
        section('Engine recording') +
        diag('Source', esc(engineLabel(p.source))) +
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
    } else if (centsMath.includes(k)) {
      h += diag('Arithmetic', '—', 'centsArithmetic') +
        dropdown('bypass', 'Arithmetic', { off: 'Process', on: 'Bypass second input' }, p.bypass ? 'on' : 'off');
    } else if (k === 'map') {
      const f = srcOf(id, 'Value');
      h +=
        section('Input · ' + (f ? unitLabel(plan.types.get(f.id)) : 'unconnected')) +
        '<div class="row">' +
        field('min', 'From', p.min, ...limits.min, 0.000001, true).replace('disabled', '') +
        field('max', 'To', p.max, ...limits.max, 0.000001, true).replace('disabled', '') +
        '</div>' +
        diag('Input bounds', p.autoIn ? 'Automatic on connect' : 'Saved / manual') +
        (f
          ? diag(
              'Suggested source',
              rangeOf(f, p.rateMode)
                .map((x) => fmt(x, 6))
                .join(' to ')
            ) + '<button id="fitInput" class="wide">Fit to source</button>'
          : '') +
        (f?.k === 'rate'
          ? dropdown(
              'rateMode',
              'Rate response',
              { legacy: 'Linear · saved endpoints', ...rateModes },
              p.rateMode || 'legacy'
            ) +
            diag('Sensitivity', fmt(p.min, 6) + ' to ' + fmt(p.max, 6) + ' ' + rateUnit) +
            diag('Neutral output', fmt(mappedValue(p, 0), 4))
          : '') +
        diag('Incoming', '—', 'mapInput') +
        diag('Clamp', '—', 'mapClamp');
      const u = plan.types.get(id),
        ds = g.links.find((l) => l.a === id);
      const rng = ds ? socketRange(by(ds.b), ds.i, 'permitted') : limits.lo;
      // Older maps can intentionally exceed the destination, whose own clamp still applies.
      const editRange = [Math.min(rng[0], p.lo, p.hi), Math.max(rng[1], p.lo, p.hi)];
      h +=
        section('Output · ' + unitLabel(u)) +
        dropdown('mapUnit', 'Output unit', { auto: 'Follow destination', cents: 'Cents', Ratio: 'Ratio', RPM: 'RPM' }, p.unit || 'auto') +
        diag('Destination range', rng.join(' to ')) +
        diag('Output bounds', p.autoOut ? 'Automatic' : 'Saved / manual') +
        dropdown('bypass', 'Map', { off: 'Process', on: 'Bypass · use destination default' }, p.bypass ? 'on' : 'off') +
        (u === 'cents' ? diag('Low / high', fmt(p.lo / 100, 3) + ' / ' + fmt(p.hi / 100, 3) + ' semitones') : '') +

        param('lo', 'Low', u === 'Degree' || u === 'Hz' ? 1 : 0.01, '', editRange) +
        param('hi', 'High', u === 'Degree' || u === 'Hz' ? 1 : 0.01, '', editRange);
    } else if (k === 'voice') {
      h += diag(
        'Level control',
        srcOf(id, 'Level')
          ? esc(graphTitle(srcOf(id, 'Level'))) + ' → multiplier'
          : 'Local trim · connect a ratio to Level'
      );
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
  if (n.k === 'map' && !l) {
    const links = g.links.map((w, index) => ({ w, index })).filter(({ w }) => w.a === id);
    if (links.length)
      h +=
        section('Destinations') +
        links
          .map(
            ({ w, index }) =>
              '<button class="wide" data-inspect-link="' +
              index +
              '">' +
              esc(componentLabel(by(w.b)) + ' · ' + w.i) +
              '</button>'
          )
          .join('');
  }
  if (n.auto && !l)
    h +=
      '<button id="retain" class="wide" title="Keep this component when its instrument is removed">Keep as independent node</button>';
  el.innerHTML = h;
  for (const b of all('[data-inspect-link]', el)) b.onclick = () => select(id, g.links[+b.dataset.inspectLink]);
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
  if ($('bankDrive')) $('bankDrive').onclick = () => driveOptions(n.id);
  if ($('inspectReedControl')) $('inspectReedControl').onclick = () => controlExisting(n.id);
  bindReedRelationships(el);
  for (const key of ['fold', 'notes', 'pressure', 'extended', 'pitchBypass', 'bypass']) bind(key, (v) => (n.p[key] = v === 'on'));
  if ($('mapUnit')) $('mapUnit').onchange = (e) => change(() => {
    const unit = e.target.value;
    if (unit === 'auto') delete p.unit;
    else p.unit = unit;
  });
  if ($('extended')) $('extended').disabled = live() || !!busy;
  if ($('chooseBank')) $('chooseBank').onclick = () => openLibrary('choose', n);
  if ($('fitInput'))
    $('fitInput').onclick = () =>
      change(() => {
        p.autoIn = true;
        fitMapInput(n, srcOf(id, 'Value'));
      });
  bind('rateMode', (mode) => {
    if (mode === 'legacy') {
      delete p.rateMode;
      p.autoIn = false;
    } else {
      p.rateMode = mode;
      if (p.autoIn) fitMapInput(n, srcOf(id, 'Value'));
    }
  });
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
    if (a?.k === 'map' && a.p.autoOut) a.p.hi = p.cents.length;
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
      if (k === 'map') p[['min', 'max'].includes(key) ? 'autoIn' : 'autoOut'] = false;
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
  refreshReedRelationships();
  if ($('tracebody')) $('tracebody').innerHTML = trace();
  let n = by(selected);
  if (!n || !$('numeric')) return;
  $('numeric').textContent = val(n);
  if ($('centsArithmetic')) {
    const add = n.k === 'addCents';
    const a = from(n, add ? 'A' : 'Offset', 0), b = from(n, add ? 'B' : 'Depth', add ? 0 : 1);
    $('centsArithmetic').textContent = fmt(a, 2) + ' cents ' + (add ? '+ ' : '× ') + fmt(b, 3) +
      (add ? ' cents' : ' ratio') + ' → ' + centsText(values.get(n.id)) + (n.p.bypass ? ' · Bypassed' : '');
  }
  if ($('mapInput')) {
    const f = srcOf(n.id, 'Value'),
      raw = values.get(f?.id);
    const x = f?.k === 'rate' ? mapRate(raw, n.p.rateMode) : raw;
    $('mapInput').textContent =
      fmt(raw, 6) +
      (f ? ' ' + unitLabel(plan.types.get(f.id)) : '') +
      (Number.isFinite(x) && x !== raw ? ' → ' + fmt(x, 6) : '');
    $('mapClamp').textContent = !Number.isFinite(x)
      ? 'No input'
      : x < Math.min(n.p.min, n.p.max) || x > Math.max(n.p.min, n.p.max)
        ? 'Saturated at endpoint'
        : 'Within range';
  }
  if ($('bankReading')) $('bankReading').textContent = bankReading(n);
  let route = plan.paths.has(wireSel?.b ?? n.id);
  const issue = pathIssue(n, wireSel);
  if ($('actualRpm')) {
    $('actualRpm').textContent = fmt(vehicle.rpm, 0);
    $('opening').textContent = fmt(100 * vehicle.rawThrottle, 0) + ' → ' + fmt(100 * vehicle.throttle, 1) + '%';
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
        : dst.k === 'coupling' && wireSel.i === pitchPort ? centsText(values.get(dst.id)?.offset ?? 0)
          : dst.k === 'coupling' && wireSel.i === levelPort ? fmt((values.get(dst.id)?.level ?? 1) * 100) + '%'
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
  if ($('expression40')) {
    const v = values.get(n.id);
    $('expression40').textContent = v ? fmt(v.expression, 3) + ' / ' + fmt(v.weight, 4) : 'Stopped';
  }
  if ($('offset40')) $('offset40').textContent = fmt(rack.get(n.id)?.current?.offset, 3) + ' s';
  if ($('renderer40'))
    $('renderer40').textContent =
      binding(n) + ' ' + (engineFrame?.audio.actual ? engineFrame.audio.motion : '');
  if ($('hits')) $('hits').textContent = pulseCount;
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
    instrumentStatuses(
      g.nodes.filter((n) => sounds.includes(n.k)),
      'trace'
    ) +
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
