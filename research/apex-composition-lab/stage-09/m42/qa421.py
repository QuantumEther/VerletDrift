"""Deterministic M4.2.1 regression runner. Example: python3 m42/qa421.py --out ./qa"""
import argparse
import collections
import json
import os
from pathlib import Path
import subprocess
import sys
import platform

here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--extended',action='store_true',help='Also run full editor, cycles and sustained audio suites')
parser.add_argument('--baseline',action='store_true',help='Collect old catalogue counts from a supplied M4.2 APEX_ENTRY')
args=parser.parse_args()
outdir=args.out.resolve()
outdir.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *

results={}
def test(name,value):
    results[name]=bool(value)
    print(name,bool(value),flush=True)

def matrix():
    return ev("""baseline=>{
      const save={g,plan,selected,room,uid,change,warn};
      try {
        const rows=[];
        const variants=kinds.flatMap(k=>k==='map' ?
          [['map',{}],...['Ratio','Hz','RPM','cents','Slip ratio'].map(unit=>['map',{unit}])] : [[k,{}]]);
        const outputPorts=n=>n.k==='out'?[]:n.k==='octave'?['out','unfolded']:['out'];
        room=null; warn=()=>{};
        for(const [ak,ap] of variants) for(const [bk,bp] of variants){
          const a=node(ak,'probea',ap),b=node(bk,'probeb',bp);
          for(const o of outputPorts(a)) for(const i of Object.keys(ins(b))){
            g=graph('Fixture',[copy(a),copy(b)],[]);
            const row={source:ak,sourceUnit:ap.unit||null,out:o,destination:bk,destinationUnit:bp.unit||null,input:i};
            try{plan=compile(g)}catch(e){rows.push({...row,result:'fixture',detail:e.message});continue}
            if(baseline) {
              const offered=cls(plan.types.get(a.id))===cls(ins(b)[i]);
              change=fn=>{
                const prior=copy(g);
                try{fn();compile(g);return true}catch{g=prior;return false}
              };
              connect(a.id,b.id,i,o);
              rows.push({...row,offered,result:g.links.length===2?'adapter':g.links.length===1?'direct':'rejected'});
            } else {
              const result=candidate42(()=>wireCandidate42(a.id,b.id,i,o));
              if(result.kind==='adapter'){
                g=result.g;
                const m=g.nodes.find(n=>n.id!==a.id&&n.id!==b.id), cfg=m.p;
                if(g.links.length!==2||!g.links.some(l=>l.a===a.id&&l.o===o&&l.b===m.id&&l.i==='Value')||
                  !g.links.some(l=>l.a===m.id&&l.b===b.id&&l.i===i)||
                  mappedValue(cfg,cfg.min)!==cfg.lo||Math.abs(mappedValue(cfg,cfg.max)-cfg.hi)>1e-8||
                  Math.abs(mappedValue(cfg,(cfg.min+cfg.max)/2)-(cfg.lo+cfg.hi)/2)>1e-8)
                  throw Error('Invalid adapter '+JSON.stringify(row));
              }
              rows.push({...row,result:result.kind||(/explicit Map/.test(result.error)?'explicit':'rejected'),detail:result.error});
            }
          }
        }
        return rows;
      }finally{({g,plan,selected,room,uid,change,warn}=save);}
    }""",args.baseline)

