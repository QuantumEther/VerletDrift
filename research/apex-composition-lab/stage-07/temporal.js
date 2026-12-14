// State is private to an instance. Version 1 settings are plain JSON.
((root) => {
  'use strict';
  const version = 1;
  const maxSubscribers = 24;
  const finite = Number.isFinite;
  const boundedInteger = (number, minimum, maximum) => Number.isInteger(number) && number >= minimum && number <= maximum;
  const validKey = text => typeof text === 'string' && /^[A-Za-z0-9._:-]{1,80}$/.test(text);
  const bounded = (number, minimum, maximum) => finite(number) && number >= minimum && number <= maximum;
  const publishedStateKeys = ['rpm','throttle','gear','speed','clutch','clutchDemand','brake','load','mode','running','stopPending','shifting'];
  const pulseOps = new Set(['rising','falling','change','cooldown','gate','delay','trigger','reset']);
  const booleanInput = new Set(['rising','falling','cooldown','counter','timer','gate','delay','trigger','reset']);
  const names = Object.freeze({
    previous:'Previous Value', memory:'Memory / Register', hold:'Sample and Hold',
    rising:'Rising Edge', falling:'Falling Edge', change:'Change Detection',
    hysteresis:'Hysteresis', cooldown:'Cooldown', counter:'Counter', timer:'Timer',
    integrator:'Integrator', gate:'Event Gate', delay:'Event Delay', trigger:'Trigger',
    reset:'Reset Pulse', rate:'Rate of Change · timed'
  });
  const descriptions = Object.freeze({
    previous:'Return the input seen on the preceding valid evaluation.',
    memory:'Read the stored value, then write the input if Write is true.',
    hold:'Capture the input on a true Capture pulse and hold it between pulses.',
    rising:'Pulse when a Boolean changes from false to true.',
    falling:'Pulse when a Boolean changes from true to false.',
    change:'Pulse when a numeric input changes by at least Epsilon.',
    hysteresis:'Open at or above Upper Threshold and close at or below Lower Threshold.',
    cooldown:'Accept a true pulse only after the configured interval has elapsed.',
    counter:'Count true input pulses, saturating at the safe integer limit.',
    timer:'Elapsed seconds since the first true input. A false input resets the timer.',
    integrator:'Integrate linearly between samples with the trapezoid rule and actual seconds.',
    gate:'Pass true input pulses only while Enable is true.',
    delay:'Queue true input pulses and deliver each after the configured delay.',
    trigger:'Pulse on a false-to-true transition.',
    reset:'Pulse on a false-to-true reset request. Connect to another node’s Reset input.',
    rate:'Measure signed backward difference per second, rebasing on long gaps.'
  });

  // A journal keeps publication ordered and independent from each reader.
  // Reading one cursor cannot consume another cursor's events.
  function createJournal(capacity = 512) {
    if (!boundedInteger(capacity, 1, 4096)) throw Error('Journal capacity must be 1 to 4096');
    const entries = Array(capacity);
    const cursors = new WeakMap();
    const listeners = new Set();
    let sequence = 0, floor = 1, time = -Infinity, overwritten = 0, rejected = 0, listenerErrors = 0;
    let notifying = false;
    function subscribe({replay = false} = {}) {
      const cursor = Object.freeze({});
      cursors.set(cursor, replay ? floor : sequence + 1);
      return cursor;
    }
    function append(raw) {
      if (notifying || !raw || !validKey(raw.type) || !validKey(raw.source) ||
          !finite(raw.timeMs) || raw.timeMs < 0 || raw.timeMs < time ||
          (typeof raw.value !== 'boolean' && !finite(raw.value))) {
        rejected++;
        return null;
      }
      const state = {};
      for (const key of publishedStateKeys) {
        const value = raw.state?.[key];
        if (typeof value === 'boolean' || finite(value) || key === 'mode' && validKey(value)) state[key] = value;
      }
      const serial = ++sequence;
      const event = Object.freeze({
        type:raw.type, source:raw.source, timeMs:raw.timeMs, sequence:serial,
        sourceSequence:boundedInteger(raw.sourceSequence, 1, Number.MAX_SAFE_INTEGER)?raw.sourceSequence:serial,
        value:raw.value, quantity:typeof raw.quantity==='string'?raw.quantity.slice(0,96):null,
        direction:raw.direction===1||raw.direction===-1?raw.direction:0,
        ...(bounded(raw.durationMs, 0, 3_600_000)?{durationMs:raw.durationMs}:{}),
        ...(bounded(raw.intensity, 0, 1)?{intensity:raw.intensity}:{}),
        ...(bounded(raw.velocity, 0, 1)?{velocity:raw.velocity}:{}),
        ...(bounded(raw.dueMs, 0, Number.MAX_SAFE_INTEGER)?{dueMs:raw.dueMs}:{}),
        ...(bounded(raw.deviceTimeMs, 0, Number.MAX_SAFE_INTEGER)?{deviceTimeMs:raw.deviceTimeMs}:{}),
        state:Object.freeze(state)
      });
      time = event.timeMs;
      entries[(serial - 1) % capacity] = event;
      if (serial - floor >= capacity) { floor++; overwritten++; }
      notifying = true;
      try {
        for (const listener of listeners) {
          try { listener(event); } catch { listenerErrors++; }
        }
      } finally { notifying = false; }
      return event;
    }
    function read(cursor, max = capacity) {
      const previous = cursors.get(cursor);
      if (previous === undefined) throw Error('Unknown event cursor');
      if (!boundedInteger(max, 1, capacity)) throw Error('Invalid event read limit');
      const start = Math.max(previous, floor);
      const end = Math.min(sequence + 1, start + max);
      const events = [];
      for (let next = start; next < end; next++) events.push(entries[(next - 1) % capacity]);
      cursors.set(cursor, end);
      return {events, lost: start - previous};
    }
    function on(listener) {
      if (typeof listener !== 'function' || listeners.size >= maxSubscribers) throw Error('Event observer limit reached');
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
    function reset() {
      // Cursors detect the intentional discontinuity on their next read.
      entries.fill(undefined);
      floor = sequence + 1;
      time = -Infinity;
    }
    function diagnostics() {
      return {capacity, retained:sequence-floor+1, sequence, overwritten, rejected, listenerErrors};
    }
    return Object.freeze({append, subscribe, read, on, reset, diagnostics});
  }

  const integrated = Object.freeze({
    'm/s²':['m/s','Linear speed'], 'Hz/s':['Hz','Frequency'], 'rpm/s':['rpm','Rotational speed'],
    'ratio/s':['ratio','Throttle opening'], 'pp/s':['percent','Throttle opening'], 'm/s':['m','Distance']
  });
  function rateOutput(unit, quantity) {
    const named = {
      ratio:['ratio/s',quantity==='Throttle opening'?'Throttle opening rate':quantity+' rate'],
      percent:['pp/s',quantity==='Throttle opening'?'Throttle opening rate':quantity+' rate'],
      rpm:['rpm/s','Rotational acceleration'], krpm:['krpm/s','Rotational acceleration'],
      'rev/s':['rev/s²','Rotational acceleration'],
      Hz:['Hz/s',quantity==='Frequency'?'Frequency rate':quantity+' rate'], 'm/s':['m/s²','Linear acceleration'],
      m:['m/s','Linear speed']
    };
    return Object.hasOwn(named,unit)?named[unit]:undefined;
  }
  function describe(raw = {}) {
    const quantities = root.ApexQuantities;
    if (!quantities) throw Error('Load shared quantity definitions before compiling a temporal node');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
        (raw.version !== undefined && raw.version !== version) ||
        !Object.hasOwn(names, raw.op ?? 'previous')) throw Error('Unsupported temporal operation');
    const op = raw.op ?? 'previous';
    const unit = booleanInput.has(op) ? 'bool' : raw.unit ?? (op==='integrator'?'m/s²':'ratio');
    if (!Object.hasOwn(quantities.units,unit)) throw Error('Choose a verified temporal input unit');
    if (unit==='bool' && !booleanInput.has(op)) throw Error('This temporal operation needs a numeric input');
    const quantity = unit==='bool'?'Boolean':raw.quantity ?? quantities.units[unit].quantity ??
      ({ratio:'Proportion',percent:'Proportion',scalar:'Number',Hz:'Frequency','Hz/s':'Frequency rate'})[unit];
    if (typeof quantity !== 'string' || !quantity.trim() || quantity.length > 96) throw Error('Choose the input quantity');
    const input = quantities.port({unit,quantity});
    const initial = raw.initial ?? 0;
    const low = raw.low ?? .2, high = raw.high ?? .55;
    const epsilon = raw.epsilon ?? 0;
    const seconds = raw.seconds ?? .15;
    const gapMs = raw.gapMs ?? 250;
    if (![initial,low,high].every(finite) || op==='counter'&&!boundedInteger(initial,0,Number.MAX_SAFE_INTEGER) ||
        low >= high || !bounded(epsilon,0,1e15) ||
        !bounded(seconds,0,30) || !bounded(gapMs,1,600_000))
      throw Error('Invalid temporal settings. Low must be below High.');
    const config = {version,op,unit,quantity,initial,low,high,epsilon,seconds,gapMs};
    const qualifier = {requiresQuantity:true,operator:names[op],rate:'WIRE19 control evaluation',temporal:descriptions[op]};
    const pulse = {...quantities.port({unit:'bool'}),...qualifier};
    const ports = Object.assign({in:{...input,...qualifier}},
      ['memory','hold','gate'].includes(op)?{gate:pulse}:{}, {reset:pulse});
    let output = pulseOps.has(op) || op==='hysteresis' ? pulse : {...input,...qualifier};
    if (op==='counter') output={...quantities.port({unit:'scalar',quantity:'Number'}),...qualifier};
    if (op==='timer') output={...quantities.port({unit:'s'}),...qualifier};
    if (op==='integrator' || op==='rate') {
      const derived=op==='rate'?rateOutput(unit,quantity):Object.hasOwn(integrated,unit)?integrated[unit]:null;
      if (!derived) throw Error('No verified '+(op==='rate'?'rate':'integral')+' unit for '+unit);
      output={...quantities.port({unit:derived[0],quantity:derived[1]}),...qualifier};
    }
    return {config,inputs:ports,output};
  }

  function create(raw) {
    const plan = describe(raw);
    const {op,initial,low,high,epsilon,seconds,gapMs} = plan.config;
    const size = 64;
    const queue = op==='delay' ? new Float64Array(size) : null;
    const recent = op==='delay' ? new Float64Array(size) : null;
    let head, count, lastTime, intervalMs, timingStatus, previous, memory, opened, permittedAt, began, lastOutput;
    let emissions, delaysDropped = 0, absentSamples = 0, lateSamples = 0, sequence = 0;
    function reset() {
      head=0; count=0; lastTime=undefined; intervalMs=undefined; timingStatus='Waiting for input';
      previous=undefined; memory=initial;
      opened=false; permittedAt=-Infinity; began=undefined; emissions=0;
      lastOutput = plan.output.dataType==='boolean'?false:op==='rate'?undefined:op==='timer'?0:initial;
      return lastOutput;
    }
    reset();

    function step(value, timeMs, gate = false, shouldReset = false) {
      emissions=0;
      if (!finite(timeMs) || timeMs < 0 || lastTime!==undefined && timeMs<lastTime) {
        lateSamples++;
        timingStatus='Out-of-order timestamp ignored';
        return lastOutput;
      }
      if (shouldReset===true) { reset(); lastTime=timeMs; timingStatus='Reset'; return lastOutput; }
      const first=lastTime===undefined;
      const delta=first?0:timeMs-lastTime;
      const gap=lastTime!==undefined&&delta>gapMs;
      lastTime=timeMs;
      const valid=plan.inputs.in.dataType==='boolean'?typeof value==='boolean':finite(value);
      const last=previous;
      previous=valid?value:undefined;
      intervalMs=first?undefined:delta;
      timingStatus=!valid?'Missing input':gap&&(op==='rate'||op==='integrator')?'Rebased after sampling gap':
        first?'Primed':delta===0?'Repeated timestamp':'Sampled';
      if (!valid) absentSamples++;
      if (op==='rate') lastOutput=valid&&last!==undefined&&!gap&&delta>0?(value-last)*1000/delta:undefined;
      else if (op==='previous') lastOutput=last??initial;
      else if (op==='memory') {
        lastOutput=memory;
        if(valid&&gate===true)memory=value;
      } else if (op==='hold') {
        if(valid&&gate===true)memory=value;
        lastOutput=memory;
      } else if (op==='rising'||op==='trigger'||op==='reset') lastOutput=last===false&&value===true;
      else if (op==='falling') lastOutput=last===true&&value===false;
      else if (op==='change') lastOutput=valid&&last!==undefined&&value!==last&&Math.abs(value-last)>=epsilon;
      else if (op==='hysteresis') {
        if(!valid||value<=low)opened=false;
        else if(value>=high)opened=true;
        lastOutput=opened;
      } else if (op==='cooldown') {
        lastOutput=value===true&&timeMs>=permittedAt;
        if(lastOutput)permittedAt=timeMs+seconds*1000;
      } else if (op==='counter') {
        if(value===true)memory=Math.min(Number.MAX_SAFE_INTEGER,memory+1);
        lastOutput=memory;
      } else if (op==='timer') {
        if(value!==true)began=undefined;
        else if(began===undefined)began=timeMs;
        lastOutput=began===undefined?0:(timeMs-began)/1000;
      } else if (op==='integrator') {
        if(valid&&last!==undefined&&!gap&&delta>0){
          const sum=memory+(last*.5+value*.5)*delta*.001;
          if(finite(sum))memory=sum;
        }
        lastOutput=memory;
      } else if (op==='gate') lastOutput=value===true&&gate===true;
      else if (op==='delay') {
        while(count>0&&queue[head]<=timeMs){
          recent[emissions++]=queue[head]; head=(head+1)%size; count--;
        }
        if(value===true){
          const due=timeMs+seconds*1000;
          if(due<=timeMs)recent[emissions++]=due;
          else if(count<size){queue[(head+count)%size]=due;count++;}
          else delaysDropped++;
        }
        lastOutput=emissions>0;
      }
      if (op!=='delay'&&pulseOps.has(op)&&lastOutput===true)emissions=1;
      if (typeof lastOutput==='number'&&!finite(lastOutput))lastOutput=undefined;
      sequence+=emissions;
      return lastOutput;
    }
    return {
      ...plan, step, reset,
      get value(){return lastOutput;},
      get emissions(){return emissions;},
      get sourceSequence(){return sequence;},
      dueAt:index=>recent&&index<emissions?recent[index]:undefined,
      diagnostics:()=>({pending:count,delaysDropped,absentSamples,lateSamples,lastTime,intervalMs,timingStatus})
    };
  }
  const api = Object.freeze({version,names,descriptions,describe,create,createJournal});
  root.ApexTemporal = api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
