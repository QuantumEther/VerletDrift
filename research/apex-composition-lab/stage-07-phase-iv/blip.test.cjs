'use strict';
const {readFileSync,writeFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const glob=vm.createContext({});
for(const name of ['../stage-07/quantities.js','../stage-07/temporal.js','../stage-07/blip.js','blip-scenarios.js'])
 vm.runInContext(readFileSync(path.resolve(__dirname,name),'utf8'),glob);
const api=glob.ApexBlip,scenarios=glob.ApexBlipScenarios;
const factory=api.factory(),saved=JSON.parse(JSON.stringify(factory));
const results=scenarios.rows.map(scenario=>{
 const replay=scenarios.simulate(saved,scenario);
 assert.equal(replay.triggered.length,scenario[2],scenario[0]+' trigger count');
 assert.equal(replay.scheduled,scenario[3],scenario[0]+' playback count');
 if(scenario[4]!==undefined)assert.equal(replay.triggered[0].slot,scenario[4]);
 return replay;
});
const graph=JSON.parse(JSON.stringify(factory));
graph.nodes.find(n=>n.id==='slope').params.sensitivity=0;
assert.equal(scenarios.simulate(graph,scenarios.rows[1]).triggered.length,0,'Disabled sensitivity');
graph.nodes.find(n=>n.id==='slope').links.value='clip';
assert.throws(()=>api.compile(graph),/Incompatible/);
graph.nodes.find(n=>n.id==='slope').links.value='pedal';
graph.nodes.find(n=>n.id==='gate').links.a='rearm';
assert.throws(()=>api.compile(graph),/cycle/);
assert.equal(JSON.stringify(api.compile(saved).data),JSON.stringify(saved),'Factory JSON canonical');
writeFileSync(path.resolve(__dirname,'blip-factory.json'),JSON.stringify(saved,null,2)+'\n');
writeFileSync(path.resolve(__dirname,'blip-results.json'),JSON.stringify({
 source:'Deterministic generated fixture bank; discrete stimulus. Exact timestamps and stable sequence. Smoothed trace is the documented fixture computation.',
 cases:results
},null,2)+'\n');
console.log('PASS recorded blip graph across '+results.length+' scenarios, graph round trip, sensitivity and link validation');
