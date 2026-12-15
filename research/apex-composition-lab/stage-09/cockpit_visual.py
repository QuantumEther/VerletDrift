"""Responsive launch, editor controls, menu, inside view and layout receipts."""
from pilot import *

screens=[]
def verify(w,screen):
    wait(230)
    stats=ev("""()=>{
      const viewport=document.getElementById('viewport').getBoundingClientRect();
      const bounds=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5};
      const controls=['home','presets','library','go','brake','clutch','gears','d-demand','expand','add'];
      const rects=controls.map(k=>document.getElementById(k).getBoundingClientRect());
      const overlap=rects.some((r,i)=>rects.slice(i+1).some(s=>s.left<r.right&&s.right>r.left&&s.top<r.bottom&&s.bottom>r.top));
      return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
       clipped:controls.filter(k=>!bounds(document.getElementById(k))),overlap,
       fit:!$('overview').hidden ? (all('[data-focus]').length===visibleNodes().length&&$('overview').scrollWidth<=$('overview').clientWidth) : all('.node').every(n=>{const r=n.getBoundingClientRect();return r.left>viewport.left-1&&r.top>viewport.top-1&&r.right<viewport.right+1&&r.bottom<viewport.bottom+1}),
       zoom,graphHeight:viewport.height};
    }""")
    print(screen,stats)
    screens.append(dict(state=screen,**stats))
    p.screenshot(path=str(proof/f'{w}-{screen}.png'))
    assert not stats['clipped'] and not stats['overlap'] and stats['overflow']==0 and stats['fit']
try:
    for w,h in [(1280,800),(1440,900),(1920,1080)]:
        p.set_viewport_size(dict(width=w,height=h));p.reload();wait(300)
        verify(w,'home')
        click('#expand');verify(w,'expanded');click('#home')
        click('#presets');verify(w,'instruments')
        click('[data-choice=bayan]')
        p.dblclick('.instrument .title');until('!!room')
        verify(w,'inside')
        click('#home');click('#home')
        add('pitch');add('pan')
        click('#expand')
        verify(w,'full-patch')
        click('#home');click('#fold')
        check('collapsible',p.is_visible('#go') and not p.is_visible('#viewport'))
        click('#fold');click('#stop')
    (proof/'layout.json').write_text(json.dumps(screens,indent=2)+'\n')
finally:finish()
