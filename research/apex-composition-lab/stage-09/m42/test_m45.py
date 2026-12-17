"""M4.5 forward browser checks. Set M45_EVIDENCE to the extracted handoff."""
import json
import os
from pathlib import Path
import sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *

dest=Path(sys.argv[1])
dest.mkdir(parents=True,exist_ok=True)
results={}
p.set_default_timeout(6000)
def verify(key,condition):
    results[key]=bool(condition)
    check(key,condition)
def shot(name):
    p.screenshot(path=str(dest/(name+'.png')))
def trace(id,port):
    click('#inside [data-trace44="'+id+'/'+port+'"]')
    shot('trace-'+port)
    click('[data-end44]')

def main():
    if os.getenv('M45_OLD'):
        results['latency']=ev(open(here/'timings45.js').read(),{'old':True})
        return
    results['logic']=ev("""()=>{
      const outcome={};
      const use=G=>replaceGraph(G);
      const nodes=[node('constantRatio','input',{value:.5}),node('map','mapper',{min:0,max:1,lo:200,hi:400,unit:'Hz'}),
        ...['transpose','reedSample','osc'].map(k=>node(k,k.toLowerCase(),{hz:220}))];
      use(graph('Bypass',nodes,[link('input','mapper','Value'),...nodes.slice(2).map(n=>link('mapper',n.id,'Pitch'))]));
      const read=()=>nodes.slice(2).map(n=>value42(n.id)??null);
      outcome.processed=read();
      change(()=>by('mapper').p.bypass=true);outcome.bypassed=read();
      undo();outcome.undo=read();
      use(drive42('offset'));
      by('rpm').p.test=3000;by('opening').p.test=.1;vehicle.mode='running';
      outcome.controls=[0,100,200].map(speed=>{by('speed').p.test=speed;compute();return [value42('transpose'),value42('fire'),value42('pressure')]});
      vehicle.mode='off';compute();outcome.gated=value42('low')==null;
      outcome.slip=[-.5,0,.5,-1,1].map(slip=>{
        const src=node('slipTest','slip',{slip}), abs=node('absoluteSlip','abs'), map=node('map','mapped',{lo:0,hi:1,unit:'Ratio'});
        const mul=node('ratioProduct','output',{gain:.4});
        use(graph('Magnitude', [src,abs,map,mul],[link('slip','abs','Input'),link('abs','mapped','Value'),link('mapped','output','A')]));
        fitMapInput(map,abs);compute();return [map.p.min,map.p.max,value42('output')];
      });
      outcome.serial=['invalid',undefined,2,7,1e99].map(serial=>{
        const G=drive42(),a=G.groups[0];a.portSerial=serial;
        const id=addPublish42(a,'in','fineleft','Interval','Test');
        compile(G);return id;
      });
      use(drive42());
      try {removeNodes(['transpose']);outcome.refused=false;}catch{outcome.refused=!!by('transpose');}
      const chain=[node('constantHz','hz'),node('octave','oct')], links=[link('hz','oct','Pitch')];
      chain.push(node('noteMode','testnote'));links.push(link('oct','testnote','Pitch','unfolded'));
      use(graph('state',chain,links));
      let state=plan.ops.get('testnote');
      change(()=>g.links.reverse());outcome.reorder=state===plan.ops.get('testnote');
      change(()=>g.nodes.push(node('constantRatio','unrelated')));
      outcome.add=state===plan.ops.get('testnote');
      undo();outcome.stateUndo=state===plan.ops.get('testnote');
      undo(true);outcome.stateRedo=state===plan.ops.get('testnote');
      change(()=>g.links.find(l=>l.b==='testnote').o='out');outcome.sourcePortReset=state!==plan.ops.get('testnote');
      use(drive42());return outcome;
    }""")
    q=results['logic']
    verify('bypass and undo',q['processed']==q['undo']==[300]*3 and q['bypassed']==[220]*3)
    verify('absolute slip range',q['slip']==[[0,1,.2],[0,1,0],[0,1,.2],[0,1,.4],[0,1,.4]])
    verify('serial and removal preflight',q['serial']==['p6','p6','p6','p8','p6'] and q['refused'])
    verify('state preservation and port invalidation',all(q[k] for k in ['reorder','add','stateUndo','stateRedo','sourcePortReset']))
    verify('numeric road targets and closed gate',q['gated'] and all(abs(x[0]-target)<.015 and x[1]==400 and abs(x[2]-.48033)<.00001
           for x,target in zip(q['controls'],[400,489.62,599.32])))
    ev("replaceGraph(drive42())")
    click('[data-group42="reeds"]')
    p.fill('#instanceName','RPM Bayan');p.press('#instanceName','Tab')
    click('#presets');click('[data-choice="drive45"]')
    verify('visible driving menu added a second group',ev('g.groups.length===2'))
    group=ev('g.groups[1].id')
    click(f'[data-group42="{group}"]')
    p.fill('#instanceName','Road Bayan');p.press('#instanceName','Tab')
    click('#new');click('[data-choice="control"]')
    p.select_option('#publishedTarget',group+'/p2')
    p.select_option('#publishedSource','speed')
    shot('guided-map')
    click('#applyPublished')
    verify('editable speed mapping connected by UI',ev("""()=>{const t=g.groups[1].interface.find(p=>p.id==='p2');
      const map=srcOf(t.n,t.port);
      return map?.k==='map'&&map.p.lo===0&&map.p.hi===700&&map.p.max===200&&srcOf(map.id,'Value').k==='speed'}"""))
    click(f'[data-group42="{group}"]')
    click('#inside [data-toggle44]')
    click(f'[data-side44="{group}/in"]')
    shot('group-input')
    click(f'.portal44 [data-trace44="{group}/p3"]')
    shot('gain-trace');click('[data-end44]')
    primary=ev("g.groups[1].interface.find(p=>p.id==='p4').n")
    click(f'[data-group42="{group}"]');click('#enterGroup')
    ev("focusNode("+json.dumps(primary)+")")
    field('b',.5)
    verify('shared expression and independent level',ev("""()=>{const t=g.groups[1].interface.find(p=>p.id==='p4');
      return by(t.n).p.b===.5&&by('primary').p.b===1&&srcOf(t.n,'A')===by('pressure')&&srcOf('transpose','Interval')==null
        &&srcOf(g.groups[1].interface.find(p=>p.id==='p1').n,'Pitch')===by('fire')}"""))
    click('#back')
    click('#go');until("vehicle.mode==='running'",timeout=60000)
    until("g.nodes.filter(n=>n.k==='reedSample'&&rack.get(n.id)?.current).length>=4",timeout=20000)
    click(f'[data-group42="{group}"]')
    demand=p.locator('#d-demand')
    demand.press('Home')
    for count in (0,10,20):
        if count:
            for _ in range(10):demand.press('ArrowRight')
        wait(350)
        verify('live inspector agrees with portal at '+str(count),ev("""key=>{
          const el=document.querySelector('[data-reading45="'+key+'/p3"]');
          const row=scenes44.get(key)?.rows.find(x=>x.p.id==='p3');
          return !!row&&!!el&&row.value.textContent===el.textContent;
        }""",group))
    click('#stop');click('#save');download('download',dest/'Two-Bayans.json')
    choose_project(dest/'Two-Bayans.json')
    verify('reopen names and shared controller',ev("g.groups.map(a=>a.name).join('|')==='RPM Bayan|Road Bayan'&&g.links.filter(l=>l.a==='pressure').length===2"))
    if os.getenv('M45_EVIDENCE'):
        handoff=Path(os.environ['M45_EVIDENCE'])
        fixtures={}
        for pattern in ['O/EXAMPLE-PROJECTS/*.json','T/projects/*.json','I/Independent-EXAMPLE-PROJECTS/*.json']:
            for path in handoff.glob(pattern):
                obj=json.loads(path.read_text())
                if 'graph' in obj:fixtures[path.name]=obj['graph']
        results['rules']=ev((here/'matrix45.js').read_text(),fixtures)
        verify('52 fixtures and 1845 rules',results['rules']['stats']=={'direct':300,'adapter':118,'explicit':472,'incompatible':955}
               and len(results['rules']['ok'])==52 and results['rules']['exceptions']==1)
    results['latency']=ev((here/'timings45.js').read_text(),{'old':False})
try:
    main()
finally:
    (dest/'m45.json').write_text(json.dumps(results,indent=2,allow_nan=False)+'\n')
    finish()
