"""Live handoff and bad-master checks using temporary hard-linked fixtures."""
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
os.environ.setdefault('APEX_ENTRY',str(root/'index.html'))
from pilot import *

folder=Path(os.environ['APEX_MASTER']).resolve()
p.set_default_timeout(45000)
def choose_folder(path):
    if not p.is_visible('#masterPick'):click('#library')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(path,timeout=45000)
    until('!!libraryTask||libraryReport.seconds>0')
    until('!libraryTask',timeout=140000)

try:
    ignition()
    choose_folder(folder)
    check('playing engine kept while imported recording is pending',ev("""live() &&
      renderingRef.kind==='fixture' && master43.pack.anchors.length===87 &&
      pendingEngine43() && peak(rack.get('car').meter)>1e-5"""))
    click('#restartMaster43')
    until("vehicle.mode==='running'&&backend==='D/G R4'",timeout=60000)
    check('explicit restart enters neutral with the recording',ev("vehicle.gear===0&&renderingRef.kind==='file'"))
    click('#go')
    ev("showDriveNode('leftbank')")
    p.select_option('#collection42','generated')
    choose_folder(folder)
    check('explicit generated pin survives reimport',ev("by('leftbank').p.masterPolicy==='pinned' && by('leftbank').p.collection==='generated'"))
    p.get_by_text('Source policies',exact=True).click()
    click('#resetMaster43')
    check('reset restores the live role binding',ev("by('leftbank').p.collection===master43.banks.foundation.id"))
    before_graph=ev('JSON.stringify(g)')
    before_history=ev('history9.length')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(folder)
    click('#cancelLibrary')
    until('!libraryTask',timeout=150000)
    check('cancelled master retains prior graph and history',ev('JSON.stringify(g)')==before_graph and
          ev('history9.length')==before_history and ev("libraryReport.errors.some(x=>x.startsWith('Import cancelled'))"))
    before=ev("master43.banks.extension.id")
    with tempfile.TemporaryDirectory(dir=folder.parent) as temp:
        dest=Path(temp)/'Partially damaged master'
        shutil.copytree(folder,dest,copy_function=os.link)
        dg=dest/'02_DG_R4_Full'/'engine.json'
        dg.unlink()
        electro=dest/'01_ElectroBayan'
        program=json.loads((electro/'library.json').read_text())['assets']
        right=electro/program['right']
        note=json.loads(right.read_text())['notes']['44']
        damaged=right.parent/note['selected_loop']
        damaged.unlink()
        damaged.write_bytes(b'Broken testing fixture only')
        choose_folder(dest)
        check('bad right note and missing D/G preserve usable roles',ev("""old=>master43.banks.extension.id===old&&
          master43.banks.foundation.entries.length===10&&master43.pack.anchors.length===0 &&
          libraryReport.errors.some(e=>e.startsWith('D/G'))&&libraryReport.errors.some(e=>e.includes('MIDI 44'))""",before))
        click('#startMaster43')
        until("vehicle.mode==='running'&&backend!=='D/G R4'&&peak(rack.get('car').meter)>1e-5",timeout=60000)
        click('#go')
        (dest/'library.json').write_text('{}')
        history=ev('history9.length')
        bindings=ev('JSON.stringify(g)')
        choose_folder(dest)
        check('duplicate manifests leave graph and history untouched',
              ev("libraryReport.errors.some(e=>e.includes('More than one library.json'))") and
              ev('history9.length')==history and ev('JSON.stringify(g)')==bindings)
    check('no page errors',not errors)
finally:finish()
