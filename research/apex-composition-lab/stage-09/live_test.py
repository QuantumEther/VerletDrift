"""Visible controls only. Probes read the Web Audio branches and final output."""
from tests import *
import numpy as np
import wave
p.set_default_timeout(22000)
report={}
waitfor=p.wait_for_function
node=lambda id:click('[data-node="'+id+'"] .title')
def monitor(side):
 click('[data-listen="'+side+'"]')
 wait(320)
def measure(key):
 result=ev("""async()=>{
  const results=[];
  for(let i=0;i<8;i++){
   await new Promise(resolve=>setTimeout(resolve,50));
   let mix=rack.get('sum');
   results.push([peak(mix?.aMeter),peak(mix?.bMeter),peak(finalMeter),vehicle.rpm,vehicle.speedKmh,vehicle.throttle,rack.get('tone')?.input.frequency.value??0])
  }
  return results
 }""")
 report[key]=np.median(result,axis=0).tolist()
 print(key,report[key])
 return report[key]
def field(label,x):
 el=p.get_by_label(label,exact=True)
 el.fill(str(x))
 el.press('Enter')
def sound():
 waitfor('vehicle.mode==="running"')
 wait(1200)
def cable(index):
 path=p.locator('[data-wire="'+str(index)+'"]')
 xy=path.evaluate("""el=>{const p=el.getPointAtLength(el.getTotalLength()*.48).matrixTransform(el.getScreenCTM());return [p.x,p.y]}""")
 p.mouse.click(*xy)
 waitfor('!!wireSel')
def spectrum(page):
 data=page.evaluate("""async()=>{
 const tap=ctx.createAnalyser();tap.fftSize=8192;
 finalMeter.connect(tap);
 await new Promise(r=>setTimeout(r,380));
 const a=new Float32Array(tap.fftSize);
 tap.getFloatTimeDomainData(a);finalMeter.disconnect(tap);
 return [ctx.sampleRate,Array.from(a)]
}""")
 hz=np.fft.rfftfreq(len(data[1]),1/data[0])
 power=abs(np.fft.rfft(np.hanning(len(data[1]))*np.array(data[1])))**2
 return dict(high=float(power[hz>200].sum()),rms=float(np.std(data[1])),rpm=page.evaluate('vehicle.rpm'))
