import os,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
os.environ.setdefault('APEX_ENTRY',str(here/'index.html'))
from pilot import *
folder=Path(os.environ['APEX_MASTER'])
out=Path(sys.argv[1])
p.set_default_timeout(40000)
def load():
    click('#library')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(folder)
    until('!libraryTask&&master43.engine',timeout=140000)
    click('#close')
choose_project(out/'qa/Two-Bayans.json')
load()
check('two recorded instruments assigned',ev("masterReedNodes43().length===4&&masterReedNodes43().every(n=>effectiveSource43(n).p.collection!=='generated')"))
click('#save');download('download',out/'Private-project.json')
p.reload()
choose_project(out/'Private-project.json')
check('clean session detects missing bank identities',ev("missingResources45(g).length===3"))
load()
check('one relink restores all identities',ev("missingResources45(g).length===0"))
ignition()
until("masterReedNodes43().every(n=>rack.get(n.id)?.current)",timeout=30000)
check('recorded D/G playback',ev("backend==='D/G R4'"))
click('#stop')
finish()
