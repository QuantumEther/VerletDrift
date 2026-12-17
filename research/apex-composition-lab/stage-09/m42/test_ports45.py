import os,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *
p.set_default_timeout(6000)
ev("""()=>{
  const N=(k,id,p,x,y)=>Object.assign(node(k,id,p),{x,y});
  const nodes=[N('constantHz','hz',{hz:880},0,50),N('octave','oct',{},220,50),
    N('map','mapper',{min:200,max:300,lo:0,hi:1,unit:'Ratio'},460,50),N('gain','gain',{},700,50)];
  replaceGraph(graph('Two distinct ports',nodes,[link('hz','oct','Pitch'),link('oct','mapper','Value','unfolded'),link('mapper','gain','Level')]));
}""")
click('#expand')
click('[data-node="mapper"] .title')
check('unfolded reads high and its jack alone is used',ev("""()=>['880 Hz','Saturated high',1].every((v,i)=>v===[$('mapInput').textContent,$('mapClamp').textContent,value42('mapper')][i])&&
    !document.querySelector('[data-id=oct][data-port=out]').classList.contains('used')"""))
def point(s):
    v=p.locator(s).bounding_box();return v['x']+v['width']/2,v['y']+v['height']/2
x,y=point('[data-id=oct][data-port=out]')
a,b=point('[data-id=mapper][data-port=Value]')
p.mouse.move(x,y);p.mouse.down();p.mouse.move(a,b,steps=9);p.mouse.up()
check('folded reads 220 and map outputs .2',ev("""()=>['220 Hz','Within range',.2].every((v,i)=>v===[$('mapInput').textContent,$('mapClamp').textContent,value42('mapper')][i])"""))
click('#undo')
check('Undo restores Unfolded',ev("sourcePort(inputLink42('mapper','Value'))==='unfolded'"))
click('#redo')
check('Redo restores Folded',ev("sourcePort(inputLink42('mapper','Value'))==='out'"))
path=Path(sys.argv[1])/'ports.json'
click('#save');download('download',path);choose_project(path)
check('reopen retains output identity',ev("sourcePort(inputLink42('mapper','Value'))==='out'&&value42('mapper')===.2"))
finish()
