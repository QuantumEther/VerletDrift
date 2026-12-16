"""Measure independent live insertion/removal and audio resource retirement."""
import os
from pathlib import Path
import sys
from threading import Event, Thread

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent))
os.environ.setdefault('APEX_ENTRY', str(root / 'index.html'))
from pilot import *

done = Event()
memory = []
def measure():
    while not done.wait(.2):
        try:
            memory.append(max(int(line.split()[1]) for path in Path('/proc').glob('[0-9]*/status')
                              for line in path.read_text().splitlines() if line.startswith('VmRSS:')))
        except (OSError, ValueError):
            continue
Thread(target=measure, daemon=True).start()
try:
    p.set_default_timeout(60000)
    start = time.monotonic()
    ignition()
    print('Cold startup including settle',round(time.monotonic()-start,2),'seconds',flush=True)
    gear2()
    outcome=ev("""async()=>{
      const base=[g.nodes.length,g.links.length,rack.size,currentBus,engineSession,rack.get('car'),reedSets.size];
      const removed=[];
      let active=0, retiring=0;
      for(let i=0;i<100;i++){
        if(!insertGraph(drive42('instrument')))throw Error('Instrument insertion failed');
        const group=assembly(selected);
        const registers=group.members.map(by).filter(n=>n.k==='reedSample');
        const targets=registers.map(n=>rack.get(n.id));
        if(targets.some(r=>!r?.current))throw Error('Expected sounding register');
        removed.push(...targets);
        await new Promise(requestAnimationFrame);
        const stacks=[...rack.values()].filter(r=>r.kind==='reedSample');
        active=Math.max(active,stacks.filter(r=>r.current).length);
        retiring=Math.max(retiring,stacks.reduce((n,r)=>n+r.voices.size-Number(!!r.current),0));
        remove();
        const now=[g.nodes.length,g.links.length,rack.size,currentBus,engineSession,rack.get('car'),reedSets.size];
        if(!now.every((x,i)=>base[i]===x))throw Error('Resources changed after removal '+i);
      }
      await new Promise(r=>setTimeout(r,450));
      return {stale:removed.filter(r=>r.voices.size).length,active,retiring,nodes:g.nodes.length,
        rackSize:rack.size,gear:vehicle.gear,peak:peak(finalMeter),banks:reedSets.size};
    }""")
    print(outcome,'largest sampled process MiB',round(max(memory,default=0)/1024))
    check('no retained removed voices and engine still runs',outcome['stale']==0 and outcome['gear']==2 and outcome['peak']>1e-5)
    click('#stop')
finally:
    done.set()
    finish()
