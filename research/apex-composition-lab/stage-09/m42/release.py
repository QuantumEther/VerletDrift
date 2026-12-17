"""Package independent public and private players and a generated-only illustrated guide."""
from argparse import ArgumentParser
import base64
import json
from pathlib import Path
import shutil
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
stage = root.parent
parser = ArgumentParser(description=__doc__)
parser.add_argument('destination',type=Path)
parser.add_argument('screens',type=Path)
parser.add_argument('examples',type=Path)
parser.add_argument('--private',type=Path)
args = parser.parse_args()
dest = args.destination.resolve()
if any((p/'.git').is_file() or (p/'.git/HEAD').exists() for p in [dest,*dest.parents]):
    parser.error('Write delivery files outside Git')
dest.mkdir(exist_ok=True,parents=True)
prefix = 'APEX-Stage09-M4.3.1-'
guide = '''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
<link rel=icon href="data:,"><title>APEX M4.3.1 · Cable routing</title>
<style>body{margin:5vh auto;padding:0 16px;max-width:1000px;background:#101719;color:#d8e5e4;font:16px/1.55 system-ui}
h1,h2{color:#6de4c5}img{width:100%;height:auto;border-radius:9px}p,ol{max-width:77ch}</style>
<h1>Shape and preserve a patch</h1>
<p>Open the M4.3.1 player. This walkthrough uses generated sounds. For the restored Volkswagen and reeds, load your own extracted master through Library or open your private build.</p>'''
steps = [
 ('before','Previous routing','The same four cards in M4.3 before routing changes.'),
 ('after','Backward routes and fan-out','The same layout at the same scale in M4.3.1. The source branches toward two processors before meeting at the mixer.'),
 ('adaptive','Adaptive routing','Adaptive uses a straight lead and a smooth curve where there is room. For backward or obstructed connections it follows a clear corridor.'),
 ('technical','Technical routing','Technical uses rounded orthogonal corridors. Crossing separation leaves a small break on the lower cable; its hit area stays continuous.'),
 ('waypoint','Shape a cable','Drag a cable or double-click it to set a waypoint. Drag the handle to move it. Double-click the handle to remove it. Escape cancels the gesture.'),
 ('locked','Lock a single cable','Select the cable and choose Lock route in the inspector. Use Recalculate route for a one-time update. Its endpoints still follow the sockets.'),
 ('frozen','Freeze the current arrangement','Routing → Computation → Frozen preserves cable interiors. Recalculate makes a one-time update and leaves the graph Frozen.'),
 ('layout-lock','Protect a performance layout','Layout Lock protects the graph while you play, set parameters or use your library. Click it again to edit the arrangement.'),
 ('placement','Accept a suggested placement','When the dashed outline appears, choose Use suggested position to apply it. Magnetic placement is optional. Hold Alt when releasing a node to bypass it.')
]
for key,title,description in steps:
    png=(args.screens/(key+'.png')).read_bytes()
    assert png.startswith(b'\x89PNG')
    guide+=f'<h2>{title}</h2><p>{description}</p><img alt="{title}" src="data:image/png;base64,{base64.b64encode(png).decode()}">'
guide+='<h2>Save the working layout</h2><p>Choose Save → Download project. To restore it, choose Open → Project. The included Frozen-example.json uses generated audio and opens with Layout Lock on. Use Library to reconnect your personal master.</p>'
(dest/(prefix+'Walkthrough.html')).write_text(guide)
start='''# Play APEX Stage 09 M4.3.1

Open the included HTML in desktop Chromium. If browser restrictions prevent local audio, run `python3 launch.py` in this folder and use the printed loopback address. Start at low volume.

Click **Routing** to switch between Adaptive and Technical and between Live, On release and Frozen. See **Guide/Walkthrough.html** for the editing gestures.

For the restored drive in the public build, open **Library → Load master folder**, choose the extracted master once, then press **Start engine**. The private edition also starts with its bundled recordings. For a car-free instrument, open **Examples → Bayan without a car** and press **Play notes**. The **Guide** folder shows how to build it yourself. The editable JSON files use generated banks. For prepared recordings, choose the same named example inside the private player.

To prepare your personal edition from the public package, run `python3 private_drive.py "/path/to/V16.zip"` or supply the extracted V16 folder. Then run `python3 launch.py`. Keep the resulting player and your saved projects private. Save M4.2 projects as separate copies. M4.1 cannot read the new version 5 projects.

The source copy contains the Stage 09 prototype and integration points. Reproduce the complete build from the repository checkout because it links the preserved production DSP from earlier stages. No additional packages are required to use the distributed HTML.
'''
for private in (False,True):
    if private and not args.private:
        continue
    name=prefix+('Private' if private else 'Public')
    entry='APEX-Private.html' if private else 'index.html'
    source=args.private if private else root/'index.html'
    raw=source.read_bytes()
    assert 'M4.3.1 · Master folder'.encode() in raw
    assert (b'const drivePack=/*LOCAL_DRIVE*/null;' in raw) != private
    shutil.copyfile(source,dest/(name+'.html'))
    with ZipFile(dest/(name+'.zip'),'w',ZIP_DEFLATED,compresslevel=3) as z:
        z.write(source,entry)
        z.write(stage/'launch.py','launch.py')
        z.writestr('START-HERE.md',start)
        z.writestr('Guide/Walkthrough.html',guide)
        z.write(stage/'MILESTONE-4.3.1.md','Guide/MILESTONE-4.3.1.md')
        for example in ('Frozen-example.json','Parallel-routing-example.json'):
            z.write(args.screens/example,'Examples/'+example)
        for p in sorted(args.examples.glob('*.json')):
            e=json.loads(p.read_text())
            assert e['reedSet']=='generated' and e['sample'] is None and e['version']==5
            for n in e['graph']['nodes']:
                if n['k']=='motor': assert n['p']['source']['kind']=='fixture'
                if n['k'] in ('reedSample','roots'): assert n['p']['collection']=='generated'
            z.write(p,'Examples/'+p.name)
        if not private:
            z.write(stage/'private_drive.py','private_drive.py')
            for path in sorted(root.iterdir()):
                if path.suffix in ('.py','.js','.css'):
                    z.write(path,'Source/m42/'+path.name)
            for path in sorted(stage.iterdir()):
                if path.suffix in ('.py','.js','.css','.tpl'):
                    z.write(path,'Source/'+path.name)
    with ZipFile(dest/(name+'.zip')) as z:
        assert not z.testzip() and z.read(entry)==raw
        print(name,len(z.namelist()),(dest/(name+'.zip')).stat().st_size)
