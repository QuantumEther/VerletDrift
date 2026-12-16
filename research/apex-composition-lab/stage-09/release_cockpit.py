"""Package public M3.2 by default. A private entry requires an explicit path.

The checked-out Stage 07 host is the source dependency for build.py.
Use a full checkout to run the included build and regression sources.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('destination',type=Path)
parser.add_argument('--personal-player',type=Path)
parser.add_argument('--personal-instruments',type=Path)
parser.add_argument('--walkthrough',type=Path)
args=parser.parse_args()
out=args.destination.resolve()
if out.is_relative_to(root.parents[2]) or any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in out.parents):
    parser.error('Choose an output outside Git')
entry='APEX-Stage09-M3.2-Private.html' if args.personal_player else 'APEX-Stage09-M3.2-Cockpit.html'
html=(args.personal_player or root/'index.html').read_bytes()
if args.personal_instruments and not args.personal_player:
    parser.error('Instrument references belong only in the private edition.')
if args.personal_player:
    assert b'"private":true' in html
else:
    with tempfile.TemporaryDirectory() as work:
        candidate=Path(work)/entry
        subprocess.run([sys.executable,str(root/'build.py'),'--out',str(candidate)],check=True)
        assert candidate.read_bytes()==html and b'"private":false' in html and b'"localEngine":{' not in html
out.mkdir(parents=True,exist_ok=True)
target=out/entry
target.write_bytes(html)
archive=target.with_suffix('.zip')
with ZipFile(archive,'w',compression=ZIP_DEFLATED) as z:
    z.writestr(entry,html)
    z.writestr('START.txt',('Private player. Keep this archive and its contents private.\n' if args.personal_player else 'Generated sounds only.\n')+
        'Open '+entry+' in a desktop browser. Click Start engine. Wait for Running.\n'
        'Hold A, choose 1, apply W and release A. Press 2 when moving.\n'
        'Library > Load included demo bank > Create Bayan with this bank.\n'
        'Build > Control existing > Bayan 1 Level. Choose Throttle and Connect to existing.\n\n'
        'If local navigation is blocked, open a terminal in the extracted folder and run\n'
        'python3 -m http.server 3000 --bind 127.0.0.1\n'
        'Open http://127.0.0.1:3000/'+entry+'\n'
        'On Windows replace python3 with py -3. Stop the server with Ctrl+C.\n\n'
        'Try examples/Two-manuals.json. Press C and raise the Right hand cutoff. See README.md.\n'
        'For the supplied project use Open > Open project > examples/Second-gear.json.\n'
        'Choose Library > Load included demo bank and Start engine.\n'
        'The example recalls the engine muted. Click Mix and its M button to hear it.\n'
        'Use Instruments > Load instrument for the separate reusable Bayan.\n\n'
        'The source folder contains the Stage 09 files. Build and tests use the shared Stage 07 host in a full checkout.\n'
        'https://github.com/QuantumEther/VerletDrift/tree/feature/apex-stage09-cockpit-m3-2/research/apex-composition-lab/stage-09/\n')
    z.writestr('SHA256.txt',hashlib.sha256(html).hexdigest()+'  '+entry+'\n')
    if args.personal_instruments:
        for path in sorted(args.personal_instruments.glob('*.json')):
            z.write(path,'My instruments/'+path.name)
    if args.walkthrough:
        z.write(args.walkthrough,'Walkthrough.html')
    for f in ('README.md','MILESTONE-3.2.md','MILESTONE-3.1.md','INSTRUMENTS.md','M4-ELECTROBAYAN.md','MIGRATION.md','SOUND-LIBRARY.md','MILESTONE-3.md','Inter-OFL.txt','SpaceGrotesk-OFL.txt'):
        z.write(root/f,f)
    for pattern in ('*.js','*.py','*.woff','*.tpl','*.css','native/*'):
        for file in sorted(root.glob(pattern)):
            if file.is_file():
                z.write(file,'source/'+file.relative_to(root).as_posix())
    for pattern in ('examples/*.json','verification/milestone3/*.json','verification/milestone32/*.json','verification/milestone32/*.png'):
        for f in sorted(root.glob(pattern)):
            z.write(f,f.relative_to(root).as_posix())
    z.write(root.parent/'stage-01/fixture/base.wav','Example Library/base.wav')
    for sample in sorted((root/'demo-bank').glob('*.wav')):
        z.write(sample,'Example Library/Demo reeds/'+sample.name)
with ZipFile(archive) as z:
    assert z.testzip() is None and z.read(entry)==html
    print(archive.name,archive.stat().st_size,hashlib.sha256(html).hexdigest())
