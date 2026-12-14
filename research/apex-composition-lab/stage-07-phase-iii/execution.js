/* Isolated benchmark kernels. No patch loading or runtime modification. */
((root) => {
  "use strict";
  const ops = Object.freeze({
    add: (a, b) => a + b,
    multiply: (a, b) => a * b,
    affine: (a, b, c) => a * b + c,
    gt: (a, b) => Number(a > b),
    select: (condition, yes, no) => condition ? yes : no,
    clamp: (n, low, high) => Math.max(low, Math.min(high, n))
  });
  const arities = {add:2, multiply:2, affine:3, gt:2, select:3, clamp:3};
  const layouts = ["chain","fan","conditional","constants","repeated"];

  function makeGraph(size, layout) {
    if (!Number.isInteger(size) || size < 5 || size > 1000 || !layouts.includes(layout)) throw Error("Invalid graph fixture");
    const graph = {nodes:[], output:"n"+(size-1)};
    const add = (op, args) => {
      const id = "n"+graph.nodes.length;
      graph.nodes.push({id,op,args});
      return id;
    };
    const anchor = add("affine",["signal", .4, .1]);
    let prev = anchor;
    while (graph.nodes.length < size) {
      const remaining = size - graph.nodes.length;
      if (layout === "fan" && remaining >= 3) {
        const left = add("multiply",[prev, .42]);
        const right = add("multiply",[prev, .36]);
        prev = add("add",[left,right]);
      } else if (layout === "conditional" && remaining >= 3) {
        const gate = add("gt",["signal", .55]);
        const shaped = add("affine",[prev,.95,.07]);
        prev = add("select",[gate,shaped,prev]);
      } else if (layout === "constants" && remaining >= 3) {
        const sum = add("add",[.09, .01]);
        const coefficient = add("multiply",[sum, .25]);
        prev = add("affine",[prev,.97,coefficient]);
      } else if (layout === "repeated" && remaining >= 3) {
        const familiar = add("affine",[anchor,.4,.1]);
        // Deliberately unreachable pure arithmetic. It should disappear during planning.
        add("multiply",[anchor, .71]);
        prev = add("affine",[prev,.98,familiar]);
      } else {
        prev = add("affine",[prev,.997,.001]);
      }
    }
    return graph;
  }

  function interpret(graph, signal) {
    const values = Object.assign(Object.create(null), {signal});
    for (const node of graph.nodes) {
      const args = node.args.map(a => typeof a === "string" ? values[a] : a);
      values[node.id] = ops[node.op](...args);
    }
    return values[graph.output];
  }

  function validate(graph) {
    if (!graph || !Array.isArray(graph.nodes) || graph.nodes.length > 1000) throw Error("Invalid node list");
    const seen = new Set(["signal"]);
    for (const node of graph.nodes) {
      if (typeof node.id !== "string" || seen.has(node.id)) throw Error("Duplicate or invalid node");
      if (!Object.hasOwn(arities,node.op) || !Array.isArray(node.args) || node.args.length !== arities[node.op]) throw Error("Unknown operation or arity");
      for (const value of node.args) {
        if (typeof value === "string" ? !seen.has(value) : !Number.isFinite(value)) throw Error("Expected finite constant or upstream node");
      }
      seen.add(node.id);
    }
    if (!seen.has(graph.output)) throw Error("Invalid output");
  }

  function prepare(graph, optimize = false) {
    validate(graph);
    const reachable = new Set([graph.output]);
    if (optimize) {
      for (let i = graph.nodes.length - 1; i >= 0; i--) {
        const node = graph.nodes[i];
        if (reachable.has(node.id)) for (const arg of node.args) if (typeof arg === "string") reachable.add(arg);
      }
    }
    const signalColumn = 0;
    const slots = new Map([["signal",signalColumn]]);
    const constants = new Map();
    const expressions = new Map();
    const names = Object.keys(ops);
    const instructions = [];
    let columnCount = 1;
    function constant(value) {
      // Distinguish the signed zero representations.
      const key = Object.is(value,-0) ? "-0" : value;
      if (!constants.has(key)) constants.set(key,{slot:columnCount++,value});
      return constants.get(key).slot;
    }
    const stats = {folded:0,merged:0,removed:0,instructions:0,storageBytes:0};
    const bySlot = new Map();
    for (const node of graph.nodes) {
      if (optimize && !reachable.has(node.id)) { stats.removed++; continue; }
      const args = node.args.map(arg=>typeof arg === "string" ? slots.get(arg) : constant(arg));
      for (const arg of node.args) if (typeof arg !== "string") bySlot.set(constant(arg),arg);
      if (optimize && args.every(arg=>bySlot.has(arg))) {
        const result = ops[node.op](...args.map(arg=>bySlot.get(arg)));
        const slot = constant(result);
        bySlot.set(slot,result);
        slots.set(node.id,slot);
        stats.folded++;
        continue;
      }
      const key = node.op + ":" + args.join(",");
      if (optimize && expressions.has(key)) {
        slots.set(node.id,expressions.get(key));
        stats.merged++;
        continue;
      }
      const dest = columnCount++;
      expressions.set(key,dest);
      slots.set(node.id,dest);
      instructions.push([names.indexOf(node.op),dest,args[0],args[1],args[2] ?? 0]);
    }
    const program = Int32Array.from(instructions.flat());
    const values = new Float64Array(columnCount);
    for (const {slot,value} of constants.values()) values[slot] = value;
    const resultSlot = slots.get(graph.output);
    stats.instructions=instructions.length;
    stats.storageBytes=program.byteLength+values.byteLength;
    return {stats, evaluate(signal) {
      values[signalColumn] = signal;
      for (let i=0;i<program.length;i+=5) {
        const dest=program[i+1], a=values[program[i+2]], b=values[program[i+3]], c=values[program[i+4]];
        switch (program[i]) {
          case 0: values[dest]=a+b; break;
          case 1: values[dest]=a*b; break;
          case 2: values[dest]=a*b+c; break;
          case 3: values[dest]=Number(a>b); break;
          case 4: values[dest]=a?b:c; break;
          case 5: values[dest]=Math.max(b,Math.min(c,a)); break;
        }
      }
      return values[resultSlot];
    }};
  }

  function stats(samples) {
    const sorted = samples.slice().sort((a,b)=>a-b);
    const rank = p => sorted[Math.min(sorted.length-1,Math.ceil(sorted.length*p)-1)];
    return {samples:samples.length, median:rank(.5),p95:rank(.95),p99:rank(.99),worst:sorted.at(-1)};
  }

  function measure(fn, inputs, {batches=101,calls=50,warm=300,minBatchMs=.9}={}) {
    let sink=0;
    for(let i=0;i<warm;i++) sink+=fn(inputs[i%inputs.length]);
    while(calls<8192){
      const start=performance.now();
      for(let i=0;i<calls;i++)sink+=fn(inputs[i%inputs.length]);
      if(performance.now()-start>=minBatchMs)break;
      calls*=2;
    }
    const times=[];
    for (let batch=0;batch<batches;batch++) {
      const start=performance.now();
      for(let j=0;j<calls;j++) sink+=fn(inputs[(batch+j)%inputs.length]);
      times.push((performance.now()-start)*1000/calls);
    }
    if (!Number.isFinite(sink)) throw Error("Unexpected benchmark result");
    return {...stats(times),callsPerBatch:calls,checksum:sink};
  }

  function synthetic(size, layout, settings) {
    let graph,prepared,optimized;
    // Batched setup avoids reporting zero due to a browser's coarse timer.
    function setup(construct){
      const samples=[];
      for(let i=0;i<20;i++){
        const start=performance.now();
        for(let j=0;j<10;j++)construct();
        samples.push((performance.now()-start)*100);
      }
      return stats(samples);
    }
    const constructionUs=setup(()=>{graph=makeGraph(size,layout);});
    const preparationUs=setup(()=>{prepared=prepare(graph,false);});
    const optimizationUs=setup(()=>{optimized=prepare(graph,true);});
    const inputs=Array.from({length:64},(_,i)=>i/63);
    let maxError=0;
    for (const input of inputs) {
      const wanted=interpret(graph,input);
      for(const plan of [prepared,optimized]) maxError=Math.max(maxError,Math.abs(wanted-plan.evaluate(input)));
    }
    if(maxError>1e-12) throw Error("Plan is not equivalent to the reference graph");
    const edited=JSON.parse(JSON.stringify(graph));
    edited.nodes[0].args[1]=.5;
    const activeBefore=optimized.evaluate(.8);
    const startEdit=performance.now();
    const next=prepare(edited,true);
    const editPreparationUs=(performance.now()-startEdit)*1000;
    if (optimized.evaluate(.8)!==activeBefore || Math.abs(next.evaluate(.8)-interpret(edited,.8))>1e-12) throw Error("Edit changed the active plan or miscompiled the replacement");
    return {
      size,layout,maxError,constructionUs,preparationUs,optimizationUs,
      editPreparationUs,plan:optimized.stats,preparedPlan:prepared.stats,
      interpreted:measure(input=>interpret(graph,input),inputs,settings),
      prepared:measure(prepared.evaluate,inputs,settings),optimized:measure(optimized.evaluate,inputs,settings),
      explicitAllocations:{interpretedArgumentArraysPerCall:graph.nodes.length,interpretedValueObjectsPerCall:1,plannedScratchArraysPerCall:0}
    };
  }

  const api = {layouts,makeGraph,interpret,prepare,measure,synthetic};
  if(typeof module==="object") module.exports=api;
  else root.ApexExecution=api;
})(globalThis);
