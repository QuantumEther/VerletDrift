"""Run once per entry with APEX_ENTRY and APEX_SCREEN_DIR. Screenshots are private."""
from tests import *
outdir=Path(os.environ['APEX_SCREEN_DIR'])
outdir.mkdir(exist_ok=True,parents=True)
p.set_default_timeout(20000)
def screen(name):
 wait(380)
 layout=ev("""()=>{
  const area=viewport.getBoundingClientRect();
  const cards=all('.node').map(n=>n.getBoundingClientRect());
  return {scroll:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight],canvas:[area.width,area.height],fit:cards.every(c=>c.left>=area.left&&c.right<=area.right&&c.top>=area.top&&c.bottom<=area.bottom),zoom}
 }""")
 print(name,layout)
 assert layout['fit'] and max(layout['scroll'])<=0
 p.screenshot(path=str(outdir/(name+'.png')))
 return layout
def drag(nid):
 el=p.locator('[data-node="'+nid+'"] .title')
 start=el.bounding_box()
 pos=ev("by('"+nid+"').x")
 x,y=start['x']+16,start['y']+12
 p.mouse.move(x,y);p.mouse.down()
 ev("""()=>{
 window.delays=[];
 window.dragObserver=e=>{
  const stamp=performance.now();requestAnimationFrame(()=>delays.push(performance.now()-stamp));
 };
 document.addEventListener('pointermove',dragObserver,true)
 }""")
 for i in range(32):
  p.mouse.move(x+(i+1)*1.5,y+math.sin(i/8)*10)
 p.mouse.up()
 wait(250)
 assert ev("by('"+nid+"').x")!=pos
 assert not ev('window.scrollY||window.scrollX')
 times=sorted(ev("()=>{document.removeEventListener('pointermove',dragObserver,true);return delays}"))
 assert len(times)==32
 return [times[16],times[30],times[-1]]

report={}
try:
 for w,h in [(1280,800),(1440,900),(1920,1080)]:
  p.set_viewport_size(dict(width=w,height=h));report[str(w)]=screen('Rast-'+str(w))
  if ev('!!document.getElementById("library")'):
   patch=ev('[g,selected,zoom]')
   click('#library')
   assert all(p.is_visible('#'+id) for id in ('masterPick','bankPick','recordPick'))
   assert ev('modal.getBoundingClientRect().bottom<=innerHeight')
   p.screenshot(path=str(outdir/('Library-'+str(w)+'.png')))
   click('#close')
   assert ev('[g,selected,zoom]')==patch
 p.set_viewport_size(dict(width=1440,height=900));wait(500)
 click('#go');wait(500);report['dragMs']=drag('c');click('#stop')
 open_factory('drive')
 report['drive']=screen('Drive-1440')
 if ev('!!recipes.live'):
  open_factory('live');click('#go');p.wait_for_function('vehicle.mode==="running"')
  p.keyboard.down('w')
  for w,h in [(1280,800),(1440,900),(1920,1080)]:
   p.set_viewport_size(dict(width=w,height=h));report['live'+str(w)]=screen('Live-'+str(w))
  p.set_viewport_size(dict(width=1440,height=900));wait(450)
  report['liveDragMs']=drag('tone')
  p.keyboard.up('w');click('#stop')
 assert not errors,errors
 print(report)
 (outdir/'metrics.json').write_text(json.dumps(report,indent=2))
finally:
 b.close();pw.stop()
