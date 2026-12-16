"""Chromium tests for the isolated M4.2 entry and its real compiler."""
import os
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
os.environ.setdefault('APEX_ENTRY', str(root / 'index.html'))
from pilot import *

p.set_default_timeout(22000)

def proof(name):
    directory = os.environ.get('M42_SCREENS')
    if directory and not ev('!!drivePack'):
        target = Path(directory)
        target.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(target / (name + '.png')))

def add_component(key):
    click('#add')
    click(f'[data-choice="{key}-"]')
    return ev('selected')

def socket(node, port):
    click('#fit')
    if p.is_visible('#overview'):
        p.select_option('#findNode', ev('id=>viewId(id)', node))
    p.locator(f'.jack[data-id="{node}"][data-port="{port}"]').press('Enter')

def wire(a, b, i, o='out'):
    socket(a, o)
    socket(b, i)

def open_example(name):
    click('#open')
    click('[data-choice="examples"]')
    click(f'[data-choice="m42-{name}"]')
    click('#replace')

def references():
    paths = os.environ.get('M42_REFERENCE')
    if not paths: return
    path = Path(paths)
    cases = json.loads((path / 'cases.json').read_text())
    observed = ev("""rows=>{
      const old={g,plan,drive,mode:vehicle.mode};
      try{
        return rows.map(({id,input:x})=>{
          g=drive42('offset'); vehicle.mode='running';
          drive={...old.drive,rpm:x.rpm,throttle:x.throttle,speed:x.kmh};
          by('roadcents').p.hi=x.depth; by('pressure').p.bypass=!x.pressure;
          by('fineleft').p.interval=by('fineright').p.interval=x.trimCents;
          by('primary').p.b=x.level;
          if(!x.connected) g.links=g.links.filter(l=>l.b!=='transpose'||l.i!=='Interval');
          plan=compile(g);
          const collection=by('leftbank').p.collection, saved=reedSets.get(collection);
          reedSets.set(collection,{foundation:EB_DEFS});
          try{
            compute();
            const active=values.get('fire')!=null, offsetCents=x.connected?values.get('roadcents'):0;
            return {id,active,offsetCents,...(active?{foundationHz:values.get('fineleft'),
              extensionHz:values.get('fineright'),foundationGain:values.get('primary'),extensionGain:values.get('highgain')}: {})};
          } finally {if(saved)reedSets.set(collection,saved);else reedSets.delete(collection);}
        });
      }finally{g=old.g;plan=old.plan;drive=old.drive;vehicle.mode=old.mode;compute();}
    }""",cases)
    target = Path(os.environ['M42_OBSERVED'])
    target.write_text(json.dumps(observed))
    historical = json.loads((path / 'historical/vectors.json').read_text())
    result = ev("""frames=>{
      const previous=g,cache=plan;
      try{
        g=drive42('manual');plan=compile(g);
        const c=by('pitch'), fold=by('octave'), fill=by('weight');
        values.set('leftbank',EB_DEFS);
        let cw=0, ch=0;
        for (const [hz,w,h] of frames){
          values.set(c.id,hz);
          const t=by('transpose');values.set(t.id,eval42(t));
          const f=eval42(fold);
          values.set('fineright',hz);
          const weight=eval42(fill);
          cw=Math.max(cw,Math.abs(w-weight));ch=Math.max(ch,Math.abs(1200*Math.log2(f/h)));
        }
        return {cw,ch};
      }finally{g=previous;plan=cache;compute();}
    }""",historical['frames'])
    check('154 historical controls',len(historical['frames'])==154 and result['cw']<=1e-6 and result['ch']<=.01)
    print(result)

