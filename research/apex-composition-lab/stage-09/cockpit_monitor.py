"""Measure processed Solo and raw auditions at the actual stereo master."""
from pilot import *
import numpy as np

def capture():
    wait(280)
    pcm,rate=ev("""async()=>{
      const split=ctx.createChannelSplitter(2), meters=[0,1].map(()=>meter());
      finalMeter.connect(split);
      meters.forEach((m,i)=>{m.fftSize=16384;split.connect(m,i)});
      await new Promise(ok=>setTimeout(ok,540));
      const data=meters.map(m=>{peak(m);return [...m.buf]});
      finalMeter.disconnect(split);split.disconnect();
      return [data,ctx.sampleRate];
    }""")
    x=np.array(pcm)
    y=x.mean(axis=0)
    power=np.abs(np.fft.rfft(y*np.hanning(len(y))))**2
    f=np.fft.rfftfreq(len(y),1/rate)
    return dict(rms=np.sqrt((x*x).mean(axis=1)).tolist(),peak=float(abs(x).max()),
        highDB=float(10*np.log10((1e-14+power[f>300].sum())/(1e-14+power[f<150].sum()))))
try:
    start()
    # Fixed two-tone buffer so time-varying reed beats cannot bias non-simultaneous RMS.
    ev('()=>{bank.Authority=buffer(Float32Array.from({length:256000},(_,i)=>.12*(Math.sin(i*Math.PI/400)+Math.sin(i*Math.PI/50))))}')
    a=add('bayan')
    click('[data-pad="0"]')
    v=ev("first('voice').id")
    ev("""()=>{window.original=[engineSession,engineFrame,rack.get('car'),currentBus,rack.get(first('voice').id).voice]}""")
    click('#mixToggle');click(f'[data-solo="{v}"]')
    records={'open':capture()}
    before=ev('g')
    p.locator('#inside [data-param$="-cut"]').press('Home')
    records['closed']=capture()
    click('#enterGroup');click('#solo')
    records['raw']=capture()
    assert ev("by(solo).k==='voice'")
    click('#home');click('#unsolo');click('#undo')
    check('exact mix',ev('g')==before and ev('!solo'))
    group=add('pan')
    voice=ev("assembly(selected).members[0]")
    click(f'[data-solo="{voice}"]')
    check('pan tap',ev("by(solo).k==='pan'"))
    select_node(ev("first('speed').id"));click('#testPedal')
    field('test',0)
    records['left']=capture()
    field('test',185)
    records['right']=capture()
    click('[data-solo="car"]')
    records['direct']=capture()
    check('engine reference',ev("solo==='car'&&original.every((x,i)=>x===[engineSession,engineFrame,rack.get('car'),currentBus,rack.get(first('voice').id).voice][i])"))
    click('[data-mute="car"]');records['mute']=capture()
    print(records,flush=True)
    (proof/'monitor.json').write_text(json.dumps(records,indent=2)+'\n')
    assert records['open']['highDB']-records['closed']['highDB']>15
    assert abs(records['open']['highDB']-records['raw']['highDB'])<3
    for name,i in [('left',0),('right',1)]:
        levels=records[name]['rms']
        assert levels[i]>2*levels[1-i] and levels[i]>.001
    assert records['direct']['peak']>.001 and records['mute']['peak']<1e-5
    click('#unsolo');click('#stop')
finally:finish()
