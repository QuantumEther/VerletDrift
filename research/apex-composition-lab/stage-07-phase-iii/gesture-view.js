(function renderExperiment() {
  'use strict';
  const { cases, trace } = globalThis.ApexGestureExperiment;
  const cadences = {
    steady: [1000/60],
    slow: [34],
    variable: [14,80,16,32,220,18],
    gap: [62,12,265,220,220]
  };
  const element = id => document.getElementById(id);
  const scenario = element('scenario');
  for (const name of Object.keys(cases)) scenario.add(new Option(name));

  function draw(canvas, records, events, rise, lift) {
    const bounds = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const h = bounds.height - 40;
    const w = bounds.width - 72;
    const maxRate = Math.max(6, rise, -lift, ...records.map(row => Math.abs(row.rate ?? 0)));
    const extent = Math.ceil(maxRate / 5) * 5;
    const x = time => 50 + w * time / 950;
    const y = value => 12 + h * (.5 - value / (extent * 2));

    function stroke(colour, points, width = 1) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const [px, py] = points[i];
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#98aec1';
    for (const axis of [-extent, -extent/2, 0, extent/2, extent]) {
      const py = y(axis);
      stroke('#24384a', [[x(0),py],[x(950),py]]);
      ctx.fillText(axis, 8, py+4);
    }
    for (const time of [0,190,380,570,760,950]) {
      ctx.fillText(time, x(time)-7, h+32);
    }
    for (const threshold of [rise,lift]) {
      ctx.setLineDash([4,5]);
      stroke('#ff9da0', [[x(0),y(threshold)],[x(950),y(threshold)]]);
      ctx.setLineDash([]);
    }
    stroke('#98aec1', records.map(row=>[x(row.time),y(row.demand*extent*.7)]));
    stroke('#6aefdb', records.map(row=>[x(row.time),y(row.rate ?? 0)]), 2);
    for (const event of events) {
      stroke('#ffd48e', [[x(event.timestampMs),y(-extent)],[x(event.timestampMs),y(extent)]], 2);
    }
  }

  function refresh() {
    const rise = Number(element('rise').value);
    const lift = Number(element('lift').value);
    if (!(rise > 0) || !(lift < 0)) {
      element('status').textContent = 'Rise must be positive and lift must be negative.';
      element('events').hidden = true;
      return;
    }
    const result = trace({ name:scenario.value, intervals:cadences[element('cadence').value],
      riseThreshold:rise, liftThreshold:lift, gate:()=>element('enable').checked });
    draw(element('chart'), result.records, result.events, rise, lift);
    const rises = result.records.filter(row=>row.rising).length;
    const falls = result.records.filter(row=>row.falling).length;
    element('status').textContent =
      `${rises} samples flagged as rising · ${falls} as falling · ${result.events.length} one-shot events`;
    const table = element('events');
    const body = table.tBodies[0];
    body.replaceChildren();
    for (const row of result.events) {
      const cells = body.insertRow();
      for (const value of [row.timestampMs,row.durationMs,row.peakRise,row.peakFall]) {
        cells.insertCell().textContent = value.toFixed(2);
      }
    }
    table.hidden = result.events.length === 0;
  }
  for (const control of document.querySelectorAll('.control-panel select,.control-panel input')) {
    control.addEventListener('input',refresh);
  }
  window.addEventListener('resize',refresh);
  refresh();
})();
