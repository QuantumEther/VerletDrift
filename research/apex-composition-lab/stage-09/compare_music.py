"""Build a private synchronized player from compare_drive.py with M41_MUSICAL=1."""
import base64
import io
import json
import os
from pathlib import Path
import wave

import numpy as np

out = Path(os.environ['M3_PROOF']).resolve()
if any((d / '.git').is_file() or (d / '.git' / 'HEAD').exists() for d in [out, *out.parents]):
    raise ValueError('Keep renders outside Git.')
payload = json.loads((out / 'trace.json').read_text())
tracks = np.load(out / 'renders.npz')['pcm']
road = np.load(out / 'road.npz')['pcm']

def wav(channels):
    stream = io.BytesIO()
    with wave.open(stream, 'wb') as audio:
        audio.setparams((len(channels), 2, payload['sr'], 0, 'NONE', 'NONE'))
        audio.writeframes(np.round(np.clip(channels.T, -1, 1) * 32767).astype('<i2').tobytes())
    return base64.b64encode(stream.getvalue()).decode('ascii')

media = {}
for i, pcm in enumerate(tracks):
    for key, samples in dict(master=pcm[4:6], engine=pcm[0:1], foundation=pcm[1:2], extension=pcm[2:3]).items():
        media[f'{i}/{key}'] = [wav(samples), float(np.sqrt(np.mean(samples ** 2)))]
for key, samples in zip(('roadFoundation', 'roadExtension'), road):
    media[f'1/{key}'] = [wav(samples[None]), float(np.sqrt(np.mean(samples ** 2)))]
