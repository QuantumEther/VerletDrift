"""M3 acceptance through the visible UI. Only observers use evaluate()."""
from pilot import *
import numpy as np

def shot(label):
    wait(190)
    p.screenshot(path=str(proof/(label+'.png')))

def sample(label):
    row=ev("""()=>({
     same:engineSession===session09&&engineFrame===frame09&&engineFrame.audio.context===ctx&&rack.get('car')===car09,
     ignition:vehicle.ignition,time:vehicle.time,gear:vehicle.gear,rpm:vehicle.rpm,speed:vehicle.speedKmh,
     engine:peak(rack.get('car').meter),master:peak(finalMeter),osc:rack.get(first('osc')?.id)?.gen.frequency.value,
     pan:rack.get(first('pan')?.id)?.input.pan.value,high:first('map')?.p.hi,nodes:g.nodes.length,
     degreeHz:values.get(activeScale()?.id),bank:rack.get(g.groups?.find(a=>a.members.some(i=>by(i).k==='filter'))?.members[0])?.bankCurrent?.entry.name})""")
    print(label,row,flush=True)
    assert row['same'] and row['gear']==2 and row['speed']>2 and row['master']>.0001
    if timeline:assert row['time']>timeline[-1]['time'] and row['ignition']==timeline[0]['ignition']
    timeline.append(dict(step=label,**row))
    return row

def spectrum(kind):
    data,sr=ev("""async k=>{
      const n=k==='bayan'?by(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0]):first(k);
      const tap=ctx.createAnalyser();tap.fftSize=16384;
      const src=rack.get(n.id).meter;src.connect(tap);
      await new Promise(resolve=>setTimeout(resolve,560));
      const data=new Float32Array(tap.fftSize);
      tap.getFloatTimeDomainData(data);src.disconnect(tap);
      return [Array.from(data),ctx.sampleRate];
    }""",kind)
    spec=abs(np.fft.rfft(np.array(data)*np.hanning(len(data)),131072))
    assert max(map(abs,data))>.0005
    return float(np.argmax(spec)*sr/131072)

def stereo():
    return ev("""async()=>{
      const meter=rack.get(first("pan").id).meter,split=ctx.createChannelSplitter(2);
      const a=ctx.createAnalyser(),b=ctx.createAnalyser();meter.connect(split);split.connect(a,0);split.connect(b,1);
      await new Promise(r=>setTimeout(r,220));
      const value=[peak(a),peak(b)];meter.disconnect(split);split.disconnect();return value;
    }""")

