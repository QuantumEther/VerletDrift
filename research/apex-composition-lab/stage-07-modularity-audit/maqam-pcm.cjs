const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const ctx=vm.createContext({console});
for(const name of ['maqam-engine','maqam-oracle','maqam-render'])vm.runInContext(fs.readFileSync(name+'.js','utf8'),ctx);
const {render,wav,sampleRate}=ctx.ModalRenderer;
const graph=require('./maqam-graph.json').graphs.v7;
const reference=render('reference',graph), reconstructed=render('graph',graph);
let rms=0,peak=0,outRms=0,outPeak=0;
reference.forEach((n,i)=>{
  const e=Math.abs(n-reconstructed[i]);
  peak=Math.max(peak,e);rms+=e**2;outRms+=n**2;outPeak=Math.max(outPeak,Math.abs(n));
});
assert(peak<1e-6);
fs.writeFileSync('maqam-reference.wav',wav(reference));
fs.writeFileSync('maqam-reconstructed.wav',wav(reconstructed));
const results={
  scope:'Four-second controlled sine fixture. Shared 48 kHz renderer and ramp. Matched oscillator phase, targets, and smoothing, no sample bank or spatial path.',
  durationSec:reference.length/sampleRate,sampleRate,samples:reference.length,
  referenceRms:Math.sqrt(outRms/reference.length),referencePeak:outPeak,rmsDifference:Math.sqrt(rms/reference.length),peakDifference:peak
};
fs.writeFileSync('maqam-pcm.json',JSON.stringify(results,null,2)+'\n');console.log(results);
