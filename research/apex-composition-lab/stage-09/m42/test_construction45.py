"""Build and wire instruments with ordinary visible controls in Chromium."""
import os,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
p.set_default_timeout(6000)
def add_node(kind):
    click('#add');click('[data-choice="'+kind+'-"]')
    return ev('selected')
def connect(source,target,inlet,output='out',keyboard=False):
    a=p.locator(f'.jack[data-id="{source}"][data-port="{output}"]')
    b=p.locator(f'.jack[data-id="{target}"][data-port="{inlet}"]')
    click('#fit')
    if keyboard:
        if p.is_visible('#overview'): p.select_option('#findNode',source)
        a.press('Enter');b.press('Enter')
    else:
        def point(loc):
            el=loc.bounding_box()
            assert el
            return (el['x']+el['width']/2,el['y']+el['height']/2)
        x,y=point(a);xx,yy=point(b)
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(xx,yy,steps=10);p.mouse.up()
    assert ev('([a,b,i,o])=>{const l=inputLink42(b,i);return l?.a===a&&sourcePort(l)===o}',[source,target,inlet,output]),(source,target,inlet,ev("pending"),p.locator("#guidance").inner_text())
def canvas():
    if not ev("document.body.classList.contains('full')"): click('#expand')
try:
    for size,keyboard in [((1280,800),False),((1440,900),False),((1440,900),True)]:
        p.set_viewport_size(dict(width=size[0],height=size[1]))
        new_empty();canvas()
        ids=[add_node(kind) for kind in ['keys','scale','voice','filter','out']]
        click('#layout')
        for a,b,port in zip(ids,ids[1:],['Degree','Pitch','In','In']):
            connect(a,b,port,keyboard=keyboard)
        check('primitive wiring '+str((size,keyboard)),ev('g.links.length===4'))
        p.screenshot(path=str(out/('primitives-'+str(size[0])+('-keyboard' if keyboard else '')+'.png')))
    new_empty();canvas()
    tone,fold,low,high,mix,output=[add_node(kind) for kind in ['constantHz','octave','reedSample','reedSample','mix','out']]
    for a,b,port,o in [(tone,fold,'Pitch','out'),(fold,low,'Pitch','out'),(fold,high,'Pitch','unfolded'),
                      (low,mix,'A','out'),(high,mix,'B','out'),(mix,output,'In','out')]:
        connect(a,b,port,o,keyboard=True)
    third,offset,mixer=[add_node(kind) for kind in ['reedSample','transpose','mix']]
    for a,b,port in [(tone,offset,'Pitch'),(offset,third,'Pitch'),(mix,mixer,'A'),(third,mixer,'B'),(mixer,output,'In')]:
        connect(a,b,port,keyboard=True)
    click('#fit')
    if p.is_visible('#overview'): p.select_option('#findNode',fold)
    p.locator(f'.node[data-node="{fold}"] .title').click()
    for id in [low,high,mix,offset,third,mixer]:
        p.locator(f'.node[data-node="{id}"] .title').click(modifiers=['Shift'])
    check("selected connected members",ev("selection.size===7"))
    click('#group');p.fill('#instrumentName','Three registers');click('#make')
    check('one three-register instrument',ev("g.groups.length===1&&g.groups[0].members.filter(id=>by(id).k==='reedSample').length===3"))
    if not p.is_visible('#copyGroup42'):
        click('[data-group42]')
    click("#interface42")
    p.select_option("#bindTarget42",label="Input · "+ev("graphTitle(by("+json.dumps(third)+"))")+" · Gain · "+third)
    p.fill("#bindLabel42","Third register gain");click("#publish42");click("#close")
    click('#copyGroup42')
    check('independent grouping with shared pitch',ev("g.groups.length===2&&new Set(g.groups.flatMap(a=>a.members)).size===14"))
    click('#noteStop');until('rack.size>0&&peak(finalMeter)>1e-5')
    p.screenshot(path=str(out/'three-registers.png'))
finally:finish()