timeline=[]
readings={}
def journey(tmp):
    check('fresh',ev("!running&&!ctx&&vehicle.mode==='off'&&vehicle.gear===0&&first('motor')===srcOf(first('out').id,'In')"))
    shot('01-Cockpit')
    ignition()
    check('direct generated reference',ev("peak(finalMeter)>.0001&&choiceSource().kind==='fixture'"))
    shot('02-Start')
    click('#go')
    scan(library_fixture(tmp/'Master'))
    until('libraryBanks.size===1&&libraryEngines.size===1')
    p.check('#preferBank')
    p.locator('summary').filter(has_text='Engine recordings').click()
    click('[data-use-engine]')
    p.locator('summary').filter(has_text='Engine recordings').click()
    shot('03-Library')
    click('#close')
    check('explicit recording',ev("choiceSource().kind==='file'"))
    start()
    ev('()=>{window.session09=engineSession;window.car09=rack.get("car");window.frame09=engineFrame}')
    shot('04-Second')
    sample('second')
    click('#presets');shot('05-Instruments');click('[data-choice="pitch"]')
    mapping=ev('selected')
    until('vehicle.rpm>6450')
    shot('06-High')
    readings['before']=spectrum('osc')
    before=sample('before')
    ev("()=>{window.osc09=rack.get(first('osc').id).gen}")
    field('hi',370)
    click(f'#inside [data-pin="{mapping}-hi"]')
    shot('07-Pin')
    readings['after']=spectrum('osc')
    after=sample('after')
    check('measured pitch',all(abs(r['osc']-readings[k])<3 for k,r in [('before',before),('after',after)]) and abs(readings['before']/readings['after']-2)<.02)
    add('pan')
    readings['fast']=stereo()
    fast=sample('moving')
    p.locator('#d-demand').press('Home')
    p.keyboard.down('s')
    until('vehicle.speedKmh<51')
    p.keyboard.up('s')
    readings['slow']=stereo()
    slow=sample('slowing')
    check('stereo movement',slow['pan']<fast['pan']-.22 and readings['slow'][1]/readings['slow'][0]<readings['fast'][1]/readings['fast'][0])
    p.locator('#d-demand').press('End')
    shot('08-Moving')
    check('high stays',ev('first("map").p.hi===370&&rack.get(first("osc").id).gen===osc09'))
    group=add('bayan')
    click('[data-pad="2"]')
    readings['rast']=spectrum('bayan')
    rast=sample('rast')
    shot('09-Bayan')
    click('#editScale')
    p.select_option('#scaleSelect','hijaz')
    click('[data-pad="2"]')
    readings['hijaz']=spectrum('bayan')
    hijaz=sample('hijaz')
    shot('10-Hijaz')
    for r,k,c in [(rast,'rast',350),(hijaz,'hijaz',400)]:
        check(k+' fractional pitch',abs(readings[k]-65.4063913*2**(c/1200))<.4 and r['bank']=='E2 reed.wav')
    p.keyboard.down('a');until('vehicle.clutch>.85')
    p.keyboard.press('x');wait(120)
    check('pad and clutch',ev("vehicle.gear===2&&!vehicle.brake&&vehicle.clutch>.8&&degree===1"))
    p.keyboard.up('a');until('vehicle.clutch<.1')
    p.keyboard.press('c');wait(250)
    check('driving unaffected',ev("degree===2&&vehicle.gear===2&&!vehicle.brake&&vehicle.rawThrottle===1"))
    click('#mixToggle');click('[data-mute="car"]')
    wait(420)
    check('engine silent',sample('mute')['engine']<1e-5)
    shot('11-Mute')
    click('#library');shot('12-Library');click('#close')
    sample('library')
    select_node(group)
    view=ev('[zoom,ox,oy]')
    p.dblclick(f'[data-node="{group}"] .title')
    until('!!room')
    field('level',.51)
    click('#inside [data-pin$="-level"]')
    shot('13-Inside')
    click('#home');click('#home')
    check('home',ev('[zoom,ox,oy]')==view and ev("!room&&g.pins.length===2&&by(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0]).p.level===.51"))
    sample('home')
    shot('14-Home')
    download('saveInstrument',proof/'Bayan-Instrument.json')
    ev("()=>{window.voice09=rack.get(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0]).voice}")
    add('osc')
    click('#undo');wait(200);sample('undo')
    click('#redo');wait(200);sample('redo')
    click('#undo');wait(200)
    check('held note survived',ev("voice09===rack.get(g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0]).voice&&osc09===rack.get(first('osc').id).gen"))
    click('#save');p.fill('#rename','Second gear');shot('15-Save')
    download('download',proof/'Second-gear.json')
    project=json.loads((proof/'Second-gear.json').read_text())
    check('project stored',project['graph']==ev('g') and project['version']==4 and not project['sample'])
    check('still driving',sample('save')['gear']==2)
    click('#stop');wait(400)
    check('clean',ev('!running&&peak(finalMeter)<1e-5&&!rack.size&&!heldDrive.size'))
    (proof/'drive.json').write_text(json.dumps(dict(audio=readings,steps=timeline),indent=2)+'\n')
    url=p.url
    p.context.close()
    with b.new_page(viewport=dict(width=1440,height=900)) as page:
        page.set_default_timeout(22000);page.on('pageerror',err);page.goto(url)
        page.click('#open')
        with page.expect_file_chooser() as picker:page.click('[data-choice="project"]')
        picker.value.set_files(proof/'Second-gear.json')
        page.click('#replace')
        check('stopped, missing media',page.evaluate('!live()&&!running&&!vehicle.rawThrottle&&missing()&&g.pins.length===2'))
        check('exact graph',page.evaluate('g')==project['graph'])
        (tmp/'Master').rename(tmp/'Moved')
        page.click('#library')
        with page.expect_file_chooser() as picker:page.click('#masterPick')
        picker.value.set_files(tmp/'Moved')
        page.wait_for_function('!libraryTask&&libraryBanks.size===1&&!missing()')
        page.click('#close')
        page.click('#go')
        page.wait_for_function('vehicle.running&&peak(finalMeter)>.0001')
        page.wait_for_timeout(550)
        check('one-folder relink',page.evaluate("""()=>{
          const id=g.groups.find(a=>a.members.some(i=>by(i).k==='filter')).members[0];
          return rack.get(id).bankCurrent?.entry.name==='E2 reed.wav'&&peak(rack.get(id).meter)>.0001&&peak(rack.get("car").meter)<1e-5&&by(id).p.level===.51;
        }"""))
        page.screenshot(path=str(proof/'16-Restored.png'))
        page.click('#stop')

try:
    with tempfile.TemporaryDirectory() as td:journey(Path(td))
finally:finish()