def from_empty():
    new_empty()
    ids = {}
    palette = [
        ('hz','constantHz'),('expr','constantRatio'),('trans','transpose'),('fold','octave'),
        ('base','ratioProduct'),('loBank','roots'),('hiBank','roots'),('fill','reedFill'),
        ('highGain','ratioProduct'),('lo','reedSample'),('hi','reedSample'),('mix','mix'),('out','out')
    ]
    for tag,kind in palette:
        ids[tag] = add_component(kind)
        if tag in ('hi','hiBank'):
            p.select_option('#profile42','extension')
        if tag == 'base':
            field('gain',.35)
        if tag == 'mix':
            field('a',1);field('b',1)
    routes = [
        ('hz','trans','Pitch'),('trans','fold','Pitch'),('expr','base','A'),
        ('fold','lo','Pitch'),('fold','hi','Pitch','unfolded'),('loBank','lo','Bank'),
        ('hiBank','hi','Bank'),('loBank','fill','Bank'),('fold','fill','Pitch','unfolded'),
        ('base','lo','Gain'),('base','highGain','A'),('fill','highGain','B'),
        ('highGain','hi','Gain'),('lo','mix','A'),('hi','mix','B'),('mix','out','In')
    ]
    for a,b,i,*o in routes:
        wire(ids[a],ids[b],i,*o)
    click('#noteStop')
    until("peak(finalMeter)>1e-5 && vehicle.mode==='off'",timeout=60000)
    actual = ev("""ids=>({
      active:[ids.lo,ids.hi].map(id=>!!rack.get(id).current),
      gains:[ids.base,ids.highGain].map(id=>values.get(id)),
      pitch:values.get(ids.trans),source:g.links.find(l=>l.b===ids.hi&&l.i==='Pitch').o
    })""",ids)
    check('empty-patch two-register Bayan plays with car off',
          actual['active']==[True,True] and actual['pitch']==220 and actual['source']=='unfolded')
    print(actual)
    select_node(ids['expr'])
    field('value',0)
    wait(700)
    check('connected zero level',ev("peak(finalMeter)<1e-5"))
    click('#undo')
    until("peak(finalMeter)>1e-5")
    proof('from-empty')

