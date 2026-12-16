"""M4.1 Chromium and optional production observations for the private reference checker."""
from pilot import *
import math

cases = os.environ.get('M41_CASES')
observed = os.environ.get('M41_OBSERVED')
screens = os.environ.get('M41_SCREENS')
examples_out = os.environ.get('M41_EXAMPLES')

def capture(name):
    if screens and not ev('!!drivePack'):
        target = Path(screens)
        target.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(target / (name + '.png')))

def guided(kind, action, resolver='resolver'):
    click('[data-reed="' + resolver + '"]')
    click('#addReedControl')
    p.select_option('#controlSource', kind)
    click('#applyControl')
    click('[data-choice="' + action + '"]')
    click('#applyReeds')

def linked(resolver, port):
    return ev('([id,port])=>srcOf(id,port)?.id', [resolver, port])

def patch_metrics():
    return ev("""()=>({
      rpm:vehicle.rpm, v:values.get('resolver'),
      engine:peak(rack.get('car')?.meter), left:peak(rack.get('low')?.meter),
      right:peak(rack.get('high')?.meter)
    })""")

try:
    p.set_default_timeout(14000)
    if cases and observed:
        observations = ev("""rows=>{
          const initial=g, previous=plan, mode=vehicle.mode, oldDrive=drive;
          try {
            return rows.map(({id,input:x},i)=>{
              g=originalDrive();
              const c=by('resolver');
              c.p.centsShift=x.trimCents;c.p.pressure=x.pressure;
              const speed=wireDriveMap(c,pitchPort,'speed',0,x.depth);
              const level=wireDriveMap(c,levelPort,'brake',x.level,x.level);
              g.nodes.find(n=>n.k==='rpm').p.test=x.rpm;
              vehicle.mode='running';drive={...oldDrive,speed:x.kmh,throttle:x.throttle};
              if(!x.connected)g.links=g.links.filter(l=>l.b!==c.id||l.i!==pitchPort);
              plan=compile(g);
              // Actual tick, clamped map and coupling. Provide only the historical root metadata.
              const collection=by('low').p.collection;
              const prepared=reedSets.get(collection);
              reedSets.set(collection,{foundation:EB_DEFS,extension:[{f:124}]});
              try {
                compute(100+i*25);
                const v=values.get(c.id), offsetCents=x.connected?values.get(speed.id):0;
                return {id, active:!!v, offsetCents, ...(v ? {
                  foundationHz:v.foundation.hz,extensionHz:v.extension.hz,
                  foundationGain:v.foundation.gain,extensionGain:v.extension.gain
                } : {})};
              } finally {
                if(prepared)reedSets.set(collection,prepared);else reedSets.delete(collection);
              }
            });
          } finally {g=initial;plan=previous;vehicle.mode=mode;drive=oldDrive;compute();}
        }""", json.loads(Path(cases).read_text()))
        Path(observed).write_text(json.dumps(observations, indent=2))
    check('note mode and fold off',ev('''()=>{
      const p={...defaults.coupling, notes:true, fold:false, centsShift:25};
      const v=reedControl(930,.5,p,EB_DEFS,{},300,1);
      const prior=extensionTarget(124*2**.25,'notes',null).f;
      const clipped=reedControl(930,1,defaults.coupling,EB_DEFS,{},9000,2);
      return Math.abs(v.foundation.hz-prior*2**(25/1200))<1e-9 &&
        v.foundation.hz===v.extension.hz&&clipped.extension.hz===496 &&
        clipped.foundation.gain===.35&&reedControl(0,1,p,EB_DEFS,{},1200,1)===null;
    }'''))
    start_time=time.monotonic()
    ignition()
    print('cold including 350 ms tail',round(time.monotonic()-start_time,2),flush=True)
    until("peak(rack.get('car').meter)>.000001 && peak(rack.get('low').meter)>.000001")
    capture('idle')
    check('factory graph unchanged', ev("g.nodes.length===10 && !srcOf('resolver',pitchPort) && values.get('resolver').extension.hz===124"))
    click('[data-reed="resolver"]')
    click('[data-reed-relations] summary')
    check('live explanation',p.get_by_text('RPM',exact=False).count()>0)
    capture('listening')
    click('#addReedControl')
    click('#applyControl')
    capture('choices')
    click('[data-choice="offset"]')
    check('preview retains RPM', p.locator('#dialogbody').inner_text().find('Base stays on Engine RPM')>=0)
    click('#applyReeds')
    offset=linked('resolver','Pitch offset')
    check('keep RPM while adding offset', linked('resolver','RPM')=='rpm' and offset)
    click('#undo')
    check('undo once',not linked('resolver','Pitch offset'))
    click('#redo')
    check('redo once',linked('resolver','Pitch offset')==offset)
    guided('speed','replace')
    check('replace only base',linked('resolver','RPM')!='rpm' and linked('car','RPM')=='rpm' and linked('resolver','Pitch offset')==offset)
    click('#undo')
    check('undo base replacement',linked('resolver','RPM')=='rpm')
    guided('speed','sibling')
    road=ev("g.nodes.find(n=>n.k==='coupling'&&n.id!=='resolver').id")
    check('independent sibling blend',ev("""id=>srcOf(id,'Throttle').id==='opening'&&
      by(srcOf(first('out').id,'In').id).p.b===.32&&srcOf(id,'RPM').p.hi===6500""",road))
    guided('speed','level',road)
    check('optional road fade',ev("id=>values.get(id).level===0 && values.get('resolver').level===1",road))
    click('#undo')
    clutch=ev("""()=>{let c;change(()=>{c=addDriveControl('clutch',-670,1010)});return c.id}""")
    # Use the visible ports and overview focus to replace the direct offset with an ordinary Multiply.
    click('#add')
    click('[data-choice="multiplyCents-"]')
    mult=ev("first('multiplyCents').id")
    def socket(node,port):
        click('#fit')
        if p.is_visible('#overview'):
            p.select_option('#findNode',node if node!='resolver' else 'reeds')
        # Focus changes preserve the pending cable. Enter on a socket is the keyboard path.
        dst=p.locator(f'.jack[data-id="{node}"][data-port="{port}"]')
        dst.press('Enter')
    socket(offset,'out')
    socket(mult,'Offset')
    socket(clutch,'out')
    socket(mult,'Depth')
    socket(mult,'out')
    socket('resolver','Pitch offset')
    check('manual clutch wiring', linked(mult,'Offset')==offset and linked(mult,'Depth')==clutch and linked('resolver','Pitch offset')==mult)
    guided('brake','level')
    brake_map=linked('resolver','Level multiplier')
    check('inverse brake map',ev("id=>[by(id).p.lo,by(id).p.hi].join() === '1,0'",brake_map))
    # Simulated live controls vary independently. Physical powertrain remains running.
    fixed=ev("""([clutch,road])=>{
      const before=engineSession;
      change(()=>{first('speed').p.test=100;first('rpm').p.test=2200;first('throttle').p.test=.5;
        by(clutch).p.test=1;first('brake').p.test=0;});
      const a=values.get('resolver'), b=values.get(road);
      change(()=>{first('brake').p.test=1});
      const quiet=values.get('resolver'); const sibling=values.get(road);
      const rpmUnchanged=engineFrame.audio.rpm===2200&&before===engineSession;
      change(()=>{by(clutch).p.test=.5;first('brake').p.test=0;});
      const scaled=values.get('resolver');
      return [a.offset,a.base,b.extension.hz,quiet.level,quiet.foundation.gain,
        sibling.extension.hz,scaled.offset,rpmUnchanged];
    }""",[clutch,road])
    check('independent pitch and expression',fixed[:2]==[350,2200*4/120*4] and fixed[3:5]==[0,0] and fixed[2]==fixed[5] and fixed[6:]==[175,True])
    ev("change(()=>first('brake').p.test=1)")
    wait(530)
    check('pre-master isolation', ev("peak(rack.get('low').meter)<1e-5 && peak(rack.get('car').meter)>1e-5") and
          ev("id=>drivenRegisters(by(id)).every(n=>peak(rack.get(n.id).meter)>1e-6)",road))
    ev("""id=>change(()=>{first('brake').p.test=0;by(id).p.pitchBypass=true;})""",'resolver')
    until("values.get('resolver').offset===0")
    ev("change(()=>by('resolver').p.pitchBypass=false)")
    until("values.get('resolver').offset===175")
    prior=ev('JSON.stringify(g.links)')
    ev("connect(first('throttle').id,'resolver',pitchPort)")
    check('reject ratio to cents without explicit map',prior==ev('JSON.stringify(g.links)'))
    ev("(m)=>connect(m,m,'Offset')",mult)
    check('reject cycle',prior==ev('JSON.stringify(g.links)'))
    click('[data-reed="'+road+'"]')
    click('#soloReed')
    check('processed sibling solo ownership',ev("id=>drivenRegisters(by(id)).some(n=>n.id===soloSource)&&by(solo).k==='cabin'",road))
    click('#soloReed')
    check('return to mix',ev('!solo'))
    click('#controlReeds')
    check('selected instance coupling',ev('selected')==road)
    click('#home')
    click('#fit')
    if p.is_visible('#editView'): click('#editView')
    check('1:1 edit view',ev('zoom>=.84'))
    click('[data-reed="resolver"]');click('[data-reed-relations] summary')
    capture('combined')
    click('#close')
    with tempfile.TemporaryDirectory() as tmp:
        project=Path(tmp)/'edited.json'
        click('#save');download('download',project)
        choose_project(project)
        ignition()
        check('roundtrip',ev('JSON.stringify(g.links)')==prior and linked('resolver','Pitch offset')==mult)
    for width,height in ((1280,800),(1500,910)):
        p.set_viewport_size({'width':width,'height':height})
        for _ in range(2):
            guided('speed','sibling')
        ev('''change(()=>{for(const a of g.groups)a.name='ElectroBayan long duplicate name'})''')
        check('four long names at '+str(width),ev('''()=>{
          const button=$('replaceDrive').getBoundingClientRect(), strip=document.querySelector('.driveVoices');
          const labels=all('[data-reed]',strip).map(b=>b.title);
          return labels.length===4 && new Set(labels).size===4 && button.right<=innerWidth && button.bottom<=innerHeight;
        }'''))
        capture('four-'+str(width))
        click('#undo')
        click('#undo')
        click('#undo')
    for ex in ('road-pair','road-offset','road-pedals'):
        click('#open');click('[data-choice="examples"]');click('[data-choice="'+ex+'"]');click('#replace')
        check('example '+ex,ev('g.nodes.length')>10)
        if examples_out and not ev('!!drivePack'):
            dst=Path(examples_out)
            dst.mkdir(parents=True,exist_ok=True)
            click('#save');download('download',dst/(ex+'.json'))
    if os.environ.get('M41_PROJECT'):
        choose_project(Path(os.environ['M41_PROJECT']))
        check('untouched v4 structure',ev('g.nodes.length===18&&g.links.length===21'))
        ignition()
        check('untouched v4 available takes',ev("!!drivePack && g.nodes.filter(isRegister).every(n=>rack.get(n.id).current)"))
    check('no page exceptions',not errors)
finally:
    finish()
