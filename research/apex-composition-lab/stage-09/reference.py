"""Matched reference output with an observation branch on the original final bus."""
from tests import *
import numpy as np
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def measure(old):
 frames=ev("""async old=>{
 const meter=old?window.observer:finalMeter;
 const tap=meter.context.createAnalyser();
 tap.fftSize=8192;meter.connect(tap);
 const data=new Float32Array(tap.fftSize);
 const frames=[];
 for(let i=0;i<8;i++){
   await new Promise(resolve=>setTimeout(resolve,240));
   tap.getFloatTimeDomainData(data);
   const v=old?ApexApplication.session.snapshot():vehicle;
   frames.push({rpm:v.rpm,throttle:v.throttle,pcm:Array.from(data),rate:tap.context.sampleRate});
 }
 meter.disconnect(tap);return frames;
}""",old)
 pcm=np.array([r['pcm'] for r in frames])
 spectrum=np.mean(abs(np.fft.rfft(pcm*np.hanning(pcm.shape[1])))**2,axis=0)
 return dict(rpm=np.median([r['rpm'] for r in frames]),throttle=np.median([r['throttle'] for r in frames]),
    peak=float(np.max(abs(pcm))),rms=float(np.mean(pcm**2)**.5),
    strongestBinHz=float(np.argmax(spectrum)*frames[0]['rate']/pcm.shape[1]))

p.set_default_timeout(25000)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parents[3])))
Thread(target=server.serve_forever,daemon=True).start()
ref=f'http://127.0.0.1:{server.server_port}/research/apex-composition-lab/stage-07/'
def expose(route):
 response=route.fetch()
 key='histCommit();apexSessionSetup();apexWelcome();'
 html=response.text()
 assert html.count(key)==1
 route.fulfill(response=response,body=html.replace(key,key+'window.observeFinal=()=>SPEC.nodes.get("final");'))

result={}
try:
 url=p.url
 p.route(ref,expose)
 p.goto(ref)
 click('#studioWelcome')
 p.get_by_role('button',name='Patch Studio',exact=True).click()
 click('#studioDrive')
 p.wait_for_function('ApexApplication.session.snapshot().running')
 # Match the Stage 09 monitoring chain on a non-playing observer of the original engine.
 ev("""()=>{
 const src=observeFinal(),ac=src.context;
 const f=ac.createBiquadFilter(),gain=ac.createGain(),comp=ac.createDynamicsCompressor();
 f.Q.value=.65; f.frequency.value=300; gain.gain.value=.92*.55;
 comp.threshold.value=-7;comp.ratio.value=14;comp.knee.value=3;comp.attack.value=.002;comp.release.value=.12;
 window.observer=ac.createAnalyser();
 src.connect(f).connect(gain).connect(comp).connect(observer);
 window.freq=f.frequency;
 }""")
 wait(1400)
 result['07idle']=measure(True)
 p.keyboard.down('w')
 p.wait_for_function('ApexApplication.session.snapshot().rpm>6400')
 ev('freq.value=7000')
 wait(520)
 result['07rev']=measure(True)
 p.keyboard.up('w')
 print(result)
 p.goto(url)
 open_factory('live')
 click('[data-listen="a"]')
 click('#go')
 p.wait_for_function('vehicle.mode==="running"')
 wait(1400)
 result['09idle']=measure(False)
 p.keyboard.down('w')
 p.wait_for_function('vehicle.rpm>6400')
 wait(520)
 result['09rev']=measure(False)
 p.keyboard.up('w');click('#stop')
 for phase in ('idle','rev'):
  a,b9=result['07'+phase], result['09'+phase]
  result[phase+'DeltaDB']=float(20*np.log10(b9['rms']/a['rms']))
  assert abs(a['rpm']-b9['rpm'])<50 and abs(a['throttle']-b9['throttle'])<.01
  assert abs(result[phase+'DeltaDB'])<1.5 and abs(a['strongestBinHz']-b9['strongestBinHz'])<6
 assert not errors,errors
finally:
 print(result)
 Path('/tmp/reference09.json').write_text(json.dumps(result,indent=2)+'\n')
 b.close();pw.stop();server.shutdown()
