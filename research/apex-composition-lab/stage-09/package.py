"""Make a single-player ZIP outside Git and check all deliverable bytes.

Public packaging requires a clean rebuild. A private copy is never inferred.
"""
from pathlib import Path
import argparse
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('destination',type=Path)
parser.add_argument('--personal-player',type=Path)
parser.add_argument('--original',type=Path)
parser.add_argument('--screens',type=Path)
args=parser.parse_args()
out=args.destination.resolve()
if out.is_relative_to(root.parents[2]) or any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in out.parents):
    parser.error('Choose an output outside Git')
if (args.screens or args.original) and not args.personal_player:
    parser.error('Reference files are private')
entry='APEX-Stage09.html' if args.personal_player else 'index.html'
html=(args.personal_player or root/entry).read_bytes()
if args.personal_player:
    assert b'"private":true' in html
else:
    with tempfile.TemporaryDirectory() as work:
        candidate=Path(work)/entry
        subprocess.run([sys.executable,str(root/'build.py'),'--out',str(candidate)],check=True)
        assert candidate.read_bytes()==html and b'"private":false' in html
out.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(out,'w',compression=ZIP_DEFLATED) as z:
    z.writestr(entry,html)
    z.writestr('START.txt',('Private copy. Do not redistribute.\n' if args.personal_player else 'Generated reeds.\n')+
        'Open '+entry+' in a desktop browser. Press Play scale, or choose Library > Add sample bank and select demo-bank.\n'
        'If local files are blocked, open Terminal in this folder and run\n'
        'python3 -m http.server 3000 --bind 127.0.0.1\n'
        'Open http://127.0.0.1:3000/'+entry+'\n'
        'Source and tests at https://github.com/QuantumEther/VerletDrift/tree/feature/apex-stage09-sound-library/research/apex-composition-lab/stage-09/\n')
    for file in ('README.md','MIGRATION.md','SpaceGrotesk-OFL.txt','Inter-OFL.txt'):
        z.write(root/file,file)
    for name in ('layout-before', 'layout-after', 'reference', 'operator', 'sustained'):
        file = 'verification/' + name + '.json'
        z.write(root/file,file)
    for file in ('SOUND-LIBRARY.md','MILESTONE-2-RESULTS.md'):
        z.write(root/file,file)
    for result in sorted((root/'verification/milestone2').glob('*.json')):
        z.write(result,'verification/milestone2/'+result.name)
    for sample in sorted((root/'demo-bank').glob('*.wav')):
        z.write(sample,'demo-bank/'+sample.name)
    if args.original:
        z.write(args.original,'Original-prototype.html')
    if args.screens:
        for folder in ('before','after'):
            for file in sorted((args.screens/folder).glob('*.png')):
                z.write(file,'Screens/'+folder+'/'+file.name)
with ZipFile(out) as z:
    assert z.testzip() is None and z.read(entry)==html
    print(out.name,out.stat().st_size,z.namelist())
