"""Launch extracted and moved public/private M4.4 players over local HTTP."""
import os
from argparse import ArgumentParser
from pathlib import Path
from subprocess import PIPE, Popen, run
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

args = ArgumentParser(description=__doc__)
args.add_argument('releases',type=Path)
args.add_argument('library',type=Path,help='A local V16 archive or extracted folder')
args = args.parse_args()

def check_player(folder, label, private):
    server = Popen([sys.executable,'launch.py','--no-browser'],cwd=folder,stdout=PIPE,stderr=PIPE,text=True)
    errors = []
    p = browser.new_page()
    try:
        url = server.stdout.readline().split()[0]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('request',lambda req: errors.append('Unexpected external request') if not
             req.url.startswith((url,'data:','blob:','about:')) else None)
        p.goto(url)
        assert 'M4.4 · SmartCG-1' in p.title()
        p.click('#go')
        p.wait_for_function("""vehicle.mode==='running' && values.get('fineleft')===248 &&
          peak(finalMeter)>1e-5 && rack.get('low').current && rack.get('high').current""",timeout=60000)
        assert p.evaluate('!!drivePack') == private
        p.evaluate("focusNode('reeds')")
        p.click('.instrument [data-toggle44]')
        p.click('[data-side44="reeds/in"]')
        p.click('.portal44 [data-trace44="reeds/p3"]')
        assert p.evaluate("live()&&open44.has('reeds')&&trace44==='reeds/p3'&&peak(finalMeter)>1e-5")
        p.click('[data-end44]')
        if private: assert p.evaluate("backend==='D/G R4'")
        p.click('#open')
        p.click('[data-choice="examples"]')
        p.click('[data-choice="m42-manual"]')
        p.click('#replace')
        p.click('#noteStop')
        p.wait_for_function("""vehicle.mode==='off' && peak(finalMeter)>1e-5 &&
          rack.get('low').current && rack.get('high').current""",timeout=60000)
        assert not errors,errors
        print(label,'played the drive and car-free instrument',flush=True)
    finally:
        p.close()
        server.terminate()
        server.wait(timeout=10)

with TemporaryDirectory() as place, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
                                 args=['--no-sandbox','--disable-gpu'])
    base=Path(place)
    for kind in ('Public','Private'):
        path=base/kind
        with ZipFile(args.releases/('APEX-Stage09-M4.4-'+kind+'.zip')) as z:
            assert not z.testzip()
            z.extractall(path)
        check_player(path,kind,kind=='Private')
    run([sys.executable,'private_drive.py',str(args.library.resolve())],cwd=base/'Public',check=True)
    moved=(base/'Public').rename(base/'Moved player')
    check_player(moved,'Rebuilt and moved',True)
    browser.close()
