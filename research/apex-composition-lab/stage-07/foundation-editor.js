(() => {
  'use strict';
  const ops = window.ApexOperations;
  function select(choices, value, label) {
    const input = document.createElement('select');
    input.setAttribute('aria-label', label);
    for (const [id, title] of Object.entries(choices)) input.add(new Option(title, id));
    input.value = value;
    return input;
  }
  function field(container, title, input) {
    const label = document.createElement('label');
    label.append(document.createTextNode(title + ' '), input);
    container.append(label);
  }
  function number(value, label) {
    const field = document.createElement('input');
    field.type = 'number';
    field.step = 'any';
    field.value = value;
    field.setAttribute('aria-label', label);
    return field;
  }
  function section(tag, text, css) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (css) element.className = css;
    return element;
  }
  function render(container, compiled, commit) {
    const original = compiled.config;
    const picker = select(Object.fromEntries(Object.entries(ops.operations).map(([id, spec]) =>
      [id, spec.label])), original.op, 'Operation');
    picker.dataset.foundationOperation = 'true';
    const editor = section('div', '', 'apex-foundation-fields');
    const button = section('button', 'Apply operation');
    button.type = 'button';
    const status = section('output');
    status.setAttribute('aria-live', 'polite');
    field(container, 'Operation', picker);
    container.append(editor, button, status);
    let readDraft;

    function contractFields(target, key, title, descriptor, defaultValue) {
      const row = section('div', '', 'apex-foundation-port');
      const titleLabel = section('strong', title);
      titleLabel.title = 'A connected input overrides this socket default.';
      row.append(titleLabel);
      const allowedUnits = descriptor.unit === 'bool' && !['constant','yes','no'].includes(key)
        ? { bool: ops.unitOptions.bool }
        : Object.fromEntries(Object.entries(ops.unitOptions).filter(([unit]) => ['constant','yes','no'].includes(key) || unit !== 'bool'));
      const units = select(allowedUnits, descriptor.unit, title + ' unit');
      const quantities = select({}, '', title + ' quantity');
      field(row, 'Unit', units);
      const sync = preferred => {
        quantities.replaceChildren();
        const values = ops.quantityOptions(units.value);
        for (const quantity of values) quantities.add(new Option(quantity, quantity));
        if (values.includes(preferred)) quantities.value = preferred;
      };
      sync(descriptor.quantity);
      field(row, 'Quantity', quantities);
      const numeric = number(typeof defaultValue === 'number' ? defaultValue : 0, title + ' default');
      const binary = select({ false: 'False', true: 'True' }, String(Boolean(defaultValue)), title + ' Boolean default');
      field(row, 'Default', numeric);
      field(row, 'Boolean', binary);
      const syncValue = () => {
        numeric.closest('label').hidden = units.value === 'bool';
        binary.closest('label').hidden = units.value !== 'bool';
      };
      units.onchange = () => { sync(quantities.value); syncValue(); };
      syncValue();
      target.append(row);
      return () => {
        const value = units.value === 'bool' ? binary.value === 'true' : numeric.valueAsNumber;
        if (typeof value === 'number' && !Number.isFinite(value)) throw Error(title + ' needs a finite default');
        return { unit: units.value, quantity: quantities.value, value };
      };
    }
    function draw(config) {
      const definition = ops.operations[config.op];
      const note = section('p', definition.description || definition.label, 'apex-foundation-description');
      editor.replaceChildren(note);
      status.textContent = '';
      const inputFields = [];
      if (config.op === 'constant') {
        const readConstant = contractFields(editor, 'constant', 'Constant', config.constant, config.constant.value);
        readDraft = () => ({ ...config, constant: readConstant() });
        return;
      }
      for (const spec of definition.inputs) {
        if (!Object.hasOwn(config.ports, spec.key)) continue;
        inputFields.push([spec.key,
          contractFields(editor, spec.key, spec.label, config.ports[spec.key], config.defaults[spec.key])]);
      }
      let clamp;
      if (typeof config.clamp === 'boolean') {
        clamp = document.createElement('input');
        clamp.type = 'checkbox';
        clamp.checked = config.clamp;
        field(editor, 'Clamp interpolation fraction', clamp);
      }
      readDraft = () => {
        const ports = {}, defaults = {};
        for (const [key, read] of inputFields) {
          const { value, ...descriptor } = read();
          ports[key] = descriptor;
          defaults[key] = value;
        }
        // Map outputs follow their endpoint units unless explicitly saved otherwise.
        const { output, ...rest } = config;
        return { ...rest, ports, defaults, ...(clamp ? { clamp: clamp.checked } : {}), ...(output ? { output } : {}) };
      };
    }
    picker.onchange = () => draw(picker.value === original.op ? original : ops.configure(picker.value));
    button.onclick = () => {
      try {
        const next = ops.compile(readDraft());
        if (commit(next.config) === false) throw Error('The current connections do not support this operation configuration.');
        status.textContent = 'Operation applied';
      } catch (error) {
        status.textContent = error.message;
      }
    };
    const output = compiled.output;
    const summary = section('p', 'Output · ' + (output.quantity || 'Unspecified') + ' · ' +
      (output.displayUnit || output.unit || 'unitless'), 'apex-foundation-description');
    editor.before(summary);
    draw(original);
  }
  window.ApexFoundationEditor = { render };
})();
