"""Visible-control helpers for the M3 browser checks."""
from preview import *
import json, tempfile, shutil, time
from demo_bank import create, tone

root=Path(__file__).resolve().parent
proof=Path(os.environ.get('M3_PROOF','/tmp/apex-m3'))
proof.mkdir(exist_ok=True,parents=True)
p.set_default_timeout(22000)
until=p.wait_for_function

def library_fixture(path):
    path.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root.parent/'stage-01/fixture/base.wav',path/'base.wav')
    create(path/'Demo reeds')
    return path

def scan(path,button='masterPick'):
    if not p.is_visible('#modal'):click('#library')
    with p.expect_file_chooser() as picker:click('#'+button)
    picker.value.set_files(path)
    until('!libraryTask && !!document.querySelector("#masterPick")')

def add(k):
    click('#presets')
    click(f'[data-choice="{k}"]')
    wait(140)
    return ev('selected')

def gear2():
    p.keyboard.down('a')
    until('vehicle.clutch>.9')
    p.keyboard.press('1')
    until('vehicle.gear===1')
    p.locator('#d-demand').press('End')
    wait(350)
    p.keyboard.up('a')
    until('vehicle.speedKmh>24')
    p.keyboard.press('2')
    until('vehicle.gear===2 && vehicle.speedKmh>39')

def ignition():
    click('#go')
    until("vehicle.mode==='running'")
    wait(350)

def start():
    ignition()
    until("peak(finalMeter)>.0001")
    gear2()

def field(key,v):
    f=p.locator('input[type=number][data-field="'+key+'"]')
    f.fill(str(v));f.press('Enter')
    wait(170)

def new_example(k):
    click('#open')
    click('[data-choice="examples"]')
    click(f'[data-choice="{k}"]')
    click('#newExample')
    click('#replace')

def new_empty():
    click('#open')
    click('[data-choice="blank"]')
    click('#replace')

def select_node(i):
    click('#fit')
    if p.is_visible('#overview'):
        click('[data-focus="'+i+'"]')
    else:click('[data-node="'+i+'"] .title')

def choose_project(path):
    click('#open')
    with p.expect_file_chooser() as chooser:click('[data-choice="project"]')
    chooser.value.set_files(path)
    click('#replace')

def download(id,path):
    with p.expect_download() as job:click('#'+id)
    job.value.save_as(path)

def check(name,value):
    print(name,str(value)[:220],flush=True)
    assert value,name

def finish():
    b.close()
    pw.stop()
    assert not errors,errors

def open_road():
    """Use the preserved two-node fixture for tests authored before M4."""
    click('#open')
    click('[data-choice="examples"]')
    click('[data-choice="m32"]')
    click('#replace')
