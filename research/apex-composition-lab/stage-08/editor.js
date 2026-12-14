// One authoring layer over the two native graph stores. Draft edits are plain
// existing preset records. No runtime state or cable coefficient is persisted here.
(() => {
  'use strict';
  const h = window.stage8Canvas,
    s = h.studio(),
    q = window.ApexQuantities;
  const model = window.ApexStudioModel,
    ops = window.ApexOperations,
    time = window.ApexTemporal;
  const byId = (id) => document.getElementById(id);
  const el = (tag, text, props = {}) =>
    Object.assign(document.createElement(tag), props, text == null ? {} : { textContent: text });
  const button = (text, onclick) => el('button', text, { type: 'button', onclick });
  const vehicle = { throttle: 'throttle', rpm: 'rpmRaw', speed: 'speedPhysical', load: 'engineLoad' };
  const stock = (id) => !s.nodes().has(id);
  const describe = (p) => [p.quantity || p.signalClass, p.unit].filter(Boolean).join(' · ');
  const decl = (p) => ({ quantity: p.quantity, unit: p.unit });
  const isNumber = (p) => p.dataType === 'float64' && p.quantity && q.units[p.unit];
  const limits = (p) =>
    p.range ||
    {
      rpm: [900, 6500],
      Hz: [150, 6000],
      semitones: [-12, 12],
      percent: [0, 100],
      'm/s': [0, 50],
      'km/h': [0, 180],
      m: [0, 10],
      'N·m': [0, 320]
    }[p.unit] || [0, 1];
  function inspect(id, key) {
    const node = s.nodes().get(id);
    return node ? q.studioPort(model, node, key) : h.wireQuantity(id, key);
  }
  function name(id) {
    const node = s.nodes().get(id);
    if (node && vehicle[node.kind] && !node.title) return model.types[node.kind].label + ' · instrument';
    return h.wireLabel(id).replace(/ · (WIRE19|Studio)/, '');
  }
  function family(type) {
    return (
      {
        Control: 'Signal or parameter',
        Node: 'Classic functions',
        'WIRE19 operators': 'Math',
        'WIRE19 temporal': 'Timing & memory',
        'Studio Vehicle': 'Instrument signals'
      }[type] || type.replace('Studio ', '')
    );
  }
  function catalog(rows) {
    const legacy = {
      map: 'Map Range · classic endpoints',
      units: 'Map to units · % input',
      magnitude: 'MagnitudeIn · global',
      rate: 'Rate of Change · classic',
      temporal: 'Memory · default timing',
      typedRate: 'Rate of Change · vehicle profiles'
    };
    const ranked = rows.map((row) => {
      let label = row.label,
        rank = 3;
      if (row.type === 'Control' && row.id === 'rbImprint') label = 'Spectral imprint amount';
      if (row.type === 'WIRE19 operators') rank = 1;
      if (row.type === 'Control' && h.wireSignals.has(row.id)) rank = 0;
      if (row.type === 'WIRE19 temporal') rank = 2;
      if (row.type === 'Node') {
        label = legacy[row.id] || row.label + ' · classic';
        rank = 6;
      }
      if (row.type === 'Studio Vehicle' && vehicle[row.id]) {
        label += ' · instrument only';
        rank = 5;
      }
      if (row.type === 'Studio Control')
        label =
          {
            map: 'Map Range · numeric / event',
            foundation: 'Constant · instrument',
            magnitude: 'MagnitudeIn · instrument'
          }[row.id] || label;
      return {
        ...row,
        label,
        rank,
        alias: row.label + ' ' + (row.id === 'gt' ? 'Compare' : row.id === 'sample' ? 'Player' : '')
      };
    });
    // Local math is useful inside reusable instruments. Keep it available
    // without giving it a second identical label in ordinary search.
    for (const [id, op] of Object.entries(ops.operations)) {
      ranked.push({ id, type: 'Instrument math', label: op.label + ' · instrument only', rank: 7 });
    }
    const query = byId('wireQuickSearch').value.trim().toLowerCase();
    for (const item of ranked) {
      const label = item.label.toLowerCase();
      if (label === query) item.rank = -2;
      else if (query && label.startsWith(query) && item.rank <= 1) item.rank = -1;
    }
    return ranked.sort((a, b) => a.rank - b.rank);
  }

  // Validate the complete draft before either evaluator sees a change.
  function draft() {
    const wire = h.wireExportGraph(),
      patch = structuredClone(s.data());
    let wireChanged = false,
      patchChanged = false;
    const acoustic = (id) => patch.nodes.find((node) => node.id === id);
    const controls = () => new Map(wire.nodes.map((node) => [node.id, node]));
    function quantity(id, key) {
      const node = acoustic(id);
      return node ? q.studioPort(model, node, key) : h.wireQuantity(id, key, controls());
    }
    function create(kind, config = {}, instrument = false) {
      if (instrument) {
        let n = 1;
        while (acoustic('e3-' + kind + n)) n++;
        const id = 'e3-' + kind + n;
        patch.nodes.push(model.make(id, kind, config));
        patch.groups.find((group) => group.id === s.location())?.members.push(id);
        patchChanged = true;
        return id;
      }
      const id = h.wireNewNodeId(wire, kind);
      wire.nodes.push(h.wireNodeConfig({ id, kind, ...config }));
      wireChanged = true;
      return id;
    }
    function configure(id, operation) {
      if (acoustic(id)) {
        acoustic(id).params.operation = ops.normalize(operation);
        patchChanged = true;
      } else {
        wire.nodes.find((node) => node.id === id).operation = ops.normalize(operation);
        wireChanged = true;
      }
    }
    function link(source, target, port) {
      const node = acoustic(target);
      if (!node && acoustic(source))
        throw Error('This source is local to the instrument. Use a vehicle signal or instrument-local math.');
      const binding = q.author(quantity(source), quantity(target, port));
      const graph = node ? patch : wire;
      graph.links.push({ source, target, port, ...(binding ? { binding } : {}) });
      if (node) patchChanged = true;
      else wireChanged = true;
    }
    function finish(focus) {
      const prepared = wireChanged ? h.wirePrepareGraph(wire) : null;
      const composition = s.prepare(patch, h.wireStockScope(prepared?.nodes));
      h.histCommit();
      if (patchChanged) s.restore(composition);
      if (prepared) h.wireApply(prepared);
      h.pickOperand(focus);
      h.histCommit();
      requestAnimationFrame(() => h.show(focus));
    }
    return { create, configure, link, finish };
  }

  const dialog = el('dialog', null, { id: 'a8Planner' });
  const notice = el('p', null, { role: 'alert' });
  document.body.append(dialog);
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('close', () => h.cancel());
  function sheet(title, detail) {
    const close = button('Close', () => dialog.close());
    const heading = el('header');
    heading.append(el('h2', title, { id: 'a8Title' }), close);
    dialog.setAttribute('aria-labelledby', 'a8Title');
    notice.textContent = '';
    dialog.replaceChildren(heading, el('p', detail), notice);
    if (!dialog.open) dialog.showModal();
  }
  function run(fn) {
    try {
      fn();
      dialog.close();
    } catch (e) {
      notice.textContent = e.message;
      notice.scrollIntoView({ block: 'nearest' });
    }
  }
  function confirm(text, fn) {
    const apply = button(text, () => run(fn));
    apply.id = 'a8Apply';
    dialog.append(apply);
  }
  function mapSheet(input, fixed, apply, detail = '') {
    sheet(
      'Map Range',
      detail + ' Set the two endpoint pairs. Values outside the input span clamp to the nearest endpoint.'
    );
    const choose = el('select', null, { ariaLabel: 'Output quantity' });
    const presets = [
      input,
      ...['Hz', 'ratio', 'semitones', 's', 'm', 'rpm', 'percent', 'scalar'].flatMap((unit) =>
        ops.quantityOptions(unit).map((quantity) => q.port({ unit, quantity }))
      )
    ];
    const targets = fixed
      ? [fixed]
      : presets.filter((p, i) => presets.findIndex((x) => describe(x) === describe(p)) === i);
    targets.forEach((p, i) => choose.add(new Option(describe(p), String(i))));
    choose.disabled = Boolean(fixed);
    const grid = el('div', null, { className: 'a8-range' });
    function field(title, value) {
      const label = el('label', title),
        box = el('input', null, { type: 'number', step: 'any', required: true, value });
      label.append(box);
      grid.append(label);
      return box;
    }
    const [a, b] = limits(input);
    const start = field('Input low · ' + input.unit, a),
      end = field('Input high · ' + input.unit, b);
    const low = field('Output low', 0),
      high = field('Output high', 1);
    choose.onchange = () => {
      const p = targets[choose.selectedIndex];
      [low.value, high.value] = p.quantity === 'Filter cutoff' ? [200, 8000] : limits(p);
    };
    choose.onchange();
    dialog.append(el('strong', describe(input) + ' → '), choose, grid);
    confirm('Apply mapping', () => {
      const numbers = [start, end, low, high].map((x) => x.valueAsNumber);
      if (!numbers.every(Number.isFinite) || numbers[0] === numbers[1])
        throw Error('Enter four numbers and distinct input endpoints.');
      const [fromLow, fromHigh, outLow, outHigh] = numbers;
      apply(
        ops.normalize({
          op: 'mapRange',
          ports: { a: decl(input), low: decl(targets[choose.selectedIndex]) },
          defaults: { fromLow, fromHigh, low: outLow, high: outHigh }
        })
      );
    });
  }
  function infer(op, p) {
    const ports = op === 'select' ? { yes: decl(p) } : { a: decl(p) };
    return ops.normalize({ op, ports, defaults: op === 'multiply' ? { b: 1 } : {} });
  }
  function diagnose(source, target, key, reason = h.rawError(source, target, key)) {
    const from = inspect(source),
      to = inspect(target, key);
    const type = q.classify(from, to).compatibility;
    if (!reason) return { reason: '', mode: type === 'convertible' ? 'Convert units' : 'Direct' };
    const fail = (message) => ({
      mode: 'Incompatible',
      reason:
        name(source) +
        ' (' +
        describe(from) +
        ') → ' +
        name(target) +
        ' / ' +
        key +
        ' (' +
        describe(to) +
        '). ' +
        message
    });
    if (source === target) return fail('Choose a different node to avoid a cycle.');
    if (source === 'boomQ' && to.unit === 'Q' && stock(target))
      return fail(
        'The global source stores Q as a scalar. Choose MagnitudeIn · instrument and select Q there.'
      );
    if (type === 'class')
      return fail(
        'Choose matching signal types. Boolean pulses and musical triggers use distinct clocks. Audio needs an audio input.'
      );
    const cross = !stock(source) && stock(target);
    const alias = cross && vehicle[s.nodes().get(source).kind];
    if (cross && !alias)
      return fail(
        'This instrument output cannot drive a global control. Use instrument math or a global source.'
      );
    const actual = alias || source;
    const node = h.wire.nodes.get(target) ?? s.nodes().get(target);
    const operation = node?.operation ?? node?.params?.operation;
    const routes = h.studioRoutes();
    const fresh =
      operation &&
      JSON.stringify(operation) === JSON.stringify(ops.configure(operation.op)) &&
      !routes.some((link) => link.target === target || link.source === target);
    const prefix = alias
      ? 'Use ' + name(alias) + ' from vehicle telemetry in place of this local signal. '
      : '';
    const propose = (mode, action) => ({ reason: '', mode, prefix, action, actual });
    if (alias && !h.rawError(alias, target, key)) return propose('Use vehicle signal', 'alias');
    if (fresh && key === 'a' && isNumber(inspect(actual))) {
      try {
        infer(operation.op, inspect(actual));
        return propose('Configure ' + ops.operations[operation.op].label, 'infer');
      } catch {
        /* Fixed-domain functions retain their own unit constraints. */
      }
    }
    if (
      ['semantic', 'dimension'].includes(type) &&
      isNumber(inspect(actual)) &&
      isNumber(to) &&
      !routes.some((link) => link.target === target && link.port === key)
    ) {
      const upstream = h.wire.nodes.get(actual)?.operation ?? s.nodes().get(actual)?.params.operation;
      if (
        upstream?.op === 'mapRange' &&
        !routes.some((link) => link.source === actual || (link.target === actual && link.port !== 'a'))
      )
        return propose('Set map output', 'retarget');
      return propose('Insert Map Range', 'insert');
    }
    if (type === 'magnitude') return fail('Insert MagnitudeIn and select the reference unit first.');
    return fail(reason + ' Check the input declaration, existing writer and signal direction.');
  }
  function offer(source, target, key, reason) {
    if (!reason) return false;
    const plan = diagnose(source, target, key, reason);
    if (!plan.action) {
      h.wireStatus(plan.reason);
      return true;
    }
    const from = inspect(plan.actual),
      to = inspect(target, key);
    const message =
      plan.prefix +
      name(plan.actual) +
      ' (' +
      describe(from) +
      ') → ' +
      name(target) +
      ' / ' +
      key +
      ' (' +
      describe(to) +
      '). ';
    const targetNode = h.wire.nodes.get(target) ?? s.nodes().get(target);
    const op = (targetNode?.operation ?? targetNode?.params?.operation)?.op;
    if (plan.action === 'retarget') {
      const config = h.wire.nodes.get(plan.actual)?.operation ?? s.nodes().get(plan.actual).params.operation;
      const input = inspect(plan.actual, 'a');
      mapSheet(
        { ...input, range: [config.defaults.fromLow, config.defaults.fromHigh] },
        to,
        (operation) => {
          const d = draft();
          d.configure(plan.actual, { ...operation, clamp: config.clamp });
          d.link(plan.actual, target, key);
          d.finish(plan.actual);
        },
        'Reconfigure this map to drive ' + name(target) + ' / ' + key + '. '
      );
    } else if (plan.action === 'insert') {
      mapSheet(
        from,
        to,
        (operation) => {
          const d = draft(),
            id = d.create('foundation', { operation }, !stock(plan.actual));
          d.link(plan.actual, id, 'a');
          d.link(id, target, key);
          d.finish(id);
        },
        message
      );
    } else if (plan.action === 'infer' && op === 'mapRange') {
      mapSheet(
        from,
        null,
        (operation) => {
          const d = draft();
          d.configure(target, operation);
          d.link(plan.actual, target, key);
          d.finish(target);
        },
        message
      );
    } else {
      sheet(plan.mode, message);
      confirm(plan.mode, () => {
        const d = draft();
        if (plan.action === 'infer') d.configure(target, infer(op, from));
        d.link(plan.actual, target, key);
        d.finish(target);
      });
    }
    return true;
  }

  function addMath(op) {
    const d = draft();
    d.finish(d.create('foundation', { operation: ops.configure(op) }, true));
  }
  function suggest(id, key) {
    const p = inspect(id, key),
      choices = [],
      reverse = Boolean(key);
    const add = (label, kind, port, mode, apply, reason = '', rank = 2) => {
      choices.push({ label, kind, port, mode, reason, apply, rank: reason ? 10 : rank });
    };
    function complete(create, port) {
      const d = draft(),
        newId = create(d);
      if (reverse) d.link(newId, id, key);
      else d.link(id, newId, port);
      d.finish(newId);
    }
    function pair(label, kind, port, inlet, outlet, create) {
      const type = q.classify(outlet, inlet).compatibility;
      let reason = '';
      try {
        q.author(outlet, inlet);
      } catch (e) {
        reason = e.message;
      }
      if (!reason) {
        const mode =
          type === 'convertible'
            ? 'Convert ' + outlet.unit + ' → ' + inlet.unit
            : type === 'unknown'
              ? 'Numeric · check range'
              : 'Direct';
        add(label, kind, port, mode, () => run(() => complete(create, port)), '', 1);
      } else if (isNumber(inlet) && isNumber(outlet) && ['dimension', 'semantic'].includes(type)) {
        add(label, kind, port, 'Map Range', () =>
          mapSheet(
            outlet,
            inlet,
            (operation) => {
              const d = draft(),
                newId = create(d);
              const map = d.create('foundation', { operation }, !stock(id));
              d.link(reverse ? newId : id, map, 'a');
              d.link(map, reverse ? id : newId, reverse ? key : port);
              d.finish(map);
            },
            label
          )
        );
      } else add(label, kind, port, 'Incompatible', null, reason);
    }
    if (reverse) {
      for (const [signal, info] of h.wireSignals)
        pair(info.name, signal, key, p, inspect(signal), () => signal);
      if (isNumber(p) || p.unit === 'bool') {
        const operation = ops.normalize({ op: 'constant', constant: decl(p) });
        add('Constant · ' + describe(p), 'constant', key, 'Direct', () =>
          run(() => complete((d) => d.create('foundation', { operation }, !stock(id)), key))
        );
      }
    } else {
      for (const [op, def] of Object.entries(ops.operations)) {
        if (!def.inputs.length) continue;
        const port = op === 'select' && p.unit !== 'bool' ? 'yes' : def.inputs[0].key;
        const label = def.label + (op === 'gt' ? ' · compare' : '');
        try {
          const operation = infer(op, p);
          q.author(p, ops.compile(operation).inputs[port]);
          const create = (config) =>
            complete((d) => d.create('foundation', { operation: config }, !stock(id)), port);
          const route =
            op === 'mapRange'
              ? () => mapSheet(p, null, create, name(id))
              : () => run(() => create(operation));
          add(
            label,
            op,
            port,
            op === 'mapRange' ? 'Choose output' : 'Direct',
            route,
            '',
            ['mapRange', 'multiply', 'gt', 'select', 'add'].includes(op) ? 0 : 2
          );
        } catch (e) {
          add(label, op, port, 'Incompatible', null, e.message);
        }
      }
      if (stock(id)) {
        for (const [op, label] of Object.entries(time.names)) {
          try {
            const temporal = time.describe({ op, ...decl(p) }).config;
            const plan = time.describe(temporal);
            q.author(p, plan.inputs.in);
            add(
              label,
              op,
              'in',
              plan.output.unit === 'bool' ? 'Boolean / pulse' : 'Direct',
              () => run(() => complete((d) => d.create('temporal', { temporal }), 'in')),
              '',
              ['hysteresis', 'rate', 'rising'].includes(op) ? 0 : 2
            );
          } catch (e) {
            add(label, op, 'in', 'Incompatible', null, e.message);
          }
        }
        if (p.unit === 'ratio')
          add(
            'Smooth · attack / release',
            'smooth',
            'in',
            'Ratio',
            () => run(() => complete((d) => d.create('smooth'), 'in')),
            '',
            0
          );
        for (const [target, control] of h.wire.controls) {
          if (!control.target || target === id || h.wire.incoming.get(target)?.length) continue;
          const destination = inspect(target, 'in');
          if (!destination.quantity) continue;
          pair(control.name, target, 'in', destination, p, () => target);
        }
      }
    }
    // Offer each compatible inlet separately. A processor can have several live controls.
    if (!reverse || !stock(id))
      for (const [kind, type] of Object.entries(model.types)) {
        if (kind === 'foundation' || (vehicle[kind] && reverse)) continue;
        const node = model.make('e3-probe', kind);
        const create = (d) => d.create(kind, {}, true);
        if (reverse) {
          if (type.out) pair(type.label, kind, key, p, q.studioPort(model, node), create);
        } else
          for (const port of model.ports(node)) {
            pair(
              type.label + ' · ' + port.name,
              kind,
              port.key,
              q.studioPort(model, node, port.key),
              p,
              create
            );
          }
      }
    return choices.sort(
      (a, b) => a.rank - b.rank || Number(b.kind === 'mapRange') - Number(a.kind === 'mapRange')
    );
  }

  function open(id, key) {
    sheet(
      (key ? 'Feed ' : 'From ') + name(id) + (key ? ' / ' + key : ''),
      describe(inspect(id, key)) +
        ' · Select a socket to create and connect. Mapping always asks for your endpoints.'
    );
    const search = el('input', null, {
      type: 'search',
      placeholder: 'Search operations or destinations',
      ariaLabel: 'Compatible nodes'
    });
    const list = el('section', null, { className: 'a8-options' });
    const choices = suggest(id, key);
    function render() {
      const buttons = [],
        blocked = el('details');
      let unavailable = 0;
      for (const choice of choices) {
        if (!choice.label.toLowerCase().includes(search.value.toLowerCase())) continue;
        if (choice.reason) {
          unavailable++;
          blocked.append(el('p', choice.label + ' · ' + choice.reason));
        } else {
          const item = button(choice.label, choice.apply);
          item.dataset.kind = choice.kind;
          item.dataset.port = choice.port;
          item.append(el('small', choice.mode));
          buttons.push(item);
        }
      }
      blocked.prepend(el('summary', unavailable + ' incompatible choices · why?'));
      list.replaceChildren(...buttons, blocked);
    }
    search.oninput = render;
    search.onkeydown = (e) => {
      if (e.key === 'Enter') list.querySelector('button')?.click();
    };
    dialog.append(search, list);
    render();
    search.focus();
  }
  function reverse(e, socket, id, key) {
    const release = () => {
      socket.removeEventListener('pointerup', finish);
      socket.removeEventListener('lostpointercapture', release);
    };
    const finish = (event) => {
      release();
      if (Math.hypot(event.clientX - e.clientX, event.clientY - e.clientY) < 6) return;
      socket.addEventListener('click', suppress, true);
      setTimeout(() => socket.removeEventListener('click', suppress, true), 0);
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const output = hit?.closest('[data-jack="out"]');
      if (output) {
        h.arm(output.dataset.endpoint);
        socket.onclick();
      } else open(id, key);
    };
    function suppress(event) {
      event.stopImmediatePropagation();
    }
    socket.setPointerCapture(e.pointerId);
    socket.addEventListener('pointerup', finish);
    socket.addEventListener('lostpointercapture', release);
  }
  const marks = { audio: '∿', control: '#', event: '◆', boolean: '◩', collection: '▤', spectrum: '▥' };
  function decorate(socket, id, key) {
    if (!s.nodes().has(id) && !h.wire.nodes.has(id) && !h.wireSignals.has(id) && !h.wire.controls.has(id))
      return;
    const p = inspect(id, key),
      type = p.unit === 'bool' ? 'boolean' : p.signalClass;
    socket.dataset.a8 = type;
    const arrow = socket.querySelector('.wire-direction');
    if (arrow) arrow.textContent = key ? '→' + marks[type] : marks[type] + '→';
    socket.title +=
      ' · ' + describe(p) + (p.temporal ? ' · ' + p.temporal : '') + ' · Shift+Enter for suggestions';
    socket.setAttribute('aria-description', socket.title);
    if (!socket.dataset.a8Ready) {
      socket.dataset.a8Ready = '1';
      socket.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          h.cancel();
          open(id, key);
        }
      });
      socket.addEventListener('pointerenter', () => {
        const value = socket
          .closest('.wire-card-input,.wire-card-output')
          ?.querySelector('.wire-port-value,.wire-card-value')?.textContent;
        if (value) h.wireStatus(socket.title + ' · ' + value);
      });
    }
  }

  function explain(id = h.ui.scope?.id) {
    const links = h.studioRoutes(),
      selected = links.find((link) => link.id === h.ui.routeId);
    if (id === undefined) id = selected?.target;
    const append = (title, rows) => {
      if (!rows.length) return;
      dialog.append(el('h3', title));
      for (const row of rows) dialog.append(row);
    };
    const navigate = (node) => button(name(node), () => explain(node));
    const all = [
      ...new Set([...h.wire.nodes.keys(), ...s.nodes().keys(), ...links.flatMap((l) => [l.source, l.target])])
    ];
    if (!id) {
      sheet(
        'Signal paths',
        links.length + ' cables · select a component to trace its inputs and dependants.'
      );
      append('Audio outputs', all.filter((k) => s.nodes().get(k)?.kind === 'output').map(navigate));
      append('Components', all.map(navigate));
      return;
    }
    const group = s.group(id);
    if (group) {
      sheet(group.name, group.description);
      append(
        'Exposed controls',
        group.parameters.map((p) => el('p', (p.name || p.key) + ' · ' + name(p.id)))
      );
      append('Members', group.members.map(navigate));
      return;
    }
    const node = s.nodes().get(id) || h.wire.nodes.get(id);
    const op = node?.operation ?? node?.params?.operation;
    const purpose =
      ops.operations[op?.op]?.description ||
      time.descriptions?.[node?.temporal?.op] ||
      h.wireKinds.get(node?.kind)?.formula ||
      model.types[node?.kind]?.group ||
      'Vehicle or cockpit signal';
    const output = s.output(id) ? inspect(id) : null;
    const upstream = links.filter((l) => l.target === id),
      downstream = links.filter((l) => l.source === id);
    sheet(name(id), purpose + (node?.muted ? ' · Muted' : ''));
    if (output)
      dialog.append(
        el('p', 'Output · ' + [describe(output), output.rate, output.temporal].filter(Boolean).join(' · '))
      );
    if (node?.kind === 'output') {
      const runtime = s.motionAudio();
      const outputStatus = runtime?.context.state === 'running' ? 'Audio running' : 'Enable audio to listen';
      dialog.append(
        el(
          'p',
          outputStatus +
            ' · ' +
            (runtime?.active.size ?? 0) +
            ' active instrument voices · ' +
            (byId('acListen').selectedOptions[0]?.textContent ?? '')
        )
      );
      if (!upstream.some((link) => link.type === 'audio' && !link.muted))
        dialog.append(
          el('p', 'No active audio cable reaches this output. Connect a voice or processor to Audio.')
        );
    }
    if (
      node &&
      model.types[node.kind]?.event &&
      !upstream.some((link) => link.type === 'event' && !link.muted)
    )
      dialog.append(el('p', 'No trigger cable. Audition this voice directly or add a Manual trigger.'));
    if (node?.kind === 'sample') {
      dialog.append(
        el('p', [node.params.sound, node.params.bank, node.params.sampleFile].filter(Boolean).join(' · '))
      );
      const samples = new Set();
      for (const voice of s.motionAudio()?.active ?? []) {
        if (voice.id === id && voice.sample)
          samples.add(voice.sample.file + ' · ' + (voice.sample.recording ? 'recorded' : 'generated'));
      }
      if (samples.size) dialog.append(el('p', 'Active at inspection · ' + [...samples].join(', ')));
    }
    const focus = button('Inspect on canvas', () => {
      dialog.close();
      h.pickOperand(id);
      h.show(id);
    });
    dialog.append(focus);
    if (output) dialog.append(button('Connect output…', () => open(id)));
    append(
      'Inputs',
      h.wirePorts(id).map((port) => {
        const rows = upstream.filter((edge) => edge.port === port.key),
          p = inspect(id, port.key);
        const row = el('div');
        row.append(el('p', [port.name, describe(p), p.temporal].filter(Boolean).join(' · ')));
        if (!rows.length)
          row.append(
            button('Connect…', () => open(id, port.key)),
            el('span', ' ' + (op?.defaults?.[port.key] ?? node?.params?.[port.key] ?? 'Unconnected'))
          );
        for (const edge of rows)
          row.append(
            navigate(edge.source),
            el('span', edge.muted ? ' Muted' : edge.scale ? ' × ' + edge.scale : '')
          );
        return row;
      })
    );
    if (output && !downstream.length)
      dialog.append(el('p', 'No outgoing cables. Connect an audio path to Patch output for playback.'));
    append(
      'Drives',
      downstream.map((link) =>
        button(name(link.target) + ' / ' + link.port + (link.muted ? ' · muted' : ''), () =>
          explain(link.target)
        )
      )
    );
    const seen = new Set([id]);
    function trace(target) {
      for (const edge of links)
        if (edge.target === target && !seen.has(edge.source)) {
          seen.add(edge.source);
          trace(edge.source);
        }
    }
    trace(id);
    seen.delete(id);
    append('All upstream components', [...seen].map(navigate));
    dialog.append(button('Whole graph', () => explain(null)));
  }
  // Use the same defaults, declared ports and operation descriptions as an
  // inserted node. Look up the selected entry only on demand.
  const uses = {
    Audio: 'Pass a voice through this processor to Patch output. A disconnected audio input is silent.',
    Voices:
      'Feed a Manual trigger, then route the voice to Patch output. Strike settings latch on the next trigger.',
    Events:
      'Connect to Sample playback or Modal resonator. Events trigger voices, while control values set parameters.',
    Vehicle:
      'Read vehicle state in this instrument. Use a global vehicle source to reach global math or controls.',
    Spectral: 'Use an analyzer to supply band energy to Spectral imprint. Profile cables carry no audio.',
    'Engine taps':
      'Observe the running engine. Connect an audio branch to Patch output and check the dry mix before listening.',
    Collections:
      'Start with an Editable Table. Use matching element units at the transform and extract a value for modulation.',
    Control:
      'Route the numeric output to a matching parameter. Inspect the receiving field to see whether it updates per trigger.'
  };
  function metadata(selected) {
    const [type, id] = selected.value.split(':');
    let purpose,
      example,
      inputs = [],
      output;
    if (type === 'Control') {
      purpose = h.wireSignals.has(id)
        ? 'Read a live vehicle signal. Raw pedal demand precedes smoothing.'
        : 'Read the control value. A connected input can take ownership while a cable is active.';
      inputs = h.wirePorts(id).map((port) => [port, inspect(id, port.key)]);
      output = inspect(id);
    } else if (type === 'Node' || type.startsWith('WIRE19') || type === 'Instrument math') {
      const math = type === 'WIRE19 operators' || type === 'Instrument math';
      const temporal = type === 'WIRE19 temporal';
      const kind = math ? 'foundation' : temporal ? 'temporal' : id;
      const node = h.wireNodeConfig({
        id: 'node-example-1',
        kind,
        ...(math ? { operation: ops.configure(id) } : temporal ? { temporal: { op: id } } : {})
      });
      const nodes = new Map([[node.id, node]]);
      purpose = math
        ? ops.operations[id].description
        : temporal
          ? time.descriptions[id]
          : h.wireKinds.get(id).formula;
      inputs = h.wirePorts(node.id, nodes).map((port) => [port, h.wireQuantity(node.id, port.key, nodes)]);
      output = h.wireQuantity(node.id, undefined, nodes);
      example = temporal
        ? 'Connect the signal to Input. A true Reset clears state. Pulses use the control clock.'
        : 'Drag from the source to empty space to infer its quantity. Use Map Range when the destination represents a different quantity.';
    } else if (model.types[id]) {
      const node = model.make('e3-example', id),
        spec = model.types[id];
      purpose = spec.group + ' · ' + spec.label;
      example = uses[spec.group];
      inputs = model.ports(node).map((port) => [port, q.studioPort(model, node, port.key)]);
      if (spec.out) output = q.studioPort(model, node);
    } else
      purpose =
        'Instrument template. Inspect the inserted group for its exposed controls and required resources.';
    return { purpose, example, inputs, output };
  }
  function guide() {
    const selected = byId('wireQuickResults').selectedOptions[0];
    if (!selected) return;
    const { purpose, example, inputs, output } = metadata(selected);
    sheet(selected.textContent, purpose);
    for (const [port, p] of inputs)
      dialog.append(el('p', [port.name, describe(p), p.temporal].filter(Boolean).join(' · ')));
    if (output)
      dialog.append(
        el('strong', 'Output · ' + describe(output)),
        el('p', [output.rate, output.temporal].filter(Boolean).join(' · '))
      );
    dialog.append(
      el(
        'p',
        example ||
          'Drag a cable to empty canvas space to see compatible neighbours. Use Explain to follow the resulting path.'
      )
    );
    const [type, id] = selected.value.split(':');
    const modelType = type.startsWith('Studio ') ? model.types[id] : null;
    if (modelType) {
      const live = [],
        latched = [];
      for (const key of modelType.numeric ?? []) {
        const field = model.fields[key];
        if (field) (field.live ? live : latched).push(field.label);
      }
      if (live.length) dialog.append(el('p', 'Live · ' + live.join(', ')));
      if (latched.length && modelType.event)
        dialog.append(el('p', 'At the next strike · ' + latched.join(', ')));
    }
    const slug =
      type === 'WIRE19 temporal'
        ? 'blip'
        : {
            throttle: 'filter',
            filter: 'filter',
            manual: 'filter',
            output: 'filter',
            mapRange: 'filter',
            rpmRaw: 'rpm',
            rpm: 'rpm',
            multiply: 'rpm',
            divide: 'rpm',
            resonator: 'pitch',
            editableTable: 'custom',
            collection: 'rods',
            collectionValue: 'custom',
            centsToRatio: 'custom',
            and: 'condition',
            lt: 'condition',
            gt: 'condition',
            select: 'condition',
            sample: 'harmonics'
          }[id];
    if (slug)
      dialog.append(
        button('Find a related example', () => {
          dialog.close();
          h.closeAdd();
          document.dispatchEvent(new CustomEvent('apex:example', { detail: slug }));
        })
      );
    confirm('Add and inspect', () => byId('wireQuickInsert').click());
  }
  const guideButton = button('Node help', guide);
  guideButton.id = 'a8NodeHelp';
  byId('wireQuickCancel').after(guideButton);

  window.ApexAuthor = {
    metadata,
    inspect,
    diagnose,
    offer,
    catalog,
    family,
    addMath,
    open,
    reverse,
    suggest,
    explain,
    decorate
  };
  const help = button('Explain', () => explain());
  help.id = 'a8Explain';
  help.title = 'Trace the selected node, cable or whole graph';
  byId('wireToolbarAdd').after(help);
  h.ui.canvas.refresh();
})();
