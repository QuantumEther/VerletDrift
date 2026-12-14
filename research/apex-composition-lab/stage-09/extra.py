from tests import *
import io,wave
def extra():
 click('#add');click('[data-choice="throttle-"]')
 click('[data-id="n1"][data-port="out"]');click('[data-id="d"][data-port="Cutoff"]')
 ok('auto-map throttle on existing Rast',ev('first("map").p.hi===8000&&g.links.length===6'))
 click('[data-pad="3"]');wait(300)
 ok('quiet filter frequency',ev('Math.abs(rack.get("d").input.frequency.value-200)<1'))
 p.keyboard.down('w');wait(240);ok('pedal opens Bayan filter',ev('Math.abs(rack.get("d").input.frequency.value-8000)<1') and peak()>.003)
 p.keyboard.up('w')
 p.locator('.hit').last.evaluate("""el=>el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))""")
 click('#del');ok('disconnect',ev('!srcOf("d","Cutoff")'))
 click('#undo');ok('cable undo',ev('!!srcOf("d","Cutoff")'))
 open_factory('rast');click('[data-node="c"] .title')
 buf=io.BytesIO()
 with wave.open(buf,'wb') as w:
  w.setparams((1,2,32000,0,'NONE','NONE'));w.writeframes(bytes(ev('Array.from(new Uint8Array(Int16Array.from(pcm.Natural,x=>Math.round(x*32767)).buffer))')))
 # New clips retain their own file identity, and old v2 embedded
 # clips still reopen without a library or file picker.
 wav=buf.getvalue()
 p.set_input_files('#samplefile',dict(name='C1 Reed test.wav',mimeType='audio/wav',buffer=wav))
 p.wait_for_function('isBank(first("voice"))',timeout=12000)
 click('#go');wait(650);ok('WAV import',peak()>.001)
 with tempfile.TemporaryDirectory() as d:
  f=d+'/local.json'
  save('download',f)
  assert json.load(open(f))['version']==3
  open_factory('rast')
  legacy=ev('pack()')
  import base64
  legacy['sample']=dict(name='Legacy reed',root=440*2**(-45/12),sr=32000,
      pcm=base64.b64encode(wav[44:]).decode())
  next(n for n in legacy['graph']['nodes'] if n['k']=='voice')['p']['sound']='Local'
  Path(f).write_text(json.dumps(legacy))
  p.reload();wait(220);restore(f);p.wait_for_function('!!bank.Local',timeout=10000)
  click('#go');wait(740);ok('embedded sample after reload',peak()>.002)
 open_factory('rast');click('#go')
 ok('sustain loop seams',ev("""['Authority','Natural'].every(k=>{let a=bank[k].getChannelData(0);return Math.abs(a[36800]-a[sustainEnd[k]-1])<.02})"""))
 open_factory('blank');click('#starter')
 a=p.locator('.jack.out').bounding_box()
 p.mouse.move(a['x']+a['width']-3,a['y']+12);p.mouse.down();p.mouse.move(a['x']+170,a['y']+30,steps=6);p.mouse.up()
 click('[data-choice="out-In"]');click('#go')
 ok('drop cable to create and connect',ev('g.links.length===1') and peak()>.005)
 click('#new');p.select_option('#builddst','release');p.select_option('#buildsrc','clutch');click('#create')
 ok('release built',ev('first("edge").p.release&&!!first("clutch")'))
 ok('no exceptions',not errors)
 print('Passed',len(checks))
try:extra()
finally:b.close();pw.stop()
