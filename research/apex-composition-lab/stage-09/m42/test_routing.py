"""Chromium routing QA. Run from Stage 09: python3 m42/test_routing.py /tmp/routing-qa"""
import json
import os
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import click, download, errors, ev, finish, p, until, wait, choose_project

out = Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
report = {}
fixture = """(count=4)=>{
  const nodes=[Object.assign(node('osc','src'),{x:48,y:110}),
    Object.assign(node('out','dst'),{x:720,y:110}),
    Object.assign(node('constantRatio','obstacle'),{x:370,y:225}),
    Object.assign(node('pan','other'),{x:385,y:390})];
  const links=[link('src','dst','In')];
  for(let i=4;i<count;i++){
    const n=Object.assign(node('gain','g'+i),{x:65+((i-4)%8)*225,y:520+Math.floor((i-4)/8)*180});
    nodes.push(n);links.push(link(i===4?'src':'g'+(i-1),n.id,'In'));
  }
  if(count>4){links[0]=link('g'+(count-1),'dst','In');
    for(let i=7;i<count;i+=3)links.push(link(i<12?'src':'g'+(i-8),'g'+i,'Level'));
  }
  return graph('Routing test',nodes,links);
}"""
# The synthetic chain uses Audio only. Shared-source tests use the supplied geometry below.
fixture = fixture.replace("    for(let i=7;i<count;i+=3)links.push(link(i<12?'src':'g'+(i-8),'g'+i,'Level'));","")

def expect(name, value):
    print(name, bool(value),flush=True)
    report[name] = bool(value)
    assert value, name

def shot(name):
    p.screenshot(path=str(out/(name+'.png')))

def settings(key,value):
    click('#routingOptions431')
    p.select_option('[data-pref431="'+key+'"]',value)
    click('#routingOptions431')

def node_drag(id,dx,dy):
    title=p.locator(f'[data-node="{id}"] .title').bounding_box()
    x=title['x']+40;y=title['y']+12
    p.mouse.move(x,y);p.mouse.down()
    p.mouse.move(x+dx,y+dy,steps=9)
    wait(60)
    return lambda: (p.mouse.up(),wait(70))

def mid():
    return ev("""()=>{const l=routeState431().edges.values().next().value.dom.hit;
      const p=l.getPointAtLength(l.getTotalLength()*.45).matrixTransform(l.getScreenCTM());return [p.x,p.y];}""")