def run():
 click('#sequence')
 waitfor('degree===2')
 report['rast']=[ev('values.get("b")'),ev('peak(finalMeter)')]
 click('#stop');p.select_option('#scaleSelect','hijaz');click('[data-pad="2"]')
 wait(270)
 report['hijaz']=[ev('values.get("b")'),ev('peak(finalMeter)')]
 field('Degree 3 cents',372);wait(270)
 report['custom']=[ev('values.get("b")'),ev('peak(finalMeter)')]
 for key,cents in zip(('rast','hijaz','custom'),(350,400,372)):
  assert abs(report[key][0]-65.4063913*2**(cents/1200))<.001 and report[key][1]>.001
 open_factory('live')
 assert ev('!running&&!!first("motor")')
 click('#go');sound()
 assert ev('engineFrame.audio.context===ctx && vehicle.gear===0 && vehicle.speedKmh===0')
 report['backend']=ev('backend')
 for side in ['a','b','']:
  monitor(side)
  a,reed,m,*_=measure(side or 'both')
  assert (a<.00001 if side=='b' else a>.0001) and (reed<.00001 if side=='a' else reed>.0001) and m>.0001
 for nid,idx in [('car',0),('reed',1)]:
  node(nid);click('#mute');wait(360)
  state=measure(nid+'Muted')
  assert state[idx]<.00001 and state[1-idx]>.0001 and state[2]>.0001
  click('#mute')
 node('car');click('#solo');wait(220);assert ev('solo==="car"')
 click('#unsolo');assert ev('!solo && first("mix").p.listen===""')
 p.locator('#vol').press('Home');wait(500)
 assert measure('muted')[2]<.00001
 p.locator('#vol').press('End');wait(200);assert peak()>.001
 p.locator('#vol').press('Home')
 for _ in range(5):p.locator('#vol').press('PageUp')
 monitor('a')
 node('sweep');field('Low',45);wait(260)
 report['fixtureDark']=spectrum(p)
 field('Low',14000);wait(260)
 report['fixtureBright']=spectrum(p)
 assert report['fixtureDark']['rpm']==report['fixtureBright']['rpm']==930
 field('Low',300);field('High',5600)
 cable(4)
 assert ev("wireSel.i==='Cutoff'")
 click('#del');wait(300)
 p.keyboard.down('w')
 waitfor('vehicle.rpm>4000')
 assert abs(measure('detached')[6]-2200)<1
 click('[data-id="sweep"][data-port="out"]');click('[data-id="tone"][data-port="Cutoff"]')
 wait(360)
 assert abs(measure('connected')[6]-5600)<1
 assert ev('vehicle.speedKmh===0 && vehicle.gear===0 && values.get("reed")>90')
 p.keyboard.up('w')
 waitfor('vehicle.throttle<.02')
 click('#undo');assert ev('!srcOf("tone","Cutoff")')
 click('#redo');assert ev('!!srcOf("tone","Cutoff")')
 monitor('')
 click('#go');sound()
 p.keyboard.down('w');wait(75);p.keyboard.up('w')
 report['pulse']=ev('[vehicle.rawThrottle,vehicle.throttle,vehicle.rpm]')
 waitfor('vehicle.rawThrottle===0')
 p.keyboard.down('a');waitfor('vehicle.clutch>.85')
 p.keyboard.press('1');waitfor('vehicle.gear===1')
 p.keyboard.down('w');wait(260);p.keyboard.up('a')
 waitfor('vehicle.speedKmh>3')
 measure('firstGear')
 p.keyboard.up('w');p.keyboard.down('s');waitfor('vehicle.brake')
 p.keyboard.up('s');p.keyboard.press('n');waitfor('vehicle.gear===0')
 p.keyboard.down('w');waitfor('vehicle.rawThrottle===1')
 click('#save');p.fill('#rename','Real drive')
 waitfor('vehicle.rawThrottle===0')
 p.keyboard.up('w');click('#close')
 p.keyboard.down('w');waitfor('vehicle.rawThrottle===1')
 # Losing focus to another page must release the pedal, even without keyup.
 tab=b.new_page()
 if ev('document.hasFocus()'):ev('window.dispatchEvent(new Event("blur"))')
 waitfor('vehicle.rawThrottle===0')
 tab.close();p.bring_to_front();p.keyboard.up('w')
 ok('focus released',ev('vehicle.rawThrottle===0'))
 node('sum');field('B · Bayan',.17)
 box=p.locator('[data-node="sum"] .title').bounding_box()
 x,y=box['x']+16,box['y']+12
 before=ev('by("sum").x')
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+18,y+12,steps=6);p.mouse.up()
 assert ev('by("sum").x')!=before
 with tempfile.TemporaryDirectory() as td:
  f=td+'/drive.json'
  save('download',f)
  saved=json.load(open(f))
  assert saved['version']==2 and saved['graph']==ev('g')
  p.set_input_files('#file',dict(name='bad.json',mimeType='application/json',buffer=b'{"version":3,"format":"APEX09"}'))
  wait(240);assert p.is_visible('#modal') and ev('running') and peak()>.0001
  click('#close')
  open_factory('rast');wait(420)
  assert ev('!running && vehicle.mode==="off"') and peak()<.0001
  click('#sequence');wait(360);assert peak()>.001
  click('#stop')
  # New document, new browser storage and new audio context.
  old=p.context
  fresh=b.new_context(viewport={'width':1440,'height':900})
  q=fresh.new_page()
  q.on('pageerror',err)
  q.goto(p.url);old.close()
  q.set_default_timeout(20000)
  q.set_input_files('#file',f);q.wait_for_function('live()')
  assert q.evaluate('g')==saved['graph'] and q.evaluate('!running&&!ctx')
  q.click('#go');q.wait_for_function('vehicle.mode==="running"')
  q.wait_for_timeout(500)
  assert q.evaluate('peak(finalMeter)>.001 && first("mix").p.b===.17')
  q.click('#stop');q.wait_for_timeout(430)
  assert q.evaluate('peak(finalMeter)<.00001 && !rack.size && !running && !vehicle.rawThrottle')
  report['restore']=True
  q.set_input_files('#engineFile',dict(name='malformed.wav',mimeType='audio/wav',buffer=b'bad file'))
  q.wait_for_selector('#modal[open]')
  assert q.evaluate('choiceSource().kind==="fixture"')
  q.click('#close')
  q.set_input_files('#engineFile',str(Path(__file__).resolve().parent.parent/'stage-01/fixture/base.wav'))
  q.wait_for_function('choiceSource().kind==="file"')
  with q.expect_download() as downloaded:
   q.click('#save');q.click('#download')
  downloaded.value.save_as(f)
  assert Path(f).stat().st_size<10000
  q.reload();q.set_input_files('#file',f);q.wait_for_function('missing()')
  assert q.get_by_text('Relink WAV',exact=True).count()>0 and q.evaluate('!running&&!ctx')
  q.set_input_files('#engineFile',[])
  assert q.evaluate('missing()')
  q.set_input_files('#engineFile',str(Path(__file__).resolve().parent.parent/'stage-01/fixture/base.wav'))
  q.wait_for_function('!missing()&&!busy')
  q.click('#go');q.wait_for_function('vehicle.mode==="running"')
  assert q.evaluate('peak(finalMeter)>.001')
  q.click('#stop')
  report['relink']=True
  # Inject broadband energy through the ordinary local WAV loader. The stock
  # fixture is almost a pure tone at idle and a poor high-band reference.
  controlled=td+'/broadband.wav'
  sr=22050
  noise=np.random.default_rng(907).normal(0,.085,round(92.1067*sr))
  with wave.open(controlled,'wb') as wav:
   wav.setparams((1,2,sr,0,'NONE','NONE'))
   wav.writeframes((noise*32767).astype('<i2').tobytes())
  q.set_input_files('#engineFile',controlled)
  q.wait_for_function('choiceSource().name==="broadband.wav"&&!busy')
  q.click('[data-listen="a"]');q.click('#go')
  q.wait_for_function('vehicle.mode==="running"')
  q.wait_for_timeout(1450)
  q.click('[data-node="sweep"] .title')
  for key,freq in [('dark',45),('bright',14000)]:
   el=q.get_by_label('Low',exact=True)
   el.fill(str(freq));el.press('Enter')
   q.wait_for_function('f=>Math.abs(rack.get("tone").input.frequency.value-f)<1',arg=freq)
   report[key]=spectrum(q)
  print('same input',report['dark'],report['bright'])
  assert report['bright']['high']>report['dark']['high']*10 and abs(report['bright']['rpm']-report['dark']['rpm'])<50
  q.click('#stop');q.close()
 assert not errors,errors

try:
 run()
 report['passed']=True
finally:
 Path(os.getenv('APEX_REPORT','/tmp/live09.json')).write_text(json.dumps(report,indent=2)+'\n')
 b.close();pw.stop()
