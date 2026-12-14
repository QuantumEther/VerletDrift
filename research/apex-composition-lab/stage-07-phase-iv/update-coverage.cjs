'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const scope={window:{}};
vm.runInNewContext(fs.readFileSync('../stage-07-phase-iii/coverage-data.js','utf8'),scope);
const previous=scope.window.apexCoverageData;
const solverScope={module:{exports:{}}};
vm.runInNewContext(fs.readFileSync('../stage-07-phase-iii/coverage-solver.js','utf8'),solverScope);
const {makeModel}=solverScope.module.exports;
const evidence={
  'transient-blip':{after:'C',boundary:'Timestamped input, graph and playback path verified with generated fixture. Original recording absent.',file:'blip.html',
    missing:'Historical bank waveform, crossfades and recording comparison remain.'},
  'typed-derivative':{after:'A',boundary:'Prior throttle/RPM retained. Added verified vehicle-speed derivative profile.',file:'temporal.md',
    missing:'Continuous force, steering, brake/clutch analog sampling and higher derivative domains.'},
  'pedal-demand':{after:'D',boundary:'Native input changes are journalled before frame sampling.',file:'temporal.md',
    missing:'Separate raw source ownership and a full replacement of host arbitration.'},
  'maqam-root':{after:'C',boundary:'Native editable table, bounded nearest search and tuned outputs in an enterable group.',file:'collections.html',
    missing:'Remaining original scale/voice semantics and source-library equivalence.'},
  'maqam-score':{after:'D',boundary:'Map, index and typed lookup form reusable components.',file:'collections.html',
    missing:'Score transport, phrase/ensemble timing and event scheduling.'},
  'maqam-voice':{after:'C',boundary:'New numerical pitch group routes to an existing sample voice.',file:'collections.html',
    missing:'Independent sustained legacy bank scheduling, ensemble normalization and matching PCM.'},
  'drone-pattern':{after:'D',boundary:'Tables support degree lookup. Phase III reference still covers deterministic comparison.',file:'collections.html',
    missing:'Clock/phrase-state wiring and integer operations for V8 pattern generation.'},
  'bayan-coupling':{after:'C',boundary:'Runtime parameter metadata and native scheduling preserved.',file:'ownership-audit.md',
    missing:'Complete authorable multi-parameter macro ownership.'},
  'road-blend':{after:'C',boundary:'Timing, table and arithmetic primitives available. Original blend pipeline remains in service.',file:'ARCHITECTURE.md',
    missing:'Full brake/clutch/speed context, recording policy and output insertion.'},
  'space-geometry':{after:'C',boundary:'Bounded nearest-rod graph and isolated resonator lab demonstrate smaller problems.',file:'feedback.html',
    missing:'Existing listener network and acoustic contribution comparison.'},
  'wire-destination':{after:'C',boundary:'Registry, Finder and explicit delayed publication experiment.',file:'bridge.html',
    missing:'Production reverse publication with complete target ownership policy.'}
};
const next={...previous,behaviors:previous.behaviors.map(row=>{
  const e=evidence[row.id];
  return {...row,before:row.class,class:e?.after??row.class,phaseIV:e??null};
})};
const before=makeModel(previous),after=makeModel(next);
const compute=model=>({
  eligible:model.eligible.length,
  optimum:[5,8,10,12,15].map(budget=>({budget,...model.solve({budget})})),
  counts:model.metrics().map(({id,direct,transitive,immediate,bundled,controls,subsystemCount,dependencyCentrality})=>
    ({id,direct,transitive,immediate,bundled,controls,subsystemCount,dependencyCentrality}))
});
const out={before:compute(before),after:compute(after),
  wholeFamiliesCompleted:[],evidenceRecords:Object.keys(evidence).length,
  notes:'Whole-family prerequisites retained when the larger contract remains partial. A scoped example is counted in evidence, not as a full legacy retirement.',
  rows:next.behaviors};
if(out.before.eligible!==38||out.after.eligible!==38||out.after.optimum.find(row=>row.budget===10).count!==15)
  throw Error('Projected coverage denominator or optimum changed without review');
fs.writeFileSync('coverage-results.json',JSON.stringify(out,null,2)+'\n');
fs.writeFileSync('coverage-data.js','window.ApexPhase4Coverage='+JSON.stringify({source:next,result:out},null,2)+';\n');
const q=value=>'"'+String(value??'').replaceAll('"','""')+'"';
fs.writeFileSync('coverage-evidence.csv','id,name,before,after,scope,remaining\n'+
  next.behaviors.map(row=>[row.id,row.name,row.before,row.class,row.phaseIV?.boundary??'No new equivalence claim',
    row.phaseIV?.missing??row.missing.join(', ')].map(q).join(',')).join('\n')+'\n');
console.log('Recalculated original and Phase IV coverage across '+next.behaviors.length+' behaviours');
