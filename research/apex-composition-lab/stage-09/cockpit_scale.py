"""Measure effective text size and exercise navigation at matched graph sizes."""
from pilot import *
before=os.getenv('BASELINE')=='1'
rows=[]
try:
    for count in [2,10,25,50,90]:
        project=ev("""count=>{
          replaceGraph(directProject());
          if(count>2){
            for(let i=0;i<(count-5)/5;i++)if(!insertGraph(bayan()))throw Error("insert");
            insertGraph(graph('Oscillator',[node('osc','tone'),node('gain','level'),node('out','master')],[link('tone','level','In'),link('level','master','In')]));
          }
          stop();setTray('');
          return copy(pack())
        }""",count)
        for w,h in [(1280,800),(1440,900),(1920,1080),(2560,1600)]:
            p.set_viewport_size(dict(width=w,height=h))
            ev('o=>loadPatch(o)',project)
            click('#fit');wait(100)
            stats=ev("""()=>{
              const map=$('overview')&&!$('overview').hidden;
              const titles=all(map?'[data-focus] span':'.node .title');
              return {w:innerWidth,h:innerHeight,nodes:g.nodes.length,links:g.links.length,
                title:Math.min(...titles.map(el=>parseFloat(getComputedStyle(el).fontSize)*(map?1:zoom))),
                cards:titles.length,complete:titles.length===visibleNodes().length,
                overflow:document.documentElement.scrollWidth-innerWidth,mode:map?'overview':'wiring',zoom};
            }""")
            assert stats['nodes']==count and stats['complete'] and stats['overflow']==0
            p.screenshot(path=str(proof/f'fit-{count}-{w}.png'))
            if not before:
                assert stats['title']>=10.9
                if count>2:
                    last=ev('g.groups.at(-1).id')
                    select_node(last)
                    stats['focused']=ev('zoom*13')
                    p.fill('#instanceName','Lower manual')
                    p.press('#instanceName','Enter')
                    click('#enterGroup')
                    assert ev("!!room&&assembly(room).name==='Lower manual'")
                    field('level',.41)
                    click('#home')
                    assert ev("by(assembly(selected).members[0]).p.level===.41")
                    click('#fit')
                    select_node('car')
                    assert ev("selected==='car'")
                else:stats['focused']=stats['title']
            rows.append(stats)
            print(stats,flush=True)
    (proof/'scale.json').write_text(json.dumps(rows,indent=2)+'\n')
finally:finish()
