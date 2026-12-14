"""Chromium operator checks for folder import, notes, rendering and relink."""
from tests import *
from demo_bank import create, tone
from collections import Counter
import numpy as np
import shutil
import time
import subprocess
import wave

p.set_default_timeout(12000)
report = {}
root = Path(__file__).parent

def open_library(id='library'):
    click('#'+id)
    assert p.is_visible('#modal')
def folder(selector, directory, page=None):
    page = page or p
    with page.expect_file_chooser() as picker:
        page.click(selector)
    assert picker.value.is_multiple()
    picker.value.set_files(directory)
    page.wait_for_function('!libraryTask && libraryReport.seconds>0',timeout=120000)
def pick_bank(label):
    select = p.locator('#libraryBank')
    opt = select.locator('option').filter(has_text=label)
    select.select_option(opt.first.get_attribute('value'))
def spectrum(page, signature=False):
    sr, samples = page.evaluate("""async()=>{
      const a=ctx.createAnalyser();a.fftSize=16384;
      finalMeter.connect(a);
      await new Promise(r=>setTimeout(r,390));
      const x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);
      finalMeter.disconnect(a);return [ctx.sampleRate,Array.from(x)];
    }""")
    window = np.hanning(len(samples))
    power = np.abs(np.fft.rfft(window*samples))
    i = int(np.argmax(power[3:])+3)
    v = np.log(np.maximum(1e-14,power[i-1:i+2]))
    fine = .5*(v[0]-v[2])/(v[0]+v[2]-2*v[1])
    fundamental = (i+fine)*sr/len(samples)
    level = float(np.max(np.abs(samples)))
    if signature:
        bins = np.fft.rfftfreq(len(samples),1/sr)
        amp = [float(np.max(power[abs(bins-k*fundamental)<6])) for k in (3,5)]
        return fundamental, level, [a/float(power[i]) for a in amp]
    return fundamental, level

def sample_state():
    return ev("""()=>{
      const r=rack.get(first('voice').id);
      return [r?.bankCurrent?.entry.name,r?.bankCurrent?.root,r?.voice?.playbackRate.value,r?.bankVoices?.size,peak(finalMeter)];
    }""")
def details():
    return ev('structuredClone(libraryReport)')
def make_master(base):
    wrapper = base/'Wrapper'/'APEX_Sound_Library'
    engine = wrapper/'01 Engine'
    engine.mkdir(parents=True)
    shutil.copyfile(root.parent/'stage-01/fixture/base.wav',engine/'Audacity_RPMs_01_original.wav')
    # A similarly named impostor must never override the manifest's explicit path.
    (wrapper/'base.wav').write_bytes(b'wrong sound')
    create(wrapper/'04 Demo Reeds')
    (wrapper/'.DS_Store').write_text('ignored')
    (wrapper/'05 Pending').mkdir()
    (wrapper/'05 Pending'/'default.mid').write_bytes(b'MThd')
    (wrapper/'05 Pending'/'rpm-x1p5.wav').write_bytes(b'optional')
    (wrapper/'05 Pending'/'engine.json').write_text('{}')
    (wrapper/'library.json').write_text(json.dumps({'schema_version':1,'assets':{
        'engine':'01 Engine/Audacity_RPMs_01_original.wav','coasting':'missing.wav'
    }}))
    return wrapper

def make_right(right):
    (right/'loops').mkdir(parents=True)
    (right/'purified').mkdir()
    tone(right/'loops/low.wav',48,3,.44)
    tone(right/'purified/low.wav',48,4,.72)
    tone(right/'loops/high.wav',55,3,.44)
    tone(right/'purified/high.wav',55,3,.72)
    notes={str(m):dict(estimated_hz=440*2**((m-69)/12),
        selected_loop=f'loops/{n}.wav',purified=f'purified/{n}.wav') for m,n in [(48,'low'),(55,'high'),(59,'absent')]}
    (right/'instrument.json').write_text(json.dumps({'notes':notes}))
