/* Isolated scalar and bounded collection evaluator for the modal study. */
((root) => {
  'use strict';
  const operations = {
    add: (a,b) => a+b, subtract: (a,b) => a-b, multiply: (a,b) => a*b,
    divide: (a,b) => a/b, power: (a,b) => a**b, absolute: Math.abs,
    floor: Math.floor, min: Math.min, max: Math.max, mod: (a,b) => a%b,
    log2: Math.log2, exp: Math.exp, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos,
    clamp: (n,lo,hi) => Math.max(lo, Math.min(hi,n)),
    gt: (a,b) => a>b, gte: (a,b) => a>=b, lt: (a,b) => a<b,
    equal: (a,b) => a===b, not: (a) => !a,
    and: (...values) => values.every(Boolean), or: (...values) => values.some(Boolean),
    array: (...values) => values, at: (array,index) => array[index], size: (array) => array.length,
    concat: (...arrays) => arrays.flat(), reverse: array => array.slice().reverse(),
    slice: (array,...args) => array.slice(...args),
    sum: array => array.reduce((a,b) => a+b,0),
    imul: Math.imul, xor: (a,b) => a^b, unsignedShift: (a,b) => a>>>b
  };

  function evaluate(graph, inputs) {
    let work = 0;
    function read(node, values, depth) {
      if (++work > 70000 || depth > 64) throw Error('Research graph execution limit reached');
      if (node === null || typeof node !== 'object' || Array.isArray(node)) return node;
      const next = expression => read(expression, values, depth+1);
      if (node.ref !== undefined) {
        if (!Object.hasOwn(values,node.ref)) throw Error('Unknown value '+node.ref);
        return values[node.ref];
      }
      if (node.fields) return Object.fromEntries(Object.entries(node.fields).map(([k,v]) => [k,next(v)]));
      const [first, second, third] = node.args;
      if (node.op === 'if') return next(first) ? next(second) : next(third);
      if (node.op === 'switch') {
        const key = next(first);
        return Object.hasOwn(node.cases,key) ? next(node.cases[key]) : next(second);
      }
      if (['map','flatMap','nearest'].includes(node.op)) {
        const array = next(first);
        if (!Array.isArray(array) || array.length < 1 || array.length > 128) throw Error('Expected a bounded nonempty list');
        const body = (item,index) => read(second, {...values,item,index}, depth+1);
        if (node.op === 'nearest') {
          let best = array[0], error = Infinity;
          array.forEach((item,index) => {
            const candidateError = body(item,index);
            if (candidateError < error) { best = item; error = candidateError; }
          });
          return best;
        }
        return node.op === 'map' ? array.map(body) : array.flatMap(body);
      }
      if (node.op === 'group') {
        const local = {...values};
        for (const [id,expression] of node.bindings) local[id] = read(expression,local,depth+1);
        return read(first,local,depth+1);
      }
      if (!Object.hasOwn(operations,node.op)) throw Error('Unknown operation '+node.op);
      return operations[node.op](...node.args.map(next));
    }
    if (graph.schema !== 'modal-study/1') throw Error('Unknown graph format');
    return read(graph.output,inputs,0);
  }

  const defaults = {
    rpm:930, cylinders:4, ratio:4, fixedHz:220, rootMode:'fixed', register:0,
    play:'chord', age:0, clock:0, tempo:2, spreadMs:65,
    cents:[0,350,700,1050,-1200], gains:[1,1,1,1,1], enabled:[true,true,true,true,true],
    scale:[0,200,350,500,700,900,1050], phrase:[0,200,350,500,700,900,1050,900,700,500,350,200,0],
    timbre:'sine', vibrato:9, vibratoHz:4.8, throttle:0, expression:false,
    running:false, droneLevel:.32, droneSolo:false, glideMs:95, sampleRate:48000,
    pattern:'steady', patternAge:0, patternSpeed:1, patternDepth:.8,
    priorRoot:null, priorHolding:false, dt:.02, idle:930, redline:6500,
    detune:0, fold:false, quantizedMidi:null, sharedHz:null, suspended:false, resolveMs:350,
    legacyCents:[-1200,350,700,1050], legacyGains:[.8,.65,.55,.42], legacyEnabled:[true,true,true,true],
    dynamic:true, spread:18, preserveModal:true, isModal:true, converge:true, primaryLevel:.35, legacyLevel:.4
  };
  const api = {evaluate,defaults};
  if (typeof module !== 'undefined') module.exports = api;
  else root.ModalStudy = api;
})(globalThis);
