'use strict';
const source = window.apexCoverageData;
const model = ApexCoverage.makeModel(source);
const form = document.querySelector('#scenario');
const pins = document.querySelector('#family-pins');
const resultLabel = document.querySelector('#result');
const modelNote = document.querySelector('#model-note');
const solution = document.querySelector('#solution');
const behaviors = document.querySelector('#behaviours');
const metricBody = document.querySelector('#metrics');
const hypothetical = ['typed-math','comparisons','logic'];

function append(parent, tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  parent.appendChild(element);
  return element;
}
for (const opt of source.capabilities) {
  const label = append(pins, 'label');
  const input = append(label, 'input');
  input.type = 'checkbox';
  input.value = opt.id;
  label.append(' ' + opt.name);
}
function update() {
  const config = new FormData(form);
  const available = config.get('scenario') === 'phase' ? hypothetical : [];
  const selected = [...pins.querySelectorAll(':checked')].map(el => el.value);
  const metric = config.get('unit');
  const result = model.solve({budget:Number(config.get('budget')),metric,available,selected});
  modelNote.textContent = available.length
    ? 'Sensitivity model. Granting three whole families at zero budget is an optimistic scenario. Phase III provides scalar primitives, with remaining target, collection and domain limits.'
    : 'Every original prerequisite is charged once. Effort and complexity are relative estimates. All unlocked behaviours are projections.';
  solution.replaceChildren();
  behaviors.replaceChildren();
  if (result) {
    resultLabel.textContent = result.count + ' / ' + model.eligible.length + ' projected behaviours · ' + result.cost + ' budget units used · ' +
      result.feasible.toLocaleString() + ' feasible prerequisite-closed bundles · ' + result.optimalSets + ' tied at highest coverage';
    for (const id of result.families) append(solution,'li',source.capabilities.find(row => row.id === id).name + (available.includes(id) ? ' (granted)' : ''));
    for (const id of result.covered) append(behaviors,'li',model.eligible.find(row => row.id === id).name);
  } else resultLabel.textContent = 'The pinned choices and their prerequisites exceed the budget.';
  metricBody.replaceChildren();
  const metrics = model.metrics(available, selected).sort((a,b) => b.transitive-a.transitive || a.name.localeCompare(b.name));
  for (const row of metrics) {
    const tr = append(metricBody,'tr');
    append(tr,'th',row.name).scope = 'row';
    for (const value of [row.direct,row.transitive,row.immediate,row.bundled,row.effort,row.complexity,row.controls,row.subsystemCount,row.dependencyCentrality,row.runtimeEstimate,row.reusability]) {
      const cell = append(tr,'td',value);
      if (value === row.subsystemCount && cell.cellIndex === 8) cell.title = row.subsystems.join(', ');
    }
  }
}
form.addEventListener('submit', event => {event.preventDefault();update();});
document.querySelector('#clear-pins').addEventListener('click', () => {
  for (const input of pins.querySelectorAll('input')) input.checked = false;
  update();
});
update();