try:
    ev('window.makeRoutingFixture='+fixture)
    ev("replaceGraph(makeRoutingFixture());document.body.classList.add('full');ox=20;oy=18;zoom=1;transform()")
    until("!document.querySelector('#overview').checkVisibility()")
    if os.getenv('ROUTING_BASELINE'):
        shot('before')
    else:
        ev("()=>{window.routeCheck=()=>routeState431().edges.values().next().value;}")
        shot('adaptive')
        settings('style','technical');shot('technical')
        stable=ev('routingStats431.solves')
        p.mouse.move(*mid());p.mouse.click(*mid())
        p.mouse.wheel(0,-10);p.mouse.wheel(0,10)
        expect('selection, hover and zoom do not solve',ev('routingStats431.solves')==stable)
        x,y=mid()
        p.mouse.dblclick(x,y)
        expect('double click creates a waypoint',ev('routeRecord431(routeCheck().l).via?.length===1'))
        click('[data-route431="reset"]')
        x,y=mid()
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y-48,steps=7);p.mouse.up();wait(90)
        expect('drag creates exactly one waypoint and one undo entry',ev('routeRecord431(routeCheck().l).via?.length===1&&history9.length===4'))
        shot('waypoint')
        p.mouse.move(x,y-48);p.mouse.down();p.mouse.move(x+40,y-30,steps=7);p.keyboard.press('Escape');p.mouse.up()
        expect('Escape preserves the previous waypoint and history',ev('history9.length===4&&routeRecord431(routeCheck().l).via.length===1'))
        p.locator('[data-pin431="0"]').dblclick()
        expect('waypoint double click removes it',ev('!routeRecord431(routeCheck().l).via.length'))
        click('#undo')
        expect('undo restores the waypoint',ev('routeRecord431(routeCheck().l).via.length===1'))
        click('#redo');click('#undo')
        p.mouse.click(*mid())
        click('[data-route431="lock"]')
        before=ev('routeRecord431(routeCheck().l).lock.d')
        stable=ev('routingStats431.solves')
        node_drag('src',12,30)()
        expect('locked cable retains interior during movement',ev('routeCheck().route.d.includes(routeRecord431(routeCheck().l).lock.d.replace(/^M[^ ]+/, ""))') and ev('routingStats431.solves')==stable)
        shot('locked')
        click('#recalc431')
        expect('global recalc honors cable lock',ev('routeRecord431(routeCheck().l).lock.d')==before)
        p.mouse.click(*mid())
        click('[data-route431="recalculate"]')
        expect('individual recalc updates and keeps lock',ev('routeRecord431(routeCheck().l).lock.d')!=before)
        click('[data-route431="lock"]')
        settings('mode','release')
        stable=ev('routingStats431.solves')
        end=node_drag('obstacle',-10,-110)
        expect('On release never solves during drag',ev('routingStats431.solves')==stable)
        end()
        expect('On release solves after release',ev('routingStats431.solves')>stable)
        settings('mode','frozen')
        stable=ev('routingStats431.solves')
        node_drag('obstacle',12,-35)()
        expect('Frozen never solves during movement',ev('routingStats431.solves')==stable)
        shot('frozen')
        click('#recalc431')
        expect('explicit recalc returns to Frozen',ev('routing431().mode==="frozen"&&routingStats431.solves')>stable)
        click('#layoutLock431')
        pos=ev('[by("src").x,by("src").y]')
        node_drag('src',30,20)()
        expect('Layout Lock blocks dragging and recalculation',ev('[by("src").x,by("src").y]')==pos and p.is_disabled('#recalc431'))
        shot('layout-lock')
        saved=ev('JSON.stringify(g.links[0].visual)')
        click('#save');download('download',out/'Frozen-example.json')
        choose_project(out/'Frozen-example.json')
        expect('frozen geometry and layout lock save and reopen',ev('JSON.stringify(g.links[0].visual)')==saved and ev('routing431().layout'))
        ev("replaceGraph(makeRoutingFixture());document.body.classList.add('full');ox=20;oy=18;zoom=1;transform()")
        click('#noteStop');until('!!rack.get("src")?.gen&&peak(finalMeter)>1e-4')
        ev('window.originalRack431=rack.get("src").gen;window.originalKey431=rackKey')
        node_drag('src',10,35)()
        expect('moving cards preserves running voice and audio topology',ev('originalRack431===rack.get("src").gen&&originalKey431===rackKey&&peak(finalMeter)>1e-4'))
        click('#stop');until('!running&&!rack.size')
        ev("replaceGraph(makeRoutingFixture());document.body.classList.add('full');ox=20;oy=18;zoom=1;transform()")
        x,y=mid();p.mouse.dblclick(x,y)
        ev("()=>{const v=routeRecord431(routeCheck().l).via[0],n=by('obstacle');n.x=v[0]-65;n.y=v[1]-65;drawGraph()}")
        expect('obstructed waypoint suspends without being erased',ev('routeCheck().route.suspended&&routeRecord431(routeCheck().l).via.length===1'))
        ev("()=>{by('obstacle').y=255;drawGraph()}")
        expect('waypoint returns when the obstacle clears',ev('!routeCheck().route.suspended&&routeRecord431(routeCheck().l).via.length===1'))
        ev("()=>{const n=by('obstacle');n.x=500;n.y=135;drawGraph()}")
        node_drag('obstacle',75,0)()
        expect('placement suggestion is visible and opt-in',p.is_visible('#acceptRoutePlacement431'))
        shot('placement')
        click('#acceptRoutePlacement431')
        expect('explicit acceptance clears the suggestion',not p.is_visible('#acceptRoutePlacement431'))
        click('#routingOptions431');p.check('[data-pref431="magnet"]');click('#routingOptions431')
        ev("()=>{const n=by('obstacle');n.x=500;n.y=135;drawGraph()}")
        node_drag('obstacle',75,0)()
        expect('magnet adjusts overlapping placement without moving neighbors',ev('by("obstacle").x!==575&&by("dst").x===720'))
        ev("()=>{const n=by('obstacle');n.x=500;n.y=135;drawGraph()}")
        p.keyboard.down('Alt')
        node_drag('obstacle',75,0)()
        p.keyboard.up('Alt')
        expect('Alt bypasses magnetic placement',ev('Math.abs(by("obstacle").x-575)<1'))
        ev("replaceGraph(drive42());enterGroup('reeds')")
        expect('collapsed group opens its own valid routing scope',ev('room==="reeds"&&routeState431().edges.size>10'))
        ev("""()=>{const x=routeState431().edges.values().next().value;
          routeRecord431(x.l,true).via=[[x.s[0]+22,x.s[1]+24]];drawGraph();home();
          duplicate42(assembly('reeds'),true);
        }""")
        expect('connected duplication keeps independent group-local waypoints',ev("""()=>g.groups.length===2&&
          g.links.filter(l=>Object.values(l.visual?.routes||{}).some(v=>v.via?.length)).length===2"""))
        ev("duplicate42(assembly('reeds'),false)")
        expect('independent duplication keeps group-local geometry',ev("""()=>g.groups.length===3&&
          g.links.filter(l=>Object.values(l.visual?.routes||{}).some(v=>v.via?.length)).length===3"""))
        report['study']=ev("""data=>{
          const rows=[];
          for(const [scene,layout] of data.scenes.entries()){
            const rects=Object.entries(layout).map(([id,[x,y,w,h]])=>({id,l:x,r:x+w,t:y,b:y+h}));
            const byId=Object.fromEntries(rects.map(r=>[r.id,r]));
            for(const style of ['adaptive','technical']){
              const entries=[];
              for(const [a,b,sy,ey] of data.wires){
                const from=byId[a],to=byId[b];if(!from||!to)continue;
                const edge={s:[from.r,from.t+sy],e:[to.l,to.t+ey],from:a,to:b,source:a};
                const route=Router431.solve(edge,rects,entries,{style,stable:20});
                entries.push({...edge,route});
              }
              let cuts=0,buried=0,fallback=0,crossings=0,parallel=0,minAngle=90;
              for(const [i,x] of entries.entries()){
                const r=x.route;buried+=r.buried||0;fallback+=+(r.type==='fallback');
                cuts+=rects.filter(o=>o.id!==x.from&&o.id!==x.to&&
                  !Router431.inside(x.s,o)&&!Router431.inside(x.e,o)&&Router431.intersects(r.pts,o)).length;
                for(const y of entries.slice(i+1)){
                  const t=Router431.interaction(r,y.route,x.source===y.source);
                  crossings+=t.crosses.length;parallel+=t.parallel;
                  for(const c of t.crosses)minAngle=Math.min(minAngle,c.angle);
                }
              }
              rows.push({scene,style,edges:entries.length,cuts,buried,fallback,crossings,parallel,minAngle});
            }
          }
          return rows;
        }""",json.loads(here.joinpath('routing-fixtures.json').read_text()))
        report['gaps']=ev("""()=>['adaptive','technical'].flatMap(style=>[-2,-1,0,1,2,6,12,24].map(gap=>{
          const a={id:'a',l:0,r:168,t:0,b:125},b={id:'b',l:168+gap,r:336+gap,t:0,b:125};
          const edge={s:[b.r,60],e:[a.l,60],from:'b',to:'a',source:'b'};
          const route=Router431.solve(edge,[a,b],[],{style,stable:20});
          return {style,gap,type:route.type,cuts:[a,b].filter(r=>Router431.intersects(route.pts,r)).length};
        }))""")
        expect('eight reverse touching gaps in both styles',all(not x['cuts'] and x['type']!='fallback' for x in report['gaps']))
        report['scaling']=ev("""async()=>{
          const raf=()=>new Promise(requestAnimationFrame),rows=[];
          const delta=(a,b,k)=>b[k]-a[k], stat=xs=>{
            const s=xs.slice().sort((a,b)=>a-b);
            return {median:s[Math.floor(s.length/2)],p95:s[Math.ceil(s.length*.95)-1],max:s.at(-1)};
          };
          for(const count of [10,30,60,90,96]){
            replaceGraph(makeRoutingFixture(count));
            for(const mode of ['live','release','frozen']){
              routePrefs431({mode,suggest:false});
              const measurements=[],n=by('g4');
              for(let i=0;i<14;i++){
                const frame=await raf(), a={...routingStats431};
                n.x+=(i%2?-1:1)*18;n.y+=(i%2?-1:1)*31;
                updateRouting431({moved:n.id,preview:mode==='release'});
                const b={...routingStats431}, end=await raf();
                if(mode==='release')updateRouting431({moved:n.id});
                measurements.push({frame:end-frame,solve:delta(a,b,'solveMs'),geometry:delta(a,b,'geometryMs'),
                  evaluated:delta(a,b,'evaluated'),changed:delta(a,b,'changed'),searches:delta(a,b,'searches'),
                  solves:delta(a,b,'solves'),releaseSolves:mode==='release'?delta(b,routingStats431,'solves'):0});
              }
              const a=routingStats431.solves;for(let i=0;i<8;i++)await raf();
              rows.push({count,mode,links:g.links.length,idle:routingStats431.solves-a,cache:routeState431().edges.size,
                ...Object.fromEntries(Object.keys(measurements[0]).map(k=>[k,stat(measurements.map(x=>x[k]))]))});
            }
          }
          return rows;
        }""")
        expect('zero automatic solves during Frozen/On release drag and all idle windows',
          all(not x['idle'] and (x['mode']=='live' or not x['solves']['max']) for x in report['scaling']))
        cdp=p.context.new_cdp_session(p)
        cdp.send('HeapProfiler.collectGarbage')
        heap_before=cdp.send('Runtime.getHeapUsage')['usedSize']
        repeated=ev("""()=>{
          const edge=routeState431().edges.values().next().value;
          const n=by('g4'), before=n.y;
          for(let i=0;i<80;i++){
            n.y=before+(i%2?0:24);
            updateRouting431({moved:n.id});
          }
          return {cached:routeState431().edges.size,links:g.links.length,
            rendered:document.querySelectorAll('#lines .hit').length,history:history9.length,
            steady:routeState431().edges.has(edge.key)};
        }""")
        cdp.send('HeapProfiler.collectGarbage')
        report['repeated']={**repeated,'usedHeapBefore':heap_before,
          'usedHeapAfter':cdp.send('Runtime.getHeapUsage')['usedSize']}
        expect('repeated editing retains one cached SVG path per visible edge',
          repeated['steady'] and repeated['cached']==repeated['links']==repeated['rendered'])
        expect('no browser page errors',not errors)
finally:
    (out/'routing-qa.json').write_text(json.dumps(report,indent=2)+'\n')
    finish()
