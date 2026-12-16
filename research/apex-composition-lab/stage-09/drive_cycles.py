"""Cold ignition, extended operation and 100 actual ElectroBayan insert/removes."""
from pilot import *
from threading import Thread, Event
done=Event()
rss=[]
def samples():
    while not done.wait(.15):
        try:
            rss.append(max(int(line.split()[1]) for path in Path('/proc').glob('[0-9]*/status')
                           for line in path.read_text().splitlines() if line.startswith('VmRSS:')))
        except (OSError,ValueError):pass
Thread(target=samples,daemon=True).start()
try:
    p.select_option('#extended','on')
    start=time.monotonic()
    ignition()
    cold=time.monotonic()-start-.35
    p.locator('#d-demand').press('End')
    until('vehicle.rpm>9100')
    if ev('!!drivePack'):until('engineFrame.audio.actual?.dgChoice==="G"')
    check('extended', ev("values.get('rpm')>9000 && values.get('resolver').extension.hz>1100"))
    wait(450)
    p.locator('#d-demand').press('Home')
    until('vehicle.rpm<1300')
    gear2()
    if os.getenv('M41_SIBLINGS') == '1':ev('window.testRoadSibling=true')
    data=ev("""async ()=>{
      const baseline=[g.nodes.length,g.links.length,rack.size,engineSession,currentBus,rack.get('car')];
      const stale=[];
      let max=0;
      for(let i=0;i<100;i++){
        const inserted=window.testRoadSibling ? change(()=>{selected=addRoadSibling(first('coupling')).sibling.id})
          : insertGraph(reedProject());
        if(!inserted)throw Error('Insertion');
        const instance=assembly(selected);
        for(const id of instance.members)if(isRegister(by(id)))stale.push(rack.get(id));
        await new Promise(requestAnimationFrame);
        remove();
        if(![g.nodes.length,g.links.length,rack.size,engineSession,currentBus,rack.get('car')].every((x,k)=>x===baseline[k]))
          throw Error('Ownership '+i);
        const count=g.nodes.filter(isRegister).reduce((n,a)=>n+rack.get(a.id).voices.size,0);
        max=Math.max(max,count);
      }
      await new Promise(resolve=>setTimeout(resolve,500));
      return {max,stale:stale.filter(r=>r.voices.size).length,gear:vehicle.gear,nodes:g.nodes.length,
        output:peak(finalMeter), engine:peak(rack.get('car').meter)};
    }""")
    print('cycles',data,'cold',cold,'largest sampled process MiB',max(rss)/1024)
    assert data['stale']==0 and data['gear']==2 and data['engine']>1e-6
    click('#stop')
finally:
    done.set()
    finish()