def make_left(left):
    left.mkdir()
    wav=left/'temporary.wav'
    anchors=[(384,208.0),(304,233.78),(324,248.0),(494,263.77),(394,279.12),
        (464,293.8),(364,311.5),(254,328.18),(20,350.7),(474,397.1)]
    sr=12000
    pcm=np.zeros(round(502.87*sr),dtype='<i2')
    for t,f in anchors:
        x=np.arange(2*sr)/sr
        pcm[t*sr:(t+2)*sr]=2800*np.sin(2*np.pi*f*x)
    with wave.open(str(wav),'wb') as out:
        out.setparams((1,2,sr,0,'NONE','NONE'))
        out.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(wav),str(left/'source.mp3')],check=True)
    wav.unlink()

def run(base):
    wrapper=make_master(base/'Folder')
    open_library()
    initial=ev('[g,selected,xoff,yoff,zoom]') if ev('typeof xoff!=="undefined"') else ev('[g,selected,zoom]')
    folder('#masterPick',str(wrapper.parent))
    result=details()
    print('master',result)
    assert len(result['notes'])==2 and len(result['pending'])==3 and len(result['errors'])==1
    assert 'Missing explicit path missing.wav' in result['errors'][0]
    assert ev('libraryEngines.size===1 && [...libraryBanks.values()][0].entries.length===5')
    assert ev('[g,selected,xoff,yoff,zoom]' if len(initial)==5 else '[g,selected,zoom]')==initial
    report['master']=result
    report['bankBytes']=ev('libraryBytes()')
    click('#auditionBank')
    wait(220)
    assert peak()>.001 and ev('!running&&!!auditioner')
    click('#quietBank');wait(300)
    assert peak()<1e-5
    p.locator('#preferBank').check()
    click('#applyLibraryBank')
    assert ev('isBank(first("voice"))')
    for degree,expected in [(0,'C2 flute.wav'),(2,'E2 reed.wav'),(7,'C3 bright.wav')]:
        click(f'[data-pad="{degree}"]')
        f,level,timbre=spectrum(p,signature=True)
        state=sample_state()
        wanted=ev('values.get(first("voice").id)')
        print(degree,state,f,wanted)
        assert state[0]==expected and state[3]<=4 and level>.001 and abs(f-wanted)<2.3
        assert abs(state[1]*state[2]-wanted)<.1
        report[str(degree)]={'file':state[0],'measuredHz':f,'targetHz':wanted,'level':level,'harmonics3And5':timbre}
    assert report['2']['harmonics3And5'][0]>3*report['0']['harmonics3And5'][0]
    assert report['7']['harmonics3And5'][1]>3*report['2']['harmonics3And5'][1]
    # Edit the source mapping and verify the restored sampler uses it.
    click('#stop');click('[data-node="c"] .title')
    open_library('chooseBank')
    p.locator('#bankAdvanced summary').click()
    key=ev('bankFor(first("voice")).entries.find(e=>e.name==="E2 reed.wav").key')
    p.select_option('#bankNote',key)
    p.fill('#rootOverride','83')
    click('#saveRoot')
    click('#close')
    click('[data-pad="2"]')
    wait(180)
    assert abs(sample_state()[1]-83)<.001
    patch=base/'mapped.json'
    save('download',str(patch))
    saved=json.loads(patch.read_text())
    assert saved['version']==3 and patch.stat().st_size<16000 and 'pcm' not in patch.read_text()
    click('#stop')
    # Relink from renamed recordings in a fresh browser context.
    moved=base/'Moved Library'
    moved.mkdir()
    for i,src in enumerate(sorted((wrapper/'04 Demo Reeds').glob('*.wav'))):
        shutil.copyfile(src,moved/f'Renamed {i}.wav')
    q=b.new_page(accept_downloads=True)
    q.goto(p.url)
    q.set_input_files('#file',str(patch))
    q.wait_for_function('g.nodes.some(isBank)')
    assert q.evaluate('!running&&!bankFor(first("voice"))')
    q.click('#library')
    folder('#masterPick',str(moved),q)
    q.wait_for_function('!!bankFor(first("voice"))')
    q.click('#close');q.click('[data-pad="2"]');q.wait_for_timeout(250)
    assert q.evaluate('rack.get("c").bankCurrent.root===83 && peak(finalMeter)>.001 && g.links.length===4')
    assert q.evaluate('rack.get("c").bankCurrent.entry.name.startsWith("Renamed")')
    q.close()
    # Master validation can audition engine independently, then assign it to new Live drive.
    open_library()
    p.locator("summary").filter(has_text="Engine recordings").click()
    click('[data-use-engine]')
    click('#close')
    open_factory('live')
    assert ev('isBank(first("voice")) && choiceSource().kind==="file"')
    click('#go');p.wait_for_function('vehicle.mode==="running"')
    p.locator('#d-demand').press('End')
    p.wait_for_function('vehicle.rpm>5800 && peak(rack.get("sum").aMeter)>.002 && peak(rack.get("sum").bMeter)>.002')
    assert ev('rack.get("reed").bankCurrent.entry.name==="C3 bright.wav"')
    click('[data-listen="a"]');wait(350)
    assert ev('peak(rack.get("sum").bMeter)<1e-5 && peak(finalMeter)>.001')
    click('[data-listen="b"]');wait(350)
    assert ev('peak(rack.get("sum").aMeter)<1e-5 && peak(finalMeter)>.001')
    p.locator('#vol').press('Home');wait(350);assert peak()<1e-5
    p.locator('#vol').press('End');click('#stop');wait(350)
    assert ev('!running && !heldDrive.size && !rack.size') and peak()<1e-5
    # Historical hands load independently, with missing note recovery.
    right=base/'Right hand';make_right(right)
    open_library();folder('#bankPick',str(right))
    assert ev('libraryReport.errors.some(x=>x.includes("MIDI 59"))')
    assert ev('[...libraryBanks.values()].find(x=>x.kind==="right").entries.length===2')
    pick_bank('Right hand');click('#auditionBank');wait(220);assert peak()>.001
    click('#close')
    left=base/'Left hand';make_left(left)
    open_library();folder('#bankPick',str(left))
    print('left',details())
    assert ev('[...libraryBanks.values()].find(x=>x.kind==="left").entries.length===10')
    pick_bank('Left hand');click('#auditionBank');wait(210);assert peak()>.001
    click('#close')
    # Missing paths cannot be replaced by another file with the same basename.
    bad=base/'Bad';bad.mkdir()
    shutil.copyfile(wrapper/'01 Engine/Audacity_RPMs_01_original.wav',bad/'base.wav')
    (bad/'library.json').write_text('{"schema_version":1,"assets":{"engine":"elsewhere/base.wav"}}')
    open_library();folder('#masterPick',str(bad))
    assert ev('libraryEngines.size===1 && libraryReport.errors.some(x=>x.includes("Missing explicit"))')
    click('#close')
    # Invalid and silent files fail without altering existing resources.
    wrong=base/'Wrong';wrong.mkdir()
    (wrong/'F2 broken.wav').write_bytes(b'not valid sound' * 10)
    with wave.open(str(wrong/'G2 silent.wav'),'wb') as out:
        out.setparams((1,2,12000,0,'NONE','NONE'))
        out.writeframes(bytes(12000))
    open_library();folder('#bankPick',str(wrong))
    assert ev('libraryBanks.size===3 && libraryReport.errors.length>=2')
    click('#close')
    # Existing drop, graph and migration tests cover the compact editor.
    assert not errors,errors

if __name__ == "__main__":
    try:
        with tempfile.TemporaryDirectory() as tmp:
            run(Path(tmp))
        report['pass']=True
    finally:
        print(report)
        Path('/tmp/stage09-bank-test.json').write_text(json.dumps(report,indent=2))
        b.close()
        pw.stop()
