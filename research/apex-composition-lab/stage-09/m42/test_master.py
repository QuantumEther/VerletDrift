"""Visible Chromium regression with a local master. No recordings are distributed."""
import os
from pathlib import Path
import sys
import tempfile

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
os.environ.setdefault('APEX_ENTRY',str(root/'index.html'))
from pilot import *

folder=Path(os.environ['APEX_MASTER']).resolve()
screens=os.environ.get('MASTER_SCREENS')
p.set_default_timeout(45000)

def example(name):
    if p.is_visible('#close'): click('#close')
    click('#open');click('[data-choice="examples"]');click(f'[data-choice="m42-{name}"]');click('#replace')

def load():
    click('#library')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(folder,timeout=45000)
    until('!libraryTask&&master43.engine',timeout=140000)

def play_recorded():
    if p.is_visible('#startMaster43'):click('#startMaster43')
    else:click('#go')
    until("vehicle.mode==='running'||document.querySelector('dialog').open",timeout=60000)
    if p.is_visible('#modal'):print(p.locator('#dialogbody').inner_text())
    until("vehicle.mode==='running'&&backend==='D/G R4'&&engineFrame.audio.actual?.dgChoice==='D'",timeout=25000)
    until("peak(rack.get('car').meter)>1e-5")

def voices(total):
    wait(700)
    info=ev("""()=>masterReedNodes43().map(n=>{
      const role=hand43(effectiveSource43(n)), r=rack.get(n.id);
      const a=sample42(n).find(a=>a===r?.current?.a);
      return [role, !!a && master43.banks[role]?.id===effectiveSource43(n).p.collection, peak(r?.meter)];
    })""")
    print('recorded voice taps',info,flush=True)
    check('expected buffers and nonzero separate taps',len(info)==total and all(x[1] and x[2]>1e-5 for x in info))

try:
    example('shared')
    load()
    check('one assignment edit',ev("history9.length===2&&master43.pack.anchors.length===87&&master43.pack.tables.length===33"))
    check('effective consumers in Library',p.locator('.master43').inner_text().count('2/2 assigned')==2)
    if screens:p.screenshot(path=str(Path(screens)/'master.png'))
    click('#close')
    click('#undo')
    check('undo restores the generated drive',ev("choiceSource().kind==='fixture'&&masterReedNodes43().every(n=>n.p.collection==='generated')"))
    click('#redo')
    play_recorded()
    voices(4)
    if screens:p.screenshot(path=str(Path(screens)/'recorded.png'))
    p.locator('#d-demand').press('End')
    until("vehicle.rpm>4000&&engineFrame.audio.actual?.dgChoice==='G'",timeout=30000)
    p.locator('#d-demand').press('Home')
    until("vehicle.rpm<3700&&engineFrame.audio.actual?.dgChoice==='D'",timeout=20000)
    check('live D/G crossover and return',ev("peak(rack.get('car').meter)>1e-5"))
    stack=ev('history9.length')
    load()
    check('same master is idempotent while running',ev("live()&&!pendingEngine43()") and ev('history9.length')==stack)
    click('#close')
    stop_vehicle= lambda: click('#go') if ev('live()') else None
    stop_vehicle()
    for name,count in [('six',2),('third',3),('drive',2),('pair',4)]:
        example(name)
        if name in ('six','third'):click('#noteStop')
        else:play_recorded()
        voices(count)
        stop_vehicle()
    with tempfile.TemporaryDirectory() as td:
        file=Path(td)/'saved.json'
        click('#save');download('download',file)
        p.reload()
        choose_project(file)
        check('saved project waits for private resources',ev('missing()&&libraryBanks.size===0'))
        load();play_recorded();voices(4)
    check('no page errors',not errors)
finally:finish()
