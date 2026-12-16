"""Check both ZIPs, clean local build and relocated player over loopback."""
from pathlib import Path
import argparse
from subprocess import Popen,run,PIPE
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os

parser=argparse.ArgumentParser()
parser.add_argument('out',type=Path)
parser.add_argument('library',type=Path)
parser.add_argument('--milestone',choices=('4.0','4.1'),default='4.0')
args=parser.parse_args()
prefix='APEX-Stage09-M'+args.milestone+'-'
def open_local(folder,kind):
    server=Popen([sys.executable,'launch.py','--no-browser'],cwd=folder,stdout=PIPE,text=True)
    try:
        url=server.stdout.readline().split()[0]
        p=b.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append('External request') if not r.url.startswith((url,'blob:','data:','about:')) else None)
        p.goto(url)
        if kind=='guide':
            assert p.evaluate('document.images.length===4&&Array.from(document.images).every(i=>i.naturalWidth>0)')
        elif kind=='comparison' and args.milestone=='4.1':
            p.click('#play')
            p.wait_for_function('playing && voices.size===14')
            p.select_option('#take',index=1)
            p.select_option('#tap','roadFoundation')
            p.check('#match')
            p.wait_for_timeout(150)
            assert p.evaluate("voices.get('1/roadFoundation').gain.gain.value>.9")
            p.select_option('#take',index=2)
            assert p.input_value('#tap')=='master'
            p.click('#play')
            assert p.evaluate('!playing && voices.size===0')
        elif kind=='comparison':
            p.click('#play')
            p.wait_for_function('voices.length===10 && document.getElementById("head").value>0')
            p.click('#old')
            p.check('#match')
            p.select_option('#part',index=2)
            p.click('#fresh')
            p.wait_for_timeout(130)
            assert p.evaluate('channels.filter(x=>x.gain.value>.001).length===1 && channels[5].gain.value>.9')
            p.click('#play')
        else:
            p.click('#go')
            p.wait_for_function('vehicle.mode==="running" && peak(finalMeter)>0.0001',timeout=60000)
            p.wait_for_timeout(800)
            print(kind,p.evaluate("[backend,vehicle.rpm,bankOf(by('low')).length,bankOf(by('high')).length]"))
            assert p.evaluate("['car','low','high'].every(id=>peak(rack.get(id).meter)>1e-6)")
            assert p.evaluate("backend==='D/G R4'")== (kind!='Public')
            if kind!='Public':
                p.keyboard.down('w')
                p.wait_for_function("engineFrame.audio.actual?.dgChoice==='G'")
                p.keyboard.up('w')
                p.wait_for_function("engineFrame.audio.actual?.dgChoice==='D'")
            if args.milestone=='4.1':
                p.click('[data-reed="resolver"]')
                p.click('#addReedControl')
                p.click('#applyControl')
                p.click('[data-choice="offset"]')
                p.click('#applyReeds')
                assert p.evaluate("srcOf('resolver',pitchPort).p.hi===700 && live()")
            p.click('#stop')
        p.close()
    finally:
        server.terminate()
        server.wait()
    assert not errors,errors

errors=[]
with TemporaryDirectory() as td,sync_playwright() as pw:
    root=Path(td)
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu'])
    for name in ['Public','Private']:
        folder=root/name
        with ZipFile(args.out/(prefix+name+'.zip')) as z:z.extractall(folder)
        open_local(folder,name)
    for kind,file in [('guide','Walkthrough'),('comparison','Private-Compare')]:
        (root/'launch.py').write_bytes((root/'Public/launch.py').read_bytes())
        (root/'index.html').write_bytes((args.out/(prefix+file+'.html')).read_bytes())
        open_local(root,kind)
    run([sys.executable,'private_drive.py',str(args.library.resolve())],cwd=root/'Public',check=True)
    moved=root/'Local instrument'
    (root/'Public').rename(moved)
    open_local(moved,'Rebuilt')
    open_local(moved.rename(root/'Moved'),'Reopened')
    b.close()
    print('Package checks passed')
