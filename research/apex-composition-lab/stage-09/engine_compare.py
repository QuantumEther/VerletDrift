"""Matched-input render check. Never include opt-in private output in a release."""
from pilot import *
import base64,gzip,wave,http.server,threading,functools
import numpy as np

personal=os.getenv('M3_ENGINE')
target=proof.resolve()
if personal and (root.parents[2] in target.parents or target==root.parents[2]):
    raise SystemExit('Choose an out-of-tree M3_PROOF for personal recordings.')
url=p.url
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
refServer=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.parents[2])))
threading.Thread(target=refServer.serve_forever,daemon=True).start()
ref=f'http://127.0.0.1:{refServer.server_port}/research/apex-composition-lab/stage-07/'
# Both players receive the same neutral trace after their real startup.
# Render algorithms, clocks, mixing, startup and all audio data remain intact.
trace="""
   if(!window.catch09)window.catch09=AC.currentTime;
   const t09=AC.currentTime-window.catch09;
   const ramp09=(a,b)=>clamp((t09-a)/(b-a),0,1);
   const blip09=(a)=>ramp09(a,a+.10)-ramp09(a+.10,a+.42);
   const hit09=blip09(1.7)+blip09(2.4);
   const rise09=ramp09(3.2,5.6)-ramp09(7.5,8.6);
   STATE.rpm=930+hit09*665+rise09*2210;
   STATE.throttle=hit09*.38+rise09*.45;
"""
def instrument(html):
    keys={'   STATE.overrun=STATE.throttle<.04':trace+'   STATE.overrun=STATE.throttle<.04',
          'function seqStart(){':'function seqStart(){window.start09=AC?.currentTime;',
          'function seqCatch(a,t){':'function seqCatch(a,t){window.catch09=t;',
          'function startEngine(){':'function startEngine(){'}
    for key,value in keys.items():
        assert html.count(key)==1,key
        html=html.replace(key,value)
    return html
def serve(route):
    html=instrument(route.fetch().text())
    key='histCommit();apexSessionSetup();apexWelcome();'
    html=html.replace(key,key+'window.monitor07=async()=>{await ensureAudio();return SPEC.nodes.get("final")};')
    route.fulfill(status=200,content_type='text/html',body=html)
def observe(old):
    ev("""async old=>{
       const src=old?await monitor07():finalMeter;
       const ac=window.ac09=src.context;
       let output=src;
       if(old){
        const gain=ac.createGain(),comp=ac.createDynamicsCompressor();gain.gain.value=.55;
        comp.threshold.value=-7;comp.ratio.value=14;comp.knee.value=3;comp.attack.value=.002;comp.release.value=.12;
        output=src.connect(gain).connect(comp);
       }
       const code='class PCM extends AudioWorkletProcessor{process([input]){if(input.length)this.port.postMessage([currentFrame,input[0]]);return true}}registerProcessor("pcm",PCM)';
       const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
       await ac.audioWorklet.addModule(url);URL.revokeObjectURL(url);
       const monitor=window.probe09=new AudioWorkletNode(ac,'pcm');
       const pieces=window.chunks09=[];
       monitor.port.onmessage=e=>pieces.push(e.data);
       output.connect(monitor).connect(ac.destination);
    }""",old)

def capture(old):
    if old:
        p.route(ref,serve)
        if personal:p.route('**/stage-01/fixture/base.wav',lambda r:r.fulfill(path=personal,content_type='audio/wav'))
        p.goto(ref)
        click('#studioWelcome')
        p.get_by_role('button',name='Patch Studio',exact=True).click()
        observe(True)
        click('#studioDrive')
    else:
        p.goto(url)
        source=gzip.decompress(base64.b64decode(ev("assets.host"))).decode()
        ev("x=>{assets.host=x}",base64.b64encode(gzip.compress(instrument(source).encode())).decode())
        with p.expect_file_chooser() as picker:click('#chooseEngine')
        picker.value.set_files(personal or root.parent/'stage-01/fixture/base.wav')
        until("!busy&&choiceSource().kind==='file'")
        observe(False)
        click('#go')
    until("ac09.currentTime>window.catch09+10" if old else "ac09.currentTime>engineFrame.contentWindow.catch09+10",timeout=45000)
    item=ev("""old=>{
      const w=old?window:engineFrame.contentWindow;
      probe09.port.onmessage=null;probe09.disconnect();
      const rate=ac09.sampleRate,start=chunks09[0][0],finish=chunks09.at(-1)[0]+128;
      const data=new Float32Array(finish-start);
      for(const [t,x] of chunks09)data.set(x,t-start);
      return {rate,start:w.start09-start/rate,run:w.catch09-start/rate,gaps:finish-start-128*chunks09.length,
        pcm:encodeChunks(data)};
      function encodeChunks(data){
        const bytes=new Uint8Array(data.buffer);
        let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);
      }
    }""",old)
    pcm=np.frombuffer(base64.b64decode(item.pop('pcm')),dtype='<f4')
    assert item['gaps']==0 and np.isfinite(pcm).all()
    return item,pcm

def analyze(label,item,pcm):
    sr=item['rate']
    t=item['run']
    def frames(x,y):
        return pcm[max(0,round(sr*(t+x))):round(sr*(t+y))]
    # Trim both recordings against the first non-silent attack.
    onset=np.flatnonzero(abs(pcm)>1e-4)[0]
    item['onsetToCatch']=t-onset/sr
    item['peak']=float(np.max(abs(pcm)))
    with wave.open(str(target/(label+'.wav')),'wb') as f:
        f.setparams((1,2,sr,0,'NONE','NONE'))
        f.writeframes((np.clip(pcm[max(0,onset-round(.1*sr)):int((t+9.9)*sr)],-1,1)*32767).astype('<i2').tobytes())
    for k,a,z in [('start',-item['onsetToCatch'],0),('idle',.6,1.65),('blips',1.7,3.15),('rise',3.2,5.6),('steady',5.9,7.45),('release',7.5,9.3)]:
        data=frames(a,z)
        windows=np.array([data[i:i+4096] for i in range(0,len(data)-4096,1024)])
        power=abs(np.fft.rfft(windows*np.hanning(4096),axis=1))**2
        item[k]=dict(rms=float(np.mean(data**2)**.5),peak=float(np.max(abs(data))),
            medianWindowRMS=float(np.median(np.mean(windows**2,axis=1)**.5)),
            dominantHz=float(np.argmax(power.mean(axis=0))*sr/4096),
            centroidHz=float(np.median(power@np.fft.rfftfreq(4096,1/sr)/np.maximum(1e-12,power.sum(axis=1)))))
    return item

result={}
try:
    for label,old in [('Stage07',True),('Cockpit',False)]:
        data=capture(old)
        result[label]=analyze(label,*data)
        print(label,result[label],flush=True)
    a,c=result['Stage07'],result['Cockpit']
    assert a['rate']==c['rate'] and max(a['peak'],c['peak'])<1 and not errors
    for phase in ('start','idle','blips','rise','steady','release'):
        result[phase+'DeltaDB']=float(20*np.log10(c[phase]['rms']/a[phase]['rms']))
    (target/'reference.json').write_text(json.dumps(result,indent=2)+'\n')
    for k in ('idle','steady'):
        assert abs(result[k+'DeltaDB'])<1.5 and abs(c[k]['dominantHz']-a[k]['dominantHz'])<6
finally:
    refServer.shutdown()
    finish()
