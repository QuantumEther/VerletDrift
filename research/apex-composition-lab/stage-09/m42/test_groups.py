"""Run python3 m42/test_groups.py /tmp/group-qa with Playwright and Chromium."""
import os,sys,json
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *
outdir=Path(sys.argv[1])
outdir.mkdir(parents=True,exist_ok=True)
results={}
p.set_default_timeout(5000)

def check44(name,condition):
    print(name,condition,flush=True)
    results[name]=bool(condition)
    assert condition,name

def shot(name):
    wait(260)
    p.screenshot(path=str(outdir/(name+'.png')))

def move(selector,x,y):
    el=p.locator(selector).first.bounding_box()
    left,top=el['x']+el['width']*.28,el['y']+el['height']*.5
    p.mouse.move(left,top);p.mouse.down()
    p.mouse.move(left+x,top+y,steps=6);p.mouse.up();wait(100)

def choose_mode(mode):
    click('#routingOptions431');p.select_option('[data-pref431="mode"]',mode);click('#routingOptions431')

def run():
    click('#expand')
    ev("focusNode('reeds')")
    if os.getenv('GROUP_BASELINE'):
        click('#enterGroup')
        ev('focusNode("primary")')
        shot('before')
        return
    ev("""()=>{window.calls44={compile:0,rack:0};
      const c=compile,r=syncRack;
      compile=(...a)=>{calls44.compile++;return c(...a)};
      syncRack=(...a)=>{calls44.rack++;return r(...a)};
    }""")
    shot('collapsed')
    original=ev('snapshot()')
    click('.instrument [data-toggle44]')
    shot('inline')
    check44('real publication targets',ev("""()=>assembly('reeds').interface.map(p=>[p.label,p.n,p.port,affected42(assembly('reeds'),p).length])""")==[
      ['Pitch','transpose','Pitch',1],['Transpose','transpose','Interval',0],['Expression','primary','A',1],['Level','primary','B',0],['Mix','seat','out',1]])
    check44('outer cables avoid expanded group',ev("""()=>{const r=routeState431().cards.get('reeds');
      return [...routeState431().edges.values()].every(x=>!Router431.intersects(x.route.pts,r))}"""))
    click('[data-side44="reeds/in"]')
    shot('inputs')
    for pid,target in [(1,'transpose'),(3,'primary'),(5,'seat')]:
        if pid==5:click('[data-side44="reeds/out"]')
        click(f'.portal44 [data-trace44="reeds/p{pid}"]')
        check44('trace '+target,p.is_visible(f'[data-reveal44="{target}"]'))
        shot('trace'+str(pid))
        if pid==3:
            check44('expression fan-out',p.is_visible('[data-reveal44="highgain"]') and not p.is_visible('[data-reveal44="transpose"]'))
        click('[data-end44]')
    click('#nav44 [data-toggle44]')
    check44('collapse restores snapshot',original==ev('snapshot()'))
    p.dblclick('.instrument .title',position={'x':40,'y':14})
    check44('dedicated interface',ev('room==="reeds"&&document.querySelectorAll(".portal44").length===2'))
    check44('visual changes skip compile and rack',ev('!calls44.compile&&!calls44.rack'))
    ev("focusNode('primary')");shot('after')
    for direction in ['in','out']:
        click(f'[data-side44="reeds/{direction}"]')
        move(f'[data-side="{direction}"] .title',18,20)
    check44('both interface cards moved',ev('!!assembly(room).panels44?.in&&!!assembly(room).panels44?.out'))
    coords=ev("JSON.stringify(assembly(room).panels44)")
    ev("focusNode('primary')")
    move('[data-node="primary"] .title',12,-15)
    point=ev("""()=>{const hit=[...routeState431().edges.values()].find(x=>x.l.a==='primary').dom.hit;
      const p=hit.getPointAtLength(hit.getTotalLength()*.25).matrixTransform(hit.getScreenCTM());return [p.x,p.y]}""")
    p.mouse.move(*point);p.mouse.down();p.mouse.move(point[0]+16,point[1]+35,steps=6);p.mouse.up()
    check44('local waypoint',ev('!!wireSel&&routeRecord431(wireSel).via?.length===1'))
    click('[data-route431="lock"]');shot('waypoint')
    click('#back');click('.instrument [data-toggle44]')
    check44('same local layout inline',ev('JSON.stringify(assembly("reeds").panels44)')==coords and ev('[...routeState431("reeds").edges.values()].some(x=>x.visual.lock&&x.via.length)'))
    ev("focusNode('primary')")
    field('gain',.48)
    check44('inline trim',ev("by('primary').p.gain===.48"))
    move('[data-node="primary"] .title',11,10)
    pos=ev("by('primary').x")
    click('#fit')
    click('[data-add44="reeds"]');click('[data-choice="constantRatio-"]')
    added=ev('selected')
    check44('explicit inline ownership',ev('assembly("reeds").members.includes(selected)'))
    p.locator(f'.jack[data-id="{added}"][data-port="out"]').press('Enter')
    p.locator('.sheet44 .jack[data-id="primary"][data-port="B"]').press('Enter')
    check44('internal cable',ev('inputLink42("primary","B")?.a')==added)
    click('#undo');check44('undo connection',ev('!inputLink42("primary","B")'))
    click('#redo');check44('redo connection',ev('inputLink42("primary","B")?.a')==added)
    click('#fit');click('[data-enter44]')
    check44('dedicated reflects inline edit',ev('by("primary").x')==pos and ev('by("primary").p.gain===.48'))
    click('#back')
    choose_mode('frozen');click('#layoutLock431');shot('frozen')
    click('#save');download('download',outdir/'Frozen-group.json')
    choose_project(outdir/'Frozen-group.json')
    check44('reopen frozen locked inline group',ev('open44.has("reeds")&&routing431().layout&&routing431().mode==="frozen"&&g.links.some(l=>l.visual?.routes?.reeds?.lock)'))
    click('#layoutLock431')
    ev("replaceGraph(drive42('shared'));focusNode('reeds')")
    click('.instrument [data-toggle44="reeds"]')
    ev("focusNode('reedsroad')")
    click('.instrument [data-toggle44="reedsroad"]');click('#fit');shot('two')
    check44('two scopes',ev('scenes44.size===3&&document.querySelectorAll(".portal44").length===4'))
    click('[data-enter44="reeds"]');click('#back')
    check44('return retains both groups',ev('open44.size===2&&!room'))
    ev("focusNode('primary')");field('gain',.54)
    check44('independent trim and shared expression',ev('by("primaryroad").p.gain!==.54&&srcOf("primary","A")===srcOf("primaryroad","A")'))
    ev('replaceGraph(drive42());focusNode("reeds")')
    cdp=p.context.new_cdp_session(p)
    def memory():
        cdp.send('HeapProfiler.collectGarbage')
        return cdp.send('Runtime.getHeapUsage')['usedSize']
    results['beforeHeap']=memory()
    results['benchmark']=ev((here/'groups_bench.js').read_text())
    results['afterHeap']=memory()
    check44('100 round trips',results['benchmark']['stable'])
    check44('no browser exceptions',not errors)
try:run()
finally:
    (outdir/'groups-qa.json').write_text(json.dumps(results,indent=2)+'\n')
    finish()
