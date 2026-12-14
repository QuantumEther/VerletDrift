"""Independent instances, trigger bounds and import rollback in Chromium."""
from bank_test import make_left, make_right, spectrum, folder, open_library, pick_bank
from tests import *
from demo_bank import tone
import shutil
import wave

def add(kind):
 click('#add')
 click(f'[data-choice="{kind}-"]')
 return ev('selected')

def jack(n,i):
 click(f'[data-id="{n}"][data-port="{i}"]')

def link(source,dest,port):
 jack(source,'out')
 jack(dest,port)

def set_pitch(f):
 e=p.get_by_role('spinbutton',name='Pitch · Hz',exact=True)
 e.fill(str(f));e.press('Enter')

def select_card(n):
 click(f'[data-node="{n}"] .title')

def assign(label):
 click('#chooseBank')
 pick_bank(label)
 click('#applyLibraryBank')

def run(path):
 low=path/'Réeds';low.mkdir()
 tone(low/'C2 low v96 rr1.wav',36,2)
 tone(low/'C2 low v96 rr2.wav',36,1)
 tone(low/'E2 high.wav',40,3)
 tone(low/'C2 quiet v40.wav',36,0)
 right=path/'Right';make_right(right)
 left=path/'Left';make_left(left)

 open_library();folder('#bankPick',str(low));click('#close')
 open_library();folder('#bankPick',str(right));click('#close')
 open_library();folder('#bankPick',str(left));click('#close')

 # Each historical bank produces pitched audio from the editable graph.
 click('[data-node="c"] .title')
 click('#chooseBank');pick_bank('Left hand')
 assert p.is_visible('#applyFitted')
 click('#applyFitted')
 click('[data-pad="0"]')
 p.wait_for_function('!!rack.get("c")?.bankCurrent && peak(finalMeter)>.001')
 assert ev('bankFor(first("voice")).kind==="left" && rack.get("c").voice.loop')
 hz,level=spectrum(p)
 assert abs(hz-ev('values.get("c")'))<2.5 and level>.001
 click('#stop')

 open_factory('blank')
 v1=add('voice');v2=add('voice');mix=add('mix');out=add('out')
 link(v1,mix,'A');link(v2,mix,'B');link(mix,out,'In')
 select_card(v1);assign('Réeds');set_pitch(72)
 select_card(v2);assign('Right hand');set_pitch(130.81)
 click('#go');p.wait_for_function('peak(finalMeter)>.001')
 state=ev(f"""()=>[{json.dumps(v1)},{json.dumps(v2)}].map(id=>[rack.get(id).bankCurrent.entry.name,rack.get(id).voice.loop])""")
 assert state==[['C2 low v96 rr1.wav',True],['low.wav',True]],state
 assert ev(f'peak(rack.get("{mix}").aMeter)>.001 && peak(rack.get("{mix}").bMeter)>.001')
 # Narrow oscillations around the semitone midpoint keep the original anchor.
 select_card(v1)
 for f in (73.43,73.40)*5:
  set_pitch(f)
 assert ev(f'rack.get("{v1}").bankCurrent.entry.name==="C2 low v96 rr1.wav"')
 set_pitch(75)
 p.wait_for_function(f'rack.get("{v1}").bankCurrent.entry.name==="E2 high.wav"')
 assert ev(f'rack.get("{v2}").bankCurrent.entry.name==="low.wav"')
 ev(f'window.otherVoice = rack.get("{v1}").voice; window.originalMix = rack.get("{mix}")')
 select_card(v2);assign('Left hand');set_pitch(270)
 p.wait_for_function(f'!!rack.get("{v2}").bankCurrent && bankFor(by("{v2}")).kind==="left"')
 assert ev(f'otherVoice===rack.get("{v1}").voice && originalMix===rack.get("{mix}")')
 select_card(v1)
 # Select a different source using the explicit velocity control.
 set_pitch(65.406)
 p.locator('#inside summary').click()
 spin=p.get_by_role('spinbutton',name='Sample velocity',exact=True)
 spin.fill('40');spin.press('Enter')
 p.wait_for_function(f'rack.get("{v1}").bankCurrent.entry.name==="C2 quiet v40.wav"')
 click('#stop')

 # Imported bank plays on the stock trigger route and limits overlapping voices.
 open_factory('blip')
 select_card(ev('first("voice").id'))
 assign('Réeds')
 set_pitch(65.406)
 click('#go')
 seen=set()
 for _ in range(10):
  click('#go')
  seen.add(ev('rack.get(first("voice").id).bankCurrent.entry.name'))
  assert ev('rack.get(first("voice").id).bankVoices.size<=4')
 assert seen=={'C2 low v96 rr1.wav','C2 low v96 rr2.wav'},seen
 click('#stop');wait(350)
 assert peak()<1e-5 and ev('!rack.size')

 # Undefined pitch remains explicitly unassigned. Audition is still possible.
 unnamed=path/'unnamed.wav';tone(unnamed,43,3)
 open_library()
 click('#recordPick')
 with p.expect_file_chooser() as picker:click('#recordSample')
 assert not picker.value.is_multiple()
 picker.value.set_files(str(unnamed))
 p.wait_for_function('!libraryTask && [...libraryBanks.values()].some(b=>b.kind==="recording")')
 assert ev('[...libraryBanks.values()].find(b=>b.kind==="recording").entries[0].root===null')
 click('#auditionBank');wait(220);assert peak()>.001
 click('#close');wait(220);assert peak()<1e-5

 # Confirm chooser cancellation preserves both the library and the graph.
 before=ev('[libraryBanks.size,g,zoom]')
 open_library()
 p.locator('summary').filter(has_text='More import options').click()
 with p.expect_file_chooser() as picker:click('#multiPick')
 picker.value.set_files([])
 click('#close')
 assert ev('[libraryBanks.size,g,zoom]')==before
 # Cancel a long import before the bank is published.
 batch=path/'Many';batch.mkdir()
 for i in range(125):
  shutil.copyfile(unnamed,batch/f'C2 retained rr{i}.wav')
 open_library()
 with p.expect_file_chooser() as picker:click('#bankPick')
 picker.value.set_files(str(batch))
 click('#cancelLibrary')
 p.wait_for_function('!libraryTask')
 assert ev('libraryReport.errors.some(e=>e.startsWith("Import cancelled"))')
 assert ev('libraryBanks.size')==before[0]
 click('#close')
 assert not errors,errors

try:
 with tempfile.TemporaryDirectory() as d:
  run(Path(d))
 print('Independent banks, historical playback, velocity layers, hysteresis, trigger bounds, audition and cancellation passed.')
finally:
 b.close()
 pw.stop()
