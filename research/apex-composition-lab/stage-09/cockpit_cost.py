"""Comparable retained JS heap and mutation cost with the vehicle parked."""
from pilot import *
from statistics import median
dev=p.context.new_cdp_session(p)
def measure():
    wait(450)
    dev.send('HeapProfiler.collectGarbage')
    return dev.send('Runtime.getHeapUsage') | ev("""()=>({nodes:g.nodes.length,links:g.links.length,rack:rack.size,
        sources:[...rack.values()].filter(r=>r.voice||r.gen).length,history:history9.length})""")

try:
    click('#mixToggle');click('[data-solo="car"]');click('#unsolo')
    readings={'start':measure()}
    for i in range(1,4):
        costs=ev("""async()=>{
           const times=[];
           for(let i=0;i<10;i++){
             const at=performance.now();
             if(!insertGraph(bayan()))throw Error('capacity');
             remove();times.push(performance.now()-at);
             await new Promise(requestAnimationFrame)
           }
           return times
        }""")
        readings[str(10*i)]=measure()|{'medianMs':round(median(costs),2)}
    print(readings)
    (proof/'cost.json').write_text(json.dumps(readings,indent=2)+'\n')
    assert readings['30']['sources']==0 and readings['30']['nodes']==2
finally:finish()
