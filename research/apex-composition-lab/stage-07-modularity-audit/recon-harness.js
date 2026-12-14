// This test adapter is appended only to a loopback copy of Stage 07's response.
window.runRecon = async function (graphs) {
  const sr = 48000;
  const empty = { version: 2, nodes: [], links: [] };
  const originalLabour = labourTarget;
  const fromWire = (wireGraph, reset = false) => wireApply(wirePrepareGraph(wireGraph), !reset);
  const baseline = presetSnapshot();
  const elt = id => document.getElementById(id);
  const noFrames = window.requestAnimationFrame;
  window.requestAnimationFrame = cb => cb.name === 'tick' ? 0 : noFrames(cb);

  function seed(context) {
    STATE.mode = context.mode ?? 'running';
    STATE.rpm = context.rpm;
    STATE.throttle = context.throttle;
    STATE.speed = context.speed ?? 0;
    STATE.gear = context.gear ?? 2;
    clutch = context.clutch ?? 0;
    clutchTorque = context.torque ?? 0;
    if(context.strength !== undefined) elt('limiterStrength').value = String(context.strength);
    if(context.amount !== undefined) elt('labourAmount').value = String(context.amount);
    elt('labourOn').checked = !context.bypass;
    elt('fxBypass').checked = false;
    elt('labourDrive').value = String(context.floor ?? 0);
    elt('labourThreshold').value = String(context.threshold ?? 2500);
  }

  const trials = {};
  function create(key, name, notes, traceLabel, input, reference, graphValues, fixture, supplement = {}) {
    // Starting state and graph are explicit. No fixture audio is embedded in the preset.
    const prepared = wirePrepareGraph(graphs[key]);
    wireApply(prepared,false);
    const preset = structuredClone(baseline);
    preset.wireGraph = wireExportGraph();
    preset.studioPatch = studio.prepare({ ...ApexStudioModel.empty(), name }, wireStockScope(prepared.nodes)).data;
    const maxError = Math.max(...reference.map((x,i)=>Math.abs(x-graphValues[i])));
    trials[key] = {
      name, input, original: reference, reconstructed: graphValues, maxError, notes,
      traceLabel, supplement, preset,
      nodes: preset.wireGraph.nodes, links: preset.wireGraph.links,
      logicNodes: preset.wireGraph.nodes.length,
      linkCount: preset.wireGraph.links.length
    };
    if (fixture) trials[key].pcm = fixture;
  }

  function comparePCM(reference, graph, fixture) {
    let peak = 0, square = 0, energy = 0, signalPeak = 0;
    for (let i=0;i<reference.length;i++) {
      const delta = reference[i]-graph[i];
      peak = Math.max(peak,Math.abs(delta));
      signalPeak = Math.max(signalPeak,Math.abs(reference[i]));
      square += delta**2;
      energy += reference[i]**2;
    }
    const n = reference.length;
    return { reference: Array.from(reference), graph: Array.from(graph), rate: sr, fixture,
      metrics:{peak, rms:Math.sqrt(square/n), signalPeak, signalRms:Math.sqrt(energy/n), samples:n} };
  }

  // The real updateLabour writes AudioParams against the supplied logical clock.
  // Those parameter schedules and the original production filter/oscillator
  // topology are then rendered by Chromium's OfflineAudioContext.
  const labourInputs = Array.from({length:136},(_,i)=>{
    const throttle = i<20?.23:i<72?.72:i<100?.36:.08;
    const rpm = i<64?760+i*31:2720-(i-64)*22;
    const torque = fullTorque(rpm) * (i<48?.72:.54);
    return { rpm, throttle, torque, gear: i>116?0:2, clutch: i>63&&i<71?1:0, dt: i%2?.015:.021,
      bypass:i>=102&&i<110, amount:i<45?.65:.82, mode:i>129?'off':'running' };
  });
  const sumTime = inputs => inputs.reduce((sum,input)=>sum+input.dt,0);
  async function labourPath(inputs, graphPath, captureAudio = false) {
    let time = 0;
    let context, oscillator;
    AC = undefined;
    LABOUR_FX = undefined;
    if (captureAudio) {
      context = new OfflineAudioContext(1,Math.ceil(sr*sumTime(inputs)),sr);
      AC = {
        get currentTime(){return time;},
        createGain: context.createGain.bind(context),
        createBiquadFilter: context.createBiquadFilter.bind(context),
        createOscillator: context.createOscillator.bind(context)
      };
      FX_INPUT = context.createGain();
      FX_INPUT.connect(context.destination);
      setupLabourFX();
      oscillator = context.createOscillator();
      oscillator.type = 'triangle';
      const gain = context.createGain();
      gain.gain.value = .12;
      oscillator.connect(gain).connect(LABOUR_FX.input);
      oscillator.start(0);
    }
    fromWire(graphPath ? graphs.labour : empty,true);
    // Leave loadSmooth's diagnostic load available, remove the legacy excitation result.
    labourTarget = graphPath ? function(rpm,throttle,torque,gear,clutch) {
      return { load: engineDriveLoad(rpm,throttle,torque,gear,clutch), labour: NaN };
    } : originalLabour;
    labourSmooth = 0;
    loadSmooth = 0;
    const trace = [];
    try {
      for (const step of inputs) {
        seed(step);
        if (oscillator) oscillator.frequency.setValueAtTime(Math.max(10,step.rpm/30),time);
        wireEvaluate(step.dt);
        updateLabour(step.dt);
        trace.push(labourSmooth);
        time += step.dt;
      }
      return { trace, audio: context ? (await context.startRendering()).getChannelData(0) : undefined };
    } finally {
      labourTarget = originalLabour;
      AC = LABOUR_FX = FX_INPUT = undefined;
    }
  }
  const labourA = await labourPath(labourInputs,false,true);
  const labourB = await labourPath(labourInputs,true,true);
  const floorInputs = labourInputs.map(input=>({...input,floor:.23,threshold:2750}));
  const floorA = await labourPath(floorInputs,false);
  const floorB = await labourPath(floorInputs,true);
  create('labour','Low-RPM labour excitation',
    'The native graph replaces the low-RPM target. The host supplies engineLoad and applies its own enable checks, attack/release, filter bank, firing oscillator and routing. The trial invalidates the legacy target in path B.',
    'Smoothed labour ratio',labourInputs,labourA.trace,labourB.trace,
    comparePCM(labourA.audio,labourB.audio,'Chromium OfflineAudioContext, Stage 07 labour DSP, driven triangle input'),
    { unmirroredFloor: .23, threshold: 2750, outOfScopeMaxError: Math.max(...floorA.trace.map((x,i)=>Math.abs(x-floorB.trace[i]))) });

  const crankInputs = Array.from({length:148},(_,i)=>({
    rpm: i<20?4750+i*76:i<67?6295+(i-20)*5.8:i<100?6600-(i-67)*52:6240+(i-100)*27,
    throttle: i<35?.93:i<52?.13+(i-35)*.043:i<100?.69:.90,
    strength: i<75?.55:.83,
    dt:(i%2?768:1024)/sr
  }));
  function renderCycles(inputs, cutFor, weightsFor, anchors) {
    const renderer = new CycleRenderer(sr);
    renderer.receive({type:'bank',anchors});
    const total = inputs.reduce((count,step)=>count+Math.round(step.dt*sr),0);
    const output = new Float32Array(total);
    let cursor=0;
    const events=[];
    for(const [index,step] of inputs.entries()){
      renderer.receive({type:'mix',rpm:step.rpm,cut:cutFor(index),weights:weightsFor(index)});
      const samples=Math.round(step.dt*sr);
      for(let len=0;len<samples;len+=128){
        renderer.render(output.subarray(cursor,cursor+128),cursor/sr);
        cursor += 128;
        events.push(...renderer.diagEvents.splice(0));
        renderer.diagCycles.length=0;
      }
    }
    return {output,phase:renderer.phase,events};
  }
  function harmonicBank(id,index) {
    const pcm = Float32Array.from({length:1024},(_,i)=>{
      const phase=2*Math.PI*i/1024;
      return .17*Math.sin(phase)+.07*Math.sin((2+index)*phase)+.037*Math.sin((5+index)*phase);
    });
    return {id,cycles:1,offset:0,pcm};
  }
  function runValue(graph, inputs, read){
    fromWire(graph,true);
    return inputs.map(step=>{seed(step);wireEvaluate(step.dt);return read();});
  }
  const cutA = crankInputs.map(step=>limiterAmount(step.rpm,6500,step.throttle,step.strength));
  const cutB = runValue(graphs.limiter,crankInputs,()=>wireRead('node-limiter-cut'));
  const limiterAnchor = [harmonicBank('engine',0)];
  const limiterA = renderCycles(crankInputs,i=>cutA[i],()=>[['engine',1]],limiterAnchor);
  const limiterB = renderCycles(crankInputs,i=>cutB[i],()=>[['engine',1]],limiterAnchor);
  create('limiter','Acoustic limiter cut command',
    'Both paths feed the real Stage 07 CycleRenderer with an identical controlled anchor. The graph path substitutes its own cut value, keeping the renderer’s internal soft attenuation pattern and phase accumulation.',
    'Cut depth',crankInputs,cutA,cutB,
    comparePCM(limiterA.output,limiterB.output,'Production CycleRenderer called in 128-sample blocks with a synthetic harmonic anchor'),
    { events:limiterA.events.filter(e=>e.kind==='cut').length,
      eventParity: JSON.stringify(limiterA.events)===JSON.stringify(limiterB.events), phaseDelta: Math.abs(limiterA.phase-limiterB.phase),
      redline:6500, otherLimitExample:{rpm:6470, throttle:.8, strength:.83, phase6500:limiterAmount(6470,6500,.8,.83),
        phase10000:limiterAmount(6470,10000,.8,.83)} });

  const bankInputs = Array.from({length:148},(_,i)=>({
    rpm: i<80?920+i*117:10400-(i-80)*128, throttle:.65, dt:(i%2?768:1024)/sr
  }));
  const factors=[1,1.5,2,2.5];
  const anchorIds = factors.map(String);
  const bankA = bankInputs.map(step=>factors.map(factor=>sourceWeights(Math.min(10000,step.rpm),new Set(factors.slice(1))).get(factor)));
  const bankB = runValue(graphs.banks,bankInputs,()=>factors.map((_,i)=>wireRead('node-bank-'+i)));
  const banksToRenderer = values => i=>values[i].map((w,k)=>[anchorIds[k],w]);
  const renderA = renderCycles(bankInputs,()=>0,banksToRenderer(bankA),anchorIds.map(harmonicBank));
  const renderB = renderCycles(bankInputs,()=>0,banksToRenderer(bankB),anchorIds.map(harmonicBank));
  const absent = bankInputs.map(step=>sourceWeights(step.rpm,new Set([2,2.5])));
  create('banks','Extended-RPM bank handoff',
    'Each factor has its own native graph output. The graph substitutes four source weights, after which both paths feed the same CycleRenderer. The composition fixes asset availability. The actual host chooses a skip-bank profile dynamically.',
    '×2 source weight',bankInputs,bankA.map(a=>a[2]),bankB.map(a=>a[2]),
    comparePCM(renderA.output,renderB.output,'Production CycleRenderer with four synthetic harmonic anchors and a matched RPM sweep'),
    { factors, allChannelsMaxError:Math.max(...bankA.flatMap((row,i)=>row.map((a,j)=>Math.abs(a-bankB[i][j])))),
      weightSumError:Math.max(...bankB.map(row=>Math.abs(row.reduce((a,x)=>a+x,0)-1))),
      missingX1_5MaxError:Math.max(...absent.flatMap((row,i)=>factors.map((f,j)=>Math.abs((row.get(f)??0)-bankB[i][j])))) });

  const roadInputs = Array.from({length:136},(_,i)=>({
    rpm:930+i*12, speed:i<60?i*.2:(130-i)*.2, throttle:i%30<15?.02:.85,
    dt:.02, brake:i>=62&&i<93, shift:i===48||i===49, accel:i<40?0:i<62?1.95:-2.4,
    torque:i<40?0:i<60?.67:-.90, engagement:i<40?0:.94
  }));
  const roadA = roadInputs.map(x=>coastTarget(x.speed,x.throttle,true,x.torque,x.engagement,x.accel,x.brake,x.shift));
  const bareRoad = roadInputs.map(x=>coastTarget(x.speed,x.throttle,true));
  const roadB = runValue(graphs.coasting,roadInputs,()=>wireRead('node-coast-target'));
  create('coasting','Road texture target subset',
    'The graph independently recreates speed onset and closed-pedal contribution. The complete legacy coast path also reads braking, shift context, signed acceleration and backdrive torque. No WAV decoder, loop, dynamic release or spatial path was reproduced.',
    'Road texture target',roadInputs,roadA,roadB,undefined,
    { bareMaxError:Math.max(...bareRoad.map((x,i)=>Math.abs(x-roadB[i]))), referenceRestrictedToSpeedAndThrottle:bareRoad });

  const benchmark = {};
  // Comparisons are warm browser scripting batches. Exclude DevTools, graph validation,
  // DOM measurement, rendering and AudioWorklet deadlines.
  for(const [key,graph] of Object.entries(graphs)){
    const input = key==='labour'?labourInputs:key==='limiter'?crankInputs:key==='banks'?bankInputs:roadInputs;
    const duration = draft=>{
      fromWire(draft,true);
      const start=performance.now();
      for(let i=0;i<4500;i++){
        const sample=input[i%input.length];
        STATE.rpm=sample.rpm;
        STATE.throttle=sample.throttle;
        STATE.speed=sample.speed??0;
        wireEvaluate(sample.dt);
      }
      return (performance.now()-start)*1000/4500;
    };
    seed(input[40]);duration(graph);
    const baseline=[], active=[];
    for(let i=0;i<7;i++){
      if(i%2){active.push(duration(graph));baseline.push(duration(empty));}
      else {baseline.push(duration(empty));active.push(duration(graph));}
    }
    const med=a=>a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)];
    benchmark[key]={emptyUsPerEval:med(baseline),graphUsPerEval:med(active),emptyTrials:baseline,graphTrials:active};
  }

  const q = ApexQuantities;
  const {make,empty:emptyStudio,link}=ApexStudioModel;
  const derivative = { id:'node-throttle-roc',kind:'typedRate',profile:'throttle-ratio' };
  const amountTest = { ...empty,version:3,nodes:[derivative],links:[
    {source:'throttle',target:derivative.id,port:'in',binding:q.author(wireQuantity('throttle'),q.derivativePort('throttle-ratio','in'))}
  ] };
  fromWire(amountTest,true);
  const sample = make('e3-voice','sample');
  const cannot = f=>{try{f();return null;}catch(e){return e.message;}};
  const eventPortRejected = cannot(()=>studio.prepare({...emptyStudio(),nodes:[sample],links:[link(derivative.id,sample.id,'trigger')]}));
  const typedSpeedRejected = cannot(()=>wirePrepareGraph({...amountTest,nodes:[{...derivative,profile:'vehicle-speed'}]}));
  fromWire(empty,true);
  return { trials, benchmark, gaps:{eventPortRejected,typedSpeedRejected}, capabilities:{
    labComparable: ['labour','limiter','banks'],
    unitTolerance: 1e-12,
    pcmTolerance: 1e-6,
    sampleClock: 'Synthetic 15–21 ms labour ticks and 768/1024 sample renderer blocks at 48 kHz',
    dependencies: 'No recordings, audio hardware or production engine load. Uses Stage 07 host, stock signals, graph evaluators and retained audio kernels.'
  }};
};
