"""Generate a local aligned, native-level comparison. Never publish its output."""
import base64
import io
import json
import os
from pathlib import Path
import wave
import numpy as np
from scipy.signal import welch

out=Path(os.environ['M3_PROOF']).resolve()
if any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in [out,*out.parents]):
    raise ValueError('Keep renders outside Git.')
trace=json.loads((out/'trace.json').read_text())
sr=trace['sr']
a,repeat,b=np.load(out/'renders.npz')['pcm'].astype(float)
labels=['D/G raw','Foundation','Extension','Dry sum','Cabin L','Cabin R']
def rms(x):return np.sqrt(np.mean(x**2,axis=-1))
def db(x):return 20*np.log10(np.maximum(x,1e-15))
def spec(x):
    return np.sqrt(welch(x,fs=sr,nperseg=4096)[1])
def frames(x):
    return x.reshape(len(x),-1,trace['block'])
result={}
for name,x in [('repeat',repeat),('new',b)]:
    result[name]=dict(
      rms=db(rms(x)).round(5).tolist(),
      residual=db(rms(x-a)/rms(a)).round(2).tolist(),
      envelope=np.max(abs(db(rms(frames(a)))-db(rms(frames(x)))),axis=1).tolist(),
      spectrum=db(rms(spec(x)-spec(a))/rms(spec(a))).round(2).tolist(),
      maxStep=np.max(abs(np.diff(x)),axis=1).tolist(),
      clips=int(np.sum(abs(x)>=1)))
print(result)
(out/'metrics.json').write_text(json.dumps(result,indent=2))
def audio(x):
    file=io.BytesIO()
    with wave.open(file,'wb') as w:
        w.setparams((len(x),2,sr,0,'NONE','NONE'))
        w.writeframes(np.round(np.clip(x.T,-1,1)*32767).astype('<i2').tobytes())
    return base64.b64encode(file.getvalue()).decode()

html="""<!doctype html><meta charset=utf-8><title>APEX · Private listening</title>
<style>body{background:#101619;color:#dfefef;max-width:720px;margin:9vh auto;font:17px/1.55 system-ui;padding:1em}
h1{line-height:1.2}button,select{cursor:pointer;background:#253138;color:inherit;border-radius:7px;border:1px solid #3a5158;padding:12px;margin:3px;font:inherit}
.active,#play{color:#101a20;background:#6de4c5}progress{width:100%;accent-color:#6de4c5}small{color:#98cabc}</style>
<small>APEX 09 &nbsp; / &nbsp; PRIVATE · CONTROLLED REPLAY</small>
<h1>Same drive, two renderers</h1>
<p>Start quietly. Switch versions mid-phrase. Each component is aligned to one playback clock. Select just one tap at a time.</p>
<button id="play">Play loop</button><button id="old">VI.3</button><button id="fresh" class="active">M4.0</button>
<select id="part"><option>Cabin stereo</option><option>D/G raw</option><option>Foundation</option><option>Extension</option><option>Dry sum</option></select>
<p><label><input type=checkbox id="match"> RMS-match versions</label> &nbsp; Volume <input id="vol" type=range min=0 max=1 step=.01 value=.45></p>
<progress id="head"></progress><small id="time"></small>
<p>Idle → low launch → blip → rising through a fold and D/G change → lift → shift → extended sweep → return.</p>
<p>These are private component renders from the same prepared banks and seeded offsets. The stereo pair uses a fixed driver cabin and common output processing. It excludes vehicle-dependent effects, other layers and physical playback. The historical repeat sets the measurement floor. No recorded mix drives the instrument.</p>
<script>
const media=MEDIA;
const $=id=>document.getElementById(id);
let ctx, master, channels=[], selected=1, voices=[];
function apply(){
  for(const [i,id] of ['old','fresh'].entries())$(id).classList.toggle('active',i===selected);
  if(!master)return;
  master.gain.value=+$('vol').value;
  channels.forEach((g,i)=>{
    const gain=$('match').checked?media[i].match:1;
    g.gain.setTargetAtTime(i===2*$('part').selectedIndex+selected?gain:0,ctx.currentTime,.004);
  });
}
$('old').onclick=()=>{selected=0;apply()};
$('fresh').onclick=()=>{selected=1;apply()};
for(const id of ['match','part','vol'])$(id).oninput=apply;
$('play').onclick=async()=>{
  if(voices.length){
    for(const v of voices)v.stop();
    voices=[];channels=[];master.disconnect();master=null;$('play').textContent='Play loop';return;
  }
  $('play').disabled=true;
  ctx??=new AudioContext();await ctx.resume();master=ctx.createGain();master.connect(ctx.destination);
  for(const item of media){
    const v=ctx.createBufferSource(),g=ctx.createGain();g.gain.value=0;
    v.buffer=item.b??=await ctx.decodeAudioData(Uint8Array.from(atob(item.data),c=>c.charCodeAt(0)).buffer);
    v.loop=true;v.connect(g).connect(master);voices.push(v);channels.push(g);
  }
  apply();const start=ctx.currentTime+.05,d=voices[0].buffer.duration;
  for(const v of voices)v.start(start);
  $('play').textContent='Stop';$('play').disabled=false;
  function draw(){
    if(!voices.length)return;
    const t=Math.max(0,ctx.currentTime-start)%d;
    $('head').value=t/d;$('time').textContent=t.toFixed(2)+' s';
    requestAnimationFrame(draw);
  }
  draw();
};
</script>"""
media=[]
for ix in [[4,5],[0],[1],[2],[3]]:
    pair=[x[ix] for x in [a,b]]
    levels=[rms(x.ravel()) for x in pair]
    media.extend(dict(data=audio(x),match=min(levels)/level) for x,level in zip(pair,levels))
(out/'Compare.html').write_text(html.replace('MEDIA',json.dumps(media)))
