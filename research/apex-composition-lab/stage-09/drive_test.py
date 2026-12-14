from tests import *
import numpy as np,wave
open_factory('drive')
click('#go');wait(340)
sr=ev("""()=>{window.take=[];window.rec=ctx.createScriptProcessor(2048,2,2);rec.onaudioprocess=e=>{take.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()])};finalMeter.connect(rec);rec.connect(ctx.destination);return ctx.sampleRate}""")
ev("take.length=0;window.swept=[];window.checker=setInterval(()=>{if(driveStart!==null)swept.push([values.get('b'),values.get('i'),values.get('l'),peak(finalMeter)])},60)")
click('#sweep')
wait(1350)
snap('drive')
p.wait_for_function("!running",timeout=18000)
wait(300)
row=np.array(ev("swept"));print('samples',len(row),row.min(axis=0),row.max(axis=0))
ok('all degrees reached',len(set(row[:,0]))==8)
ok('cutoff rises',max(row[:,1])>7300 and min(row[:,1])<2400)
ok('pan sweeps',max(row[:,2])>.84 and min(row[:,2])<-.84)
data=np.array(ev("take.map(t=>t.map(a=>Array.from(a)))")).transpose(0,2,1).reshape((-1,2))
nz=np.flatnonzero(abs(data[:,0])>.0005);data=data[max(0,nz[0]-int(sr*.05)):nz[-1]+1]
ok('two distinct channels',np.std(data[:,0]-data[:,1])>.01)
ok('audio level',.03<np.max(abs(data))<1)
print('duration',len(data)/sr)
data[-400:]*=np.linspace(1,0,400)[:,None]
with tempfile.TemporaryDirectory() as capture, wave.open(capture+'/APEX-09-Bayan-Drive.wav','wb') as f:
 f.setparams((2,2,sr,0,'NONE','NONE'));f.writeframes((np.clip(data,-1,1)*32767).astype('<i2').tobytes())
click('#sweep');wait(350);p.locator('#d-rpm').press('End');wait(300)
ok('take over',ev('driveStart===null&&running&&drive.rpm===6500'))
ok('no exceptions',not errors)
print('Passed',len(checks))
b.close();pw.stop()