payload['media'] = media
(out / 'Listen.html').write_text('''<!doctype html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>APEX M4.1 · Private matched drive</title>
<style>
body { color:#d6e5e6; background:#11181b; font:16px/1.55 system-ui; margin:4vh auto; padding:0 18px; max-width:850px }
h1 { color:#6de4c5 } button,input,select { accent-color:#6de4c5 }
button, select { background:#213234; color:inherit; border:1px solid #536d6b; border-radius:6px; font:inherit; padding:7px 12px }
.controls { display:flex; flex-wrap:wrap; align-items:center; gap:9px; margin:12px 0 }
canvas { background:#182326; width:100%; height:auto; border:1px solid #3d5153; border-radius:7px }
#scrub { width:100% } p { max-width:78ch } small { color:#a3c7c6 }
</style>
<h1>One drive, three instrument arrangements</h1>
<p>Start quietly. Each arrangement shares the recorded VW, a scripted control trace and seeded reed textures.
The neutral rev is near the start and the upshift begins around 7 seconds. Switch arrangements while the loop plays.</p>
<div class=controls>
<button id=play>Play loop</button>
<select id=take aria-label="Arrangement">
<option>Original · RPM Bayan</option><option>Two Bayans · RPM and road</option><option>One Bayan · RPM plus road</option>
</select>
<select id=tap aria-label="Monitor">
<option value=master>Driver mix</option><option value=engine>Engine raw</option>
<option value=foundation>Foundation</option><option value=extension>Extension</option>
<option value=roadFoundation>Road Foundation</option><option value=roadExtension>Road Extension</option>
</select>
<label><input id=match type=checkbox> RMS-match this tap</label>
<label>Volume <input id=volume type=range min=0 max=1 step=.01 value=.42></label>
</div>
<input id=scrub type=range min=0 max=1 step=.001 value=0 aria-label="Playback position">
<canvas id=targets width=850 height=230 aria-label="Synchronized Foundation and Extension pitch targets"></canvas>
<p id=reading></p>
<p><small>Solid lines show Foundation and dashed lines show Extension. Green follows RPM, gold follows road speed, and blue combines RPM and road offset. Lines show control targets. Driver mix includes fixed driver cabin and limiter processing. Register taps include anchor selection and playback smoothing before the cabin. These are private aligned renderer excerpts.</small></p>
<script>
const data = PAYLOAD;
const el = id => document.getElementById(id);
const durations = data.frames / data.sr;
const arrays = new Map(), voices = new Map();
const colours = ['#6de4c5', '#ecc575', '#8ab9ef'];
let context, master, start, offset = 0, playing = false;
const mode = () => el('take').selectedIndex;
const key = () => mode() + '/' + el('tap').value;
function apply() {
  for (const option of el('tap').options) option.disabled = !data.media[mode() + '/' + option.value];
  if (!data.media[key()]) el('tap').value = 'master';
  if (!master) return;
  const tap = el('tap').value;
  const baseline = data.media['0/' + tap]?.[1] || data.media[key()][1];
  master.gain.value = +el('volume').value;
  for (const [name,{gain}] of voices) {
    const trim = el('match').checked ? Math.min(4,baseline / data.media[name][1]) : 1;
    gain.gain.setTargetAtTime(name === key() ? trim : 0, context.currentTime, .005);
  }
}
function seek(sec) {
  for (const {source,gain} of voices.values()) {source.stop();source.disconnect();gain.disconnect();}
  voices.clear();
  offset = sec;
  if (!playing) return;
  start = context.currentTime + .035;
  for (const [name,buffer] of arrays) {
    const source = context.createBufferSource(), gain = context.createGain();
    gain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(master);
    source.start(start, sec % durations);
    voices.set(name,{source,gain});
  }
  apply();
}
el('play').onclick = async () => {
  if (playing) {
    playing = false;
    seek(offset);
    el('play').textContent = 'Play loop';
    return;
  }
  el('play').disabled = true;
  try {
    if (!context) {
      context = new AudioContext();
      await context.resume();
      master = context.createGain();
      master.connect(context.destination);
      await Promise.all(Object.entries(data.media).map(async ([name,[encoded]]) => {
        arrays.set(name,await context.decodeAudioData(Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)).buffer));
      }));
    }
    await context.resume();
    playing = true;
    seek(offset);
    el('play').textContent = 'Stop';
  } catch (error) {
    el('reading').textContent = error.message;
  } finally {
    el('play').disabled = false;
  }
};
const canvas = el('targets'), plot = canvas.getContext('2d');
function draw() {
  const time = playing ? (offset + Math.max(0, context.currentTime-start)) % durations : offset;
  if (playing) el('scrub').value = time / durations;
  const i = Math.min(data.controls.length-1, Math.floor(time * data.sr / data.block));
  const s = data.controls[i], chosen = data.log[mode()][i];
  el('reading').textContent = time.toFixed(2)+' s · '+Math.round(s.rpm)+' RPM · '+s.speed.toFixed(0)+' km/h · '+
    chosen[0].toFixed(1)+' / '+chosen[1].toFixed(1)+' Hz'+
    (mode()===1 ? ' · Road '+data.log[3][i][0].toFixed(1)+' / '+data.log[3][i][1].toFixed(1)+' Hz' : '');
  const w=canvas.width,h=canvas.height;
  plot.clearRect(0,0,w,h);
  plot.font='11px system-ui';
  const y = hz => h-16-33*Math.log2(hz/75);
  for (const f of [100,200,400,800,1600]) {
    plot.fillStyle='#9cbbba';plot.fillText(f+' Hz',4,y(f)-3);
    plot.strokeStyle='#334649';plot.beginPath();plot.moveTo(45,y(f));plot.lineTo(w,y(f));plot.stroke();
  }
  const show=mode()===0 ? [[0,0]] : mode()===1 ? [[1,0],[3,1]] : [[2,2],[0,0]];
  for (const [series,colour] of show) for (const part of [0,1]) {
    plot.setLineDash(part?[5,4]:[]);
    plot.strokeStyle=colours[colour];plot.lineWidth=1.5;
    plot.beginPath();
    data.log[series].forEach((row,j)=>plot[j?'lineTo':'moveTo'](45+j/(data.controls.length-1)*(w-45),y(row[part])));
    plot.stroke();
  }
  plot.setLineDash([]);plot.strokeStyle='#fff';plot.beginPath();
  const cursor=45+time/durations*(w-45);plot.moveTo(cursor,0);plot.lineTo(cursor,h);plot.stroke();
}
for (const id of ['take','tap','match','volume']) el(id).oninput=()=>{apply();draw();};
el('scrub').oninput=()=>{seek(+el('scrub').value*durations);draw();};
function animate(){if(playing)draw();requestAnimationFrame(animate);}
apply();draw();animate();
</script>
'''.replace('PAYLOAD', json.dumps(payload, separators=(',', ':'))))
