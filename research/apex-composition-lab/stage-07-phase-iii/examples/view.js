(() => {
  'use strict';
  const examples = window.ApexFoundationExamples;
  const ops = window.ApexOperations;
  const $ = id => document.getElementById(id);
  const notes = {
    rpmGain: 'Normalize RPM between 1,000 and 6,500, clamp to the unit interval, square, then map to a gain of 0.15–0.55.',
    conditional: 'Select gain 0.8 when RPM exceeds 4,000 and throttle opening exceeds 0.55. Otherwise select 0.3.',
    cents: 'Convert cents to playback ratio with 2 raised to cents divided by 1,200. Change the number in the Constant node when editing the native preset.'
  };
  const stock = {
    rpmRaw: window.ApexQuantities.port({ unit: 'rpm' }),
    throttle: window.ApexQuantities.port({ unit: 'ratio', quantity: 'Throttle opening' })
  };
  function cell(row, value) {
    row.appendChild(document.createElement('td')).textContent = value;
  }
  function render() {
    const key = $('example').value;
    const example = examples[key];
    $('rpm').closest('label').hidden = key === 'cents';
    $('throttle').closest('label').hidden = key !== 'conditional';
    $('cents').closest('label').hidden = key !== 'cents';
    $('download').href = key + '-preset.json';
    $('description').textContent = notes[key];
    $('failure').textContent = '';
    $('nodes').replaceChildren();
    try {
      const sample = { rpm: $('rpm').valueAsNumber, throttle: $('throttle').valueAsNumber };
      const cents = $('cents').valueAsNumber;
      const values = { rpmRaw: sample.rpm, throttle: sample.throttle };
      const plans = {};
      for (const node of example.graph.nodes) {
        const operation = key === 'cents' && node.operation.op === 'constant'
          ? { ...node.operation, constant: { ...node.operation.constant, value: cents } }
          : node.operation;
        const plan = ops.compile(operation);
        plans[node.id] = plan;
        const inputs = {};
        for (const link of example.graph.links) {
          if (link.target !== node.id) continue;
          const from = stock[link.source] ?? plans[link.source].output;
          const to = plan.inputs[link.port];
          const adapter = window.ApexQuantities.author(from,to);
          const { scale } = window.ApexQuantities.prepare(adapter,from,to);
          inputs[link.port] = window.ApexQuantities.apply(values[link.source],scale);
        }
        const { value, error } = plan.run(inputs);
        if (error) throw Error(error);
        values[node.id] = value;
        const row = $('nodes').insertRow();
        cell(row, ops.operations[operation.op].label);
        cell(row, String(value));
        cell(row, plan.output.quantity + ' · ' + plan.output.unit);
      }
      const answer = values[example.output];
      const expected = key === 'cents' ? 2 ** (cents/1200) : example.expected(sample);
      $('observed').value = answer;
      $('expected').value = expected;
      $('difference').value = Math.abs(answer-expected);
    } catch (error) {
      for (const id of ['observed','expected','difference']) $(id).value = '—';
      $('failure').textContent = error.message;
    }
  }
  for (const id of ['example','rpm','throttle','cents']) $(id).addEventListener('input',render);
  render();
})();
