import assert from 'node:assert/strict';
import {test} from 'node:test';
import {analyze} from './apex-acoustic-analysis.mjs';

const rate=16000;
const signal=(seconds,fn)=>Float32Array.from({length:rate*seconds},(_,i)=>fn(i/rate));
const tones=(frequencies,seconds=2)=>signal(seconds,t=>frequencies.reduce((v,f)=>v+.12*Math.sin(2*Math.PI*f*t),0));
const peaks=(field,i)=>Array.from({length:8},(_,k)=>field.frames[i*16+k*2]).filter(Boolean);
const matches=(values,f,tolerance=3)=>values.some(v=>Math.abs(v-f)<tolerance);

test('continuous frequencies retain detuning and inharmonic components',()=>{
 const field=analyze(tones([443,721,1189]),rate);
 for(const f of [443,721,1189])assert(matches(peaks(field,20),f));
 assert(field.notes.some(note=>note.n===69&&Math.abs(note.hz-443)<2&&note.end-note.start>1));
});
test('transcription distinguishes major and minor triads, suppresses overtones',()=>{
 for(const [frequencies,notes] of [[[261.63,329.63,392],[60,64,67]],[[261.63,311.13,392],[60,63,67]]]){
  const field=analyze(tones(frequencies),rate);
  for(const pitch of notes)assert(field.notes.some(n=>n.n===pitch&&n.confidence>.2));
 }
 assert.deepEqual([...new Set(analyze(tones([220,440,660]),rate).notes.map(n=>n.n))],[57]);
});
test('sweep, pitch modulation, transient, tremolo and silence',()=>{
 const sweep=analyze(signal(2,t=>.15*Math.sin(2*Math.PI*(300*t+40*t*t))),rate);
 assert(matches(peaks(sweep,20),380));
 const modulation=analyze(signal(2,t=>.15*(1+.5*Math.sin(2*Math.PI*3*t))*Math.sin(2*Math.PI*440*t+4*Math.sin(2*Math.PI*2*t))),rate);
 assert.notDeepEqual(peaks(modulation,10),peaks(modulation,15));
 assert.notEqual(modulation.metrics[8*4],modulation.metrics[10*4]);
 const transient=analyze(signal(2,t=>t>.5&&t<.52?.5*Math.sin(t*29000):0),rate);
 assert(transient.metrics.some((v,i)=>i%4===2&&v>0));
 assert.equal(analyze(new Float32Array(rate),rate).notes.length,0);
 assert.throws(()=>analyze(new Float32Array(0),rate),/Invalid/);
});