try:
    rows=matrix()
    counts=collections.Counter(r['result'] for r in rows if not args.baseline or r.get('offered'))
    (outdir/'matrix.json').write_text(json.dumps(rows,indent=2))
    print('Matrix',dict(counts),flush=True)
    if not args.baseline:
        test('direct and adapted cases available',counts['direct']>0 and counts['adapter']>0)
        test('atomic compound success and undo/redo',ev("""()=>{
          const before=JSON.stringify(g), h=history9.length;
          addNode('coupling',{id:'rpm',port:'out'},'RPM');
          const after=JSON.stringify(g),ok=history9.length===h+1&&g.nodes.length===24;
          undo();const back=JSON.stringify(g)===before;undo(true);
          const forth=JSON.stringify(g)===after;undo();
          return ok&&back&&forth;
        }"""))
        test('150 failed compounds preserve name, history, redo, nodes and rack',ev("""()=>{
          g.name='Empty patch';
          const before=[snapshot(),history9.length,future.length,rack,currentBus];
          for(let i=0;i<150;i++){
            const item=candidate42(()=>insertCandidate42('coupling',{id:'rpm',port:'out'},'Pitch offset'));
            if(!item.error||applyCandidate42(item))return false;
          }
          return before.every((v,i)=>v===[snapshot(),history9.length,future.length,rack,currentBus][i]);
        }"""))
        test('invalid scalar-to-structured imports rejected',ev("""()=>{
          const targets=[['cabin','In'],['voice','Strike'],['firing','Enable'],['reedSample','Bank'],['foundation','Drive']];
          return targets.every(([k,i])=>{
            const d=graph('Bad',[node('map','m'),node(k,'v')],[link('m','v',i)]);
            try{compile(d);return false}catch(e){return e.message.includes('Map Range')}
          })
        }"""))
        test('capacity failure with room for node only',ev("""()=>{
          const old=g;
          try{
            g=graph('Capacity',[node('rpm','r'),...Array.from({length:94},(_,i)=>node('osc','x'+i))],[]);
            return /96 nodes/.test(candidate42(()=>insertCandidate42('gain',{id:'r',port:'out'},'Level')).error) && g.nodes.length===95;
          }finally{g=old;}
        }"""))
        ev("replaceGraph(drive42('drive'));focusNode('rpm')")
        loc=p.locator('.jack[data-id=rpm][data-port=out]')
        box=loc.bounding_box()
        target=ev("""()=>{const r=viewport.getBoundingClientRect();
          for(let y=r.top+12;y<r.bottom-12;y+=18)for(let x=r.left+12;x<r.right-12;x+=18)
            if(document.elementFromPoint(x,y)?.closest('#viewport')&&!document.elementFromPoint(x,y)?.closest('.node'))return [x,y];
        }""")
        p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        p.mouse.down();p.mouse.move(*target,steps=8);p.mouse.up()
        test('real drag menu suppresses invalid cents and shows direct RPM',p.locator('[data-choice="coupling-RPM"]').is_visible() and
             not p.locator('[data-choice="coupling-Pitch offset"]').count())
        click('[data-choice="coupling-RPM"]')
        test('one real gesture gives one history entry',ev('history9.length===1&&g.nodes.length===24'))
        p.keyboard.press('Control+z')
        test('keyboard undo restores full graph',ev('!history9.length&&future.length===1&&g.nodes.length===23'))
        ignition()
        test('running duplication shares declared incoming cables',ev("""()=>{
          const old=rack.get('low'),bus=currentBus;
          duplicate42(g.groups[0],true);
          const group=g.groups[1], socket=group.interface.find(x=>x.label==='Pitch');
          return srcOf(socket.n,socket.port).id==='fire'&&rack.get('low')===old&&currentBus===bus;
        }"""))
        click('#stop')
        test('explicit threshold creates two starts and never repeats while held',ev("""()=>{
          const d=graph('Events',[node('rate','rate'),node('edge','edge'),node('voice','sample',{sound:'Blip'}),node('out','final')],
            [link('rate','edge','Rate'),link('edge','sample','Strike'),link('sample','final','In')]);
          replaceGraph(d);play();
          let starts=0; const real=strike;
          strike=(n)=>{real(n);if(rack.get(n.id).voice)starts++;};
          try{
            let signal=0; const base=performance.now()+1000;
            plan.ops.set('rate',{step:()=>signal});
            for(const [t,x] of [[1000,0],[1040,4],[1080,4],[1120,4],[1160,0],[1200,-4],[1240,0],[1300,4],[1320,0],[1360,4]]) {
              signal=x;compute(base+t);
            }
            return starts===2;
          }finally{strike=real;stop();}
        }"""))
        ev("replaceGraph(drive42('drive'));zoom=.8;transform()")
        test('overview uses its recovery control',p.is_visible('#editView'))
        click('#editView')
        test('overview opens editable sockets',ev("zoom===1 && document.querySelectorAll('#nodes .jack').length>0"))
        for mode in ('six','drive','pair','third'):
            for w,h in ((1280,800),(1500,910),(1680,1180),(1920,1200)):
                p.set_viewport_size({'width':w,'height':h})
                ev('m=>replaceGraph(drive42(m))',mode)
                click('#layout')
                test(f'no overlapping nodes {mode} {w}x{h}',ev("""()=>{
                  const cards=all('#nodes .node').map(n=>n.getBoundingClientRect());
                  return cards.every((a,i)=>cards.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top));
                }"""))
finally:
    console=errors.copy()
    finish()

if not args.baseline:
    test('no page exceptions',not console)
    if args.extended:
        for script in ('m42/test.py','m42/cycles.py','cockpit_sustain.py'):
            env={**os.environ,'M3_PROOF':str(outdir/'sustained')}
            with (outdir/(Path(script).stem+'.log')).open('w') as log:
                code=subprocess.run([sys.executable,script],cwd=here.parent,env=env,stdout=log,stderr=subprocess.STDOUT).returncode
            test(script,code==0)
summary={'checks':results,'assertions':len(results),'matrix':dict(counts),'pageErrors':console,'python':platform.python_version()}
(outdir/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
(outdir/'QA.md').write_text('# M4.2.1 QA results\n\n'+str(dict(counts))+'\n\n'+
    '\n'.join(('- PASS ' if v else '- FAIL ')+k for k,v in results.items())+'\n')
if not all(results.values()):sys.exit(1)
