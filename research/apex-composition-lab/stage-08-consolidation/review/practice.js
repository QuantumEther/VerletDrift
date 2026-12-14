'use strict';
const container = document.querySelector('#questions');
async function loadExercise() {
  const response = await fetch('../../stage-07-phase-iv/examples/maqam-custom.json');
  if (!response.ok) throw Error('Missing instrument');
  const graph = await response.json();
  const find = id => graph.nodes.find(node => node.id === id);
  const incoming = (id, port) => find(graph.links.find(edge => edge.target === id && edge.port === port).source);
  const voice = find('e3-voice');
  const pitch = incoming(voice.id, 'pitch');
  const octaves = incoming(pitch.id, 'a');
  const division = incoming(octaves.id, 'a');
  const degree = incoming(division.id, 'a');
  const frequencies = incoming(degree.id, 'values');
  const ratios = incoming(frequencies.id, 'values');
  const table = incoming(ratios.id, 'values');
  const data = table.params.collection.values;
  const index = degree.params.collection.defaults.index;
  const tonic = find('e3-fixed-tonic').params.operation.constant.value;
  const kernel = ApexOperations.compile(ratios.params.collection.kernel);
  const tuning = cents => kernel.evaluate({a:cents});
  const rate = ApexOperations.compile(find('e3-rpm-to-frequency').params.operation);
  const chain = [table, ratios, frequencies, degree, division, octaves, pitch, voice];
  document.querySelector('#path').textContent = chain.map(node => node.title).join(' → ');
  document.querySelector('#values').textContent = 'Degrees in cents [' + data.join(', ') +
    '] · zero-based index ' + index + ' · fixed tonic ' + tonic + ' Hz';
  container.replaceChildren();

  function exercise(title, choices, check, explain) {
    const form = document.createElement('form');
    const label = document.createElement('label');
    const heading = document.createElement('h2');
    heading.textContent = title;
    const answer = document.createElement(choices ? 'select' : 'input');
    if (choices) {
      answer.add(new Option('Choose…',''));
      choices.forEach(text => answer.add(new Option(text, text)));
    } else {
      answer.type = 'number';
      answer.step = 'any';
    }
    answer.required = true;
    answer.id = 'question-' + container.children.length;
    label.htmlFor = answer.id;
    label.textContent = heading.textContent;
    heading.replaceChildren(label);
    const submit = document.createElement('button');
    submit.textContent = 'Check';
    const result = document.createElement('output');
    result.htmlFor.add(answer.id);
    form.onsubmit = event => {
      event.preventDefault();
      const correct = check(choices ? answer.value : answer.valueAsNumber);
      result.dataset.correct = correct;
      result.textContent = (correct ? 'Correct. ' : 'Try again. ') + explain;
    };
    form.append(heading, answer, submit, result);
    container.append(form);
  }

  exercise('Which node supplies the playback pitch parameter directly?',
    [table.title, pitch.title, degree.title], value => value === pitch.title,
    'Trace the last cable entering the sample voice from the left.');
  exercise('Which unit reaches the pitch socket?', ['Hz','cents','semitones'],
    value => value === ApexOperations.compile(pitch.params.operation).output.unit,
    'Pitch uses a transposition relative to the sample reference.');
  exercise('In the RPM tracking branch, 0 to 6000 RPM maps to 0 to 100 Hz. What does 1800 RPM yield in Hz?',
    null, value => Math.abs(rate.evaluate({a:1800}) - value) < .001,
    'Use the interpolation fraction along the input span. This branch is optional in fixed mode.');
  exercise('If you raise the selected degree by 1200 cents, by what factor does its target frequency change?',
    null, value => Math.abs(tuning(data[index]+1200) / tuning(data[index]) - value) < .0001,
    'The cents-to-ratio operation uses powers of two. This question concerns the target before sample limits.');
  exercise('What prevents wiring RPM directly into the cents-to-ratio input?',
    ['No recording','Different quantities','The table is full'],
    value => value === 'Different quantities' &&
      ApexQuantities.classify(rate.inputs.a,kernel.inputs.a).compatibility === 'dimension',
    'The conversion requires a pitch interval. A rotational speed has different physical dimensions.');
  exercise('Build the first step for a new pitch relationship. Which operation converts a cents interval into a frequency multiplier?',
    ['absolute','dBToGain','centsToRatio'], op => {
      const plan = ApexOperations.compile({op});
      return plan.inputs.a.unit === table.params.collection.element.unit && plan.evaluate({a:1200}) === 2;
    }, 'Choose the operation whose input accepts cents and whose output doubles at one octave.');
  exercise('Use that operation to create a frequency three times the tonic. Enter the interval in cents within 0.1 cent.',
    null, value => Math.abs(tuning(value)-3) < .000174,
    'Solve 2 raised to the power (interval ÷ 1200) = 3.');
}
loadExercise().catch(error => { container.textContent = 'Could not load the instrument. Serve the extracted archive over HTTP. ' + error.message; });
