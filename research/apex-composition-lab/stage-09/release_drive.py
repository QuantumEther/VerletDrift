"""Package the reproducible generated player and optional separate private release."""
import argparse
import base64
from pathlib import Path
import shutil
from zipfile import ZipFile,ZIP_DEFLATED

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('out',type=Path)
parser.add_argument('screens',type=Path,help='Generated-player screenshots only')
parser.add_argument('--private',type=Path)
args=parser.parse_args()
out=args.out.resolve()
if any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in [out,*out.parents]):
    parser.error('Keep releases outside Git')
out.mkdir(exist_ok=True,parents=True)
prefix='APEX-Stage09-M4.0-'
guide="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
<title>APEX 09 · Drive guide</title>
<style>body{font:17px/1.55 system-ui;color:#d0dce2;background:#101619;margin:4vh auto;padding:1em;max-width:1030px}
img{width:100%;border-radius:9px}h1,h2{color:#72e0c5;margin-bottom:0}b{color:white}p{max-width:72ch}</style>
<h1>APEX 09 · The driving duet</h1><p>These pictures use public generated sounds. In the private player look for VW, R4 D and two V16 banks. Start at low volume.</p>"""
for i,(image,title,text) in enumerate([
    ('idle','Press Start engine once','Wait for Running. Hold A, press 1, apply W, release A and shift with 2 once moving. Lift W. The slider holds a steady demand while editing.'),
    ('wiring','Open the instrument','Click Foundation in the sound strip, then Fit. The pitch and pressure cable fans out to both hands. The meters show their independent signals.'),
    ('separate','Listen to one hand','Use S beside Extension. Slowly pass 2,940 RPM, return to the mix and repeat with Foundation. The lower row continues up while the upper row folds down. Click the cable from coupling to Extension, disconnect, then Undo.'),
    ('tone','Change the relationship','Change sound → Edit pitch, pressure & fill. Try ratio 3 or switch pressure off. Pin Primary. Return with Cockpit. Save a project or restore the original drive from Change sound.')
],1):
    png=(args.screens/(image+'.png')).read_bytes()
    assert png.startswith(b'\x89PNG')
    guide+=f'<h2>0{i} · {title}</h2><p>{text}</p><img alt="{title}" src="data:image/png;base64,'+base64.b64encode(png).decode()+'">'
(out/(prefix+'Walkthrough.html')).write_text(guide,encoding='utf8')
for private in [False,True]:
    if private and not args.private:continue
    source=args.private if private else root/'index.html'
    target='APEX-Private.html' if private else 'index.html'
    name=prefix+('Private' if private else 'Public')
    assert (b'const drivePack=/*LOCAL_DRIVE*/null;' in source.read_bytes())!=private
    if not private:
        assert b'"private":false' in source.read_bytes() and b'"localEngine":{' not in source.read_bytes()
    shutil.copyfile(source,out/(name+'.html'))
    archive=out/(name+'.zip')
    with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=3) as z:
        z.write(source,target)
        z.write(root/'launch.py','launch.py')
        z.write(root/'LOCAL-PLAYER.md','START-HERE.md')
        z.writestr('Guide/Walkthrough.html',guide)
        if not private:
            z.write(root/'private_drive.py','private_drive.py')
            for folder in ['examples','demo-bank']:
                for f in sorted((root/folder).iterdir()):
                    if f.suffix in ('.json','.wav'):z.write(f,f.relative_to(root))
    with ZipFile(archive) as z:
        assert not z.testzip() and z.read(target)==source.read_bytes()
        print(name,archive.stat().st_size,len(z.namelist()),'entries')
