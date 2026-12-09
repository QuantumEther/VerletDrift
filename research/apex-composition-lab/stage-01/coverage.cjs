// Separate cold run. Exercise user-facing import recovery and a short dense score.
const assert=require('node:assert/strict');
module.exports=async function coverage(page) {
  const file=page.locator('#eb9File'), status=page.locator('#afStatus');
  await file.setInputFiles({name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('invalid fixture')});
  await page.waitForFunction(()=>document.querySelector('#afStatus').textContent.startsWith('Import failed'));
  const rejected=await status.textContent();
  const frames=32000, sr=16000, bytes=Buffer.alloc(44+frames*2);
  bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);
  bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(sr,24);
  bytes.writeUInt32LE(sr*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(frames*2,40);
  for(let i=0;i<frames;i++)bytes.writeInt16LE(Math.round(3000*Math.sin(2*Math.PI*443*i/sr)),44+i*2);
  await file.setInputFiles({name:'known.wav',mimeType:'audio/wav',buffer:bytes});
  await page.waitForFunction(()=>/Analysis complete|Cached analysis loaded/.test(document.querySelector('#afStatus').textContent));
  const recovered=await status.textContent(),events=[];
  for(let n=60;n<68;n++) events.push(n===60?0:1,0x90,n,72);
  for(let n=60;n<68;n++) events.push(n===60?96:0,0x80,n,0);
  events.push(0,255,47,0);
  const header=Buffer.from('4d546864000000060000000100604d54726b00000000','hex');
  header.writeUInt32BE(events.length,18);
  await file.setInputFiles({name:'close-entries.mid',mimeType:'audio/midi',buffer:Buffer.concat([header,Buffer.from(events)])});
  await page.waitForFunction(()=>document.querySelector('#eb9FileInfo').textContent.includes('SMF 0'));
  const midi=await page.locator('#eb9FileInfo').textContent();assert.match(midi,/SMF 0/);
  return {rejected,recovered,midi,events};
};