def prototype():
    references()
    if os.getenv('M42_EMPTY','1')=='1': from_empty()
    open_example('manual')
    click('#noteStop')
    until("peak(finalMeter)>1e-5 && vehicle.mode==='off'",timeout=60000)
    proof('musical')
    check('fill reference survives node order and a detached reader', ev('''()=>{
      const result=()=>[values.get('weight'),values.get('fineleft')];
      const before=result();
      change(()=>{
        const n=node('reedSample',newid(),{profile:'foundation',collection:'a'.repeat(64)});
        g.groups[0].members.push(n.id);g.nodes.unshift(n);g.links.push(link('fineleft',n.id,'Pitch'));g.nodes.reverse();
      });
      const after=result();
      const detached=g.nodes.find(n=>n.p.collection==='a'.repeat(64));
      return before.every((x,i)=>x===after[i])&&values.get(detached.id)>0&&
        !plan.paths.has(detached.id)&&!rack.get(detached.id).current;
    }'''))
    check('scale can play through the whole instrument',ev('''()=>{
      const n=node('scale',newid());
      change(()=>{g.nodes.push(n); g.links=g.links.filter(l=>l.b!=='transpose'||l.i!=='Pitch');
        g.links.push(link(n.id,'transpose','Pitch'));});
      return plan.music.get(n.id).length===2;
    }'''))
    open_example('slip')
    click('#noteStop')
    until("peak(finalMeter)>1e-5")
    check('slip reference ±0.10 → 220 Hz',abs(ev("values.get('slippitch')")-220)<1e-9)
    select_node('slip')
    field('slip',-.1)
    check('negative slip same pitch',abs(ev("values.get('slippitch')")-220)<1e-9)
    field('slip',0)
    wait(700)
    check('zero slip silence',ev("peak(finalMeter)<1e-5"))
    open_example('third')
    check('stable publishing and broken links rejected', ev("""()=>{
      const a=g.groups[0], label=JSON.stringify(a.interface), invalid=(f)=>{
        const d=copy(g);f(d);try{compile(d);return false}catch{return true;}
      };
      const broken=invalid(d=>d.groups[0].interface[0].n='missing');
      const badOutput=invalid(d=>d.links[0].o='missing');
      const wrongType=invalid(d=>{d.links.find(l=>l.b==='transpose'&&l.i==='Pitch').a='expression';});
      const cycle=invalid(d=>{d.links.find(l=>l.b==='octave').a='fineleft';});
      const displaced=invalid(d=>{d.links.push(link('pitch','third','Pitch'));});
      change(()=>{const n=node('multiplyCents',newid());g.nodes.push(n);a.members.push(n.id);});
      return broken&&badOutput&&wrongType&&cycle&&displaced&&JSON.stringify(a.interface)===label;
    }"""))
    click('#noteStop')
    until("peak(finalMeter)>1e-5")
    check('independent third register',ev("rack.get('third').current && Math.abs(values.get('fifth')/values.get('fineleft')-1.5)<.00001"))
    select_node('reeds')
    click('#interface42')
    proof('interface')
    for size in ((1280,800),(1500,910)):
        p.set_viewport_size({'width':size[0],'height':size[1]})
        check('interface visible at '+str(size),ev('''()=>{
          const r=$('modal').getBoundingClientRect();
          return r.right<=innerWidth&&r.bottom<=innerHeight&&!!$('publish42');
        }'''))

    p.fill('[data-port-label="p6"]','Separate third voice')
    p.press('[data-port-label="p6"]','Tab')
    until("g.groups[0].interface.some(p=>p.label==='Separate third voice')")
    click('[data-binding-up="5"]')
    check('port ID survives reordering',ev("g.groups[0].interface[4].id==='p6'"))
    click('#close')
    with tempfile.TemporaryDirectory() as directory:
        f=Path(directory)/'instrument.json'
        download('saveInstrument',f)
        new_empty()
        for count in (1,2):
            click('#presets')
            with p.expect_file_chooser() as chooser: click('#loadInstrument')
            chooser.value.set_files(f)
            until(f'g.groups?.length==={count}')
        click('#noteStop') if not ev('running') else None
        until("g.nodes.filter(n=>n.k==='reedSample').every(n=>rack.get(n.id)?.current)")
        check('two imported copies with deliberate multi-output interface',ev("""()=>{
           const [a,b]=g.groups;
           const from=(g,p)=>by(g.interface.find(x=>x.label===p).n);
           return a.mainOut==='p5' && b.mainOut==='p5' &&
             from(a,'Separate third voice')!==from(b,'Separate third voice') &&
             rack.get(from(a,'Separate third voice').id).current!==rack.get(from(b,'Separate third voice').id).current;
        }"""))
        project=Path(directory)/'project.json'
        ev('''change(()=>{
          const a=g.groups[0];const port=a.interface.find(p=>p.label==='Separate third voice');
          by(port.n).p.gain=.07;
        })''')
        click('#save');download('download',project)
        saved=json.loads(project.read_text())
        check('version 5 contains explicit source sockets',saved['version']==5 and
            all('o' in l for l in saved['graph']['links']))
        choose_project(project)
        check('roundtrip keeps two copies and the independent edit',ev('''()=>{
          const gains=g.groups.map(a=>by(a.interface.find(p=>p.label==='Separate third voice').n).p.gain);
          return g.groups.length===2&&gains[0]===.07&&gains[1]===.12;
        }'''))
    open_example('drive')
    ignition()
    check('original idle targets',ev("values.get('fire')===124&&values.get('fineleft')===248&&values.get('fineright')===124"))
    select_node('pressure')
    field('exponent',1.5)
    click('#undo')
    check('pressure edit and undo',ev("by('pressure').p.exponent===.5&&vehicle.mode==='running'"))
    gear2()
    proof('drive')
    check('real drive in second gear',ev("vehicle.gear===2&&peak(finalMeter)>1e-5"))
    click('#go')
    until("vehicle.mode==='off'")
    until("!rack.get('low')?.current && !rack.get('high')?.current")
    ignition()
    check('restart',ev("vehicle.mode==='running' && values.get('fineleft')===248"))
    if os.environ.get('M42_LEGACY'):
        choose_project(Path(os.environ['M42_LEGACY']))
        check('legacy two-Bayan topology retained',ev("g.nodes.length===18&&g.links.length===21&&g.links.every(l=>l.o==='out')"))
        ignition()
        check('legacy private bank ready',ev("g.nodes.filter(isRegister).every(n=>rack.get(n.id).current)"))
    check('no runtime exceptions',not errors)

try: prototype()
finally: finish()
