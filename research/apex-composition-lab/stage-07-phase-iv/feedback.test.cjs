'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope={};
for(const name of ['feedback-core.js','../stage-07/quantities.js','bridge-core.js'])
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,name),'utf8'),scope);
const lab=scope.ApexFeedbackLab,graph=lab.defaultGraph(),result=lab.render(graph);
const off=lab.render({...graph,couplingRate:0});
const changedDelay=lab.render({...graph,edges:graph.edges.map(edge=>({...edge,delayMs:2}))});
function summary(row){
  return {peak:row.peak,rms:row.rms,peakByMode:[...row.peakByMode],gain:row.maxRowGain,events:row.renderedEvents,
    ringBytes:row.ringBytes,bound:row.bound,lastEnergy:row.energy.at(-1)};
}
assert.equal(result.pcm.length,192000);
assert.equal(result.witnesses.length,6);
assert.equal(off.peakByMode[1],0);
assert.equal(off.peakByMode[2],0);
assert(result.peakByMode[1]>.05&&result.peakByMode[2]>.05);
assert.notEqual(changedDelay.peakByMode[1],result.peakByMode[1]);
assert(result.energy.at(-1)<result.energy[0]*.001);
assert(result.maxRowGain<1);
assert.throws(()=>lab.prepare({...graph,edges:graph.edges.map(edge=>({...edge,delayMs:0}))}),/Algebraic loop A → B → C → A|Algebraic loop/);
const acyclic=lab.render({...graph,edges:[{from:'A',to:'B',delayMs:0,weight:1},{from:'B',to:'C',delayMs:0,weight:1}]});
assert.equal(acyclic.witnesses.length,0);
assert(acyclic.peakByMode[2]>0);
assert.throws(()=>lab.prepare({...graph,couplingRate:Infinity}),/Coupling rate/);
assert.throws(()=>lab.prepare({...graph,impulses:Array.from({length:17},()=>graph.impulses[0])}),/budget/);
const spectrum=lab.spectrum(result.pcm,result.sampleRate);
const peak=spectrum.reduce((a,b)=>a.db>b.db?a:b);
assert(peak.hz>198&&peak.hz<241);
const damped=lab.render({...graph,modes:graph.modes.map(mode=>({...mode,decay:.075}))});
assert(damped.energy.at(-3)<result.energy.at(-3));
const stress=[];
for(const sampleRate of [44100,48000,96000])for(const delayMs of [.01,130,250]){
  const g={...graph,sampleRate,duration:3,couplingRate:80,
    edges:graph.edges.map(edge=>({...edge,delayMs})),
    impulses:Array.from({length:16},(_,i)=>({at:i*.10,target:['A','B','C'][i%3],level:1}))};
  const r=lab.render(g);
  assert(r.pcm.every(Number.isFinite));
  assert(r.peak<=.24);
  assert(r.peakByMode.every(x=>x<=r.bound+1e-9));
  assert(r.maxRowGain<1);
  stress.push({sampleRate,delayMs,...summary(r)});
}
const bridge=scope.ApexPublicationLab,channel=bridge.createChannel(bridge.defaultContract());
channel.begin(1,16);
assert.equal(channel.read(),null);
assert.throws(()=>channel.publish('other',75),/Writer conflict/);
channel.publish(channel.contract.writer,52);
assert.equal(channel.read(),null);
assert.throws(()=>channel.publish(channel.contract.writer,70),/already published/);
channel.commit();
assert.throws(()=>channel.begin(1,32),/monotonic/);
channel.begin(2,16);
assert.equal(channel.read().value,.52);
assert(Object.isFrozen(channel.read()));
assert.throws(()=>channel.publish(channel.contract.writer,NaN),/finite/);
channel.commit();
channel.begin(3,17);
assert.equal(channel.read(),null);
channel.reset();
assert.throws(()=>channel.read(),/inside/);
assert.throws(()=>bridge.createChannel({...bridge.defaultContract(),source:{unit:'Hz',quantity:'Frequency'}}),/compatible/);
const portable=bridge.createDemo(),trace=Array.from({length:6},(_,i)=>portable.step({dtMs:[16,33,13][i%3]}));
assert.equal(trace[0].effective,.8);assert.equal(trace[1].effective,.5);
assert(Math.abs(trace[2].effective-.425)<1e-12);
assert(trace.every(r=>r.sameFrameReadStable));
const metrics={units:'Uncalibrated modal and digital audio units',default:summary(result),uncoupled:summary(off),
  changedDelay:summary(changedDelay),damped:summary(damped),spectrumPeak:peak,instantaneousAcyclic:summary(acyclic),
  rejection:['algebraic loop','nonfinite settings','excess impulses'],stress};
fs.writeFileSync(path.join(__dirname,'feedback-results.json'),JSON.stringify(metrics,null,2)+'\n');
fs.writeFileSync(path.join(__dirname,'feedback-example.json'),JSON.stringify(graph,null,2)+'\n');
fs.writeFileSync(path.join(__dirname,'bridge-example.json'),JSON.stringify(bridge.defaultContract(),null,2)+'\n');
console.log('PASS delayed feedback, nine stress trials and typed publication contract');
