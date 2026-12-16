"""APEX_ENTRY optionally points at the private player. M4_VECTORS belongs outside Git."""
from pilot import *
import math
try:
 p.set_default_timeout(60000)
 private=ev('!!drivePack')
 vectors=os.environ.get('M4_VECTORS')
 if vectors:
    data=json.loads(Path(vectors).read_text())
    errors40=ev("""rows=>{
      const result=[0,0];
      for(const [f,w,h] of rows) {
        const v=reedControl(f*120/16,0,defaults.coupling,EB_DEFS,{});
        result[0]=Math.max(result[0],Math.abs(v.weight-w));
        result[1]=Math.max(result[1],Math.abs(1200*Math.log2(v.foundation.hz/h)));
      }
      return result;
    }""",data['frames'])
    check('vectors',len(data['frames'])==154 and errors40[0]<=1e-6 and errors40[1]<=.01)
    print(errors40)
 check('pitch, pressure, guard, empty banks and hysteresis',ev("""()=>{
    const at=(rpm,t=0,p={},bank=EB_DEFS)=>reedControl(rpm,t,{...defaults.coupling,...p},bank,{});
    const a={f:200},b={f:210},bank=[a,b];
    return !at(0)&&at(930).foundation.hz===248&&at(930).extension.hz===124&&
      at(2940).foundation.hz===196&&at(2940).extension.hz===392&&
      at(2939).foundation.hz>391&&at(2941).foundation.hz<197&&
      at(930).expression===.24&&at(930,1).expression===1&&
      at(930,0,{pressure:false}).expression===1&&at(930,0,{},[]).weight===.72&&
      at(930,0,{harmonic:5,fold:false}).foundation.hz===155&&
      !selectReed([],124,null,true)&&!selectReed(bank,10,null,false)&&
      selectReed(bank,10,null,true).rate===.45&&selectReed(bank,900,null,true).rate===2.2&&
      selectReed(bank,206.5,a,false).a===a&&selectReed(bank,206.5,a,true).a===b;
 }"""))
 check('D/G boundary and hysteresis',ev("""()=>{
    let e;
    new Function('AudioWorkletProcessor','registerProcessor',assets.renderer)(class{port={postMessage(){}}},(_,C)=>e=new C());
    e.bank.set('stationary:G3800',{id:'G',phaseOffsets:{rise:.2}});
    e.dgLists={rise:[{id:'a',rpm:3000},{id:'b',rpm:4000}]};
    const pick=rpm=>{e.rpm=rpm;e.dgPlan();return e.dgChoice};
    const first=pick(3800);e.dgActive=false;
    return first==='G'&&[3799,3899,3900,3701,3700].map(pick).join('')==='DDGGD';
 }"""))
 starttime=time.monotonic()
 ignition()
 print('start to running + 350 ms',round(time.monotonic()-starttime,2))
 wait(1400)
 level=lambda i: ev('i=>peak(rack.get(i).meter)',i)
 check('idle, no pads',ev("vehicle.rpm===930 && !keyable() && peak(finalMeter)>0"))
 if private:
    check('private renderer',ev("backend==='D/G R4' && engineFrame.audio.actual.dgChoice==='D'"))
    print('bank durations',ev("""['low','high'].map(id=>{const b=bankOf(by(id)),x=b.map(a=>a.buffer.duration);return [b.length,Math.min(...x),Math.max(...x),b[0].base?.duration]})"""))
    check('complete registers',ev("bankOf(by('low')).length===10&&bankOf(by('high')).length===57"))
 for i in ('car','low','high'):
    click('[data-hear="'+i+'"]')
    wait(250)
    check('isolate '+i,ev("solo==='"+i+"'&&peak(finalMeter)>.00001&&[...rack.values()].filter(r=>r.listening).length===1"))
    click('#unsolo')
 click('[data-show="low"]')
 click('#mute')
 wait(400)
 check('left mute',level('low')<1e-6 and level('high')>1e-5)
 click('#undo')
 wait(300)
 check('undo mute',level('low')>.00001)
 click('#home')
 click('#replaceDrive');click('#controlReeds')
 field('harmonic',3)
 check('edit ratio',ev('values.get("resolver").extension.hz===93'))
 click('#undo')
 check('undo ratio',ev('by("resolver").p.harmonic===4'))
 click('#home')
 ev("window.before=[engineSession,rack.get('high').current]")
 ev("change(()=>g.links=g.links.filter(l=>l.b!=='low'))")
 wait(480)
 check('disconnect low',ev("!rack.get('low').voices.size && rack.get('high').current===before[1] && engineSession===before[0]"))
 click('#undo')
 wait(400)
 check('reconnected',level('low')>1e-5)
 ev("change(()=>g.links=g.links.filter(l=>l.b!=='final'))")
 wait(620)
 check('no hidden return',ev("peak(finalMeter)<1e-6&&!engineFrame.audio.actual&&!rack.get('high').voices.size&&!rack.get('low').voices.size"))
 click('#undo')
 wait(600)
 check('undo return',ev('peak(finalMeter)>1e-5'))
 gear2()
 p.locator('#d-demand').press('Home')
 if private:until("engineFrame.audio.motion==='overrun'")
 click('#go');wait(800)
 check('stop',ev("!live()&&peak(finalMeter)<1e-6"))
 ignition()
 add('coupled');wait(400)
 check('independent copy',ev("g.nodes.filter(isRegister).length===4 && new Set(g.nodes.filter(isRegister).map(n=>rack.get(n.id).current.src)).size===4"))
 click('#undo')
 click('[data-show="high"]');click('#mute');click('#home')
 with tempfile.TemporaryDirectory() as td:
    project=Path(td)/'drive.json'
    click('#save');download('download',project)
    if p.is_visible('#modal'):click('#close')
    click('#replaceDrive');click('#originalDrive')
    check('restore',ev('!by("high").mute'))
    click('#undo')
    check('undo restore',ev('by("high").mute'))
    choose_project(project)
    ignition();wait(520)
    check('reopen',level('low')>1e-6 and level('high')<1e-6)
 click('#go')
 click('#open');click('[data-choice="examples"]');click('[data-choice="m32"]');click('#replace')
 ignition()
 check('M3.2 direct path',ev("g.nodes.length===2&&!engineFrame.audio.enabled&&peak(finalMeter)>1e-6"))
finally:finish()
