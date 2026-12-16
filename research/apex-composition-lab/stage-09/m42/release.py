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
prefix = 'APEX-Stage09-M4.2.1-'
guide = '''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
<link rel=icon href="data:,"><title>APEX M4.2.1 · Build an ElectroBayan</title>
<style>body{margin:5vh auto;padding:0 16px;max-width:1000px;background:#101719;color:#d8e5e4;font:16px/1.55 system-ui}
h1,h2{color:#6de4c5}img{width:100%;height:auto;border-radius:9px}p,ol{max-width:77ch}</style>
<h1>Build an ElectroBayan</h1>
<p>Use the M4.2.1 prototype. The screenshots use generated sounds. The prepared private player uses the original Volkswagen and the V16 reeds.</p>'''
steps = [
 ('from-empty','Begin with an empty patch',
  'Open → Empty patch. Add a Pitch constant, Reed sampler and Output. Connect Pitch constant to the sampler’s Pitch, then its audio to Output. Press Play notes.'),
 ('musical','Make two registers from one pitch',
  'Add Octave fold. Send Folded to one sampler and Unfolded to another. Choose Foundation and Extension profiles. Add two Sustain bank references and connect them separately. Send the Foundation bank reference to Extension weight too.'),
 ('interface','Publish exactly the sockets you want',
  'Use Mix to sum the registers. Multiply the expression ratio by the primary trim. Send that gain to Foundation and multiply it by Extension weight before Extension. Shift-select the instrument nodes, then Create instrument. In Group interface, publish the musical inputs and main stereo mix. A spare internal node leaves the published sockets alone.'),
 ('drive','Put the instrument in the Volkswagen',
  'Open the original VW drive experiment. Start engine. Hold A, choose 1, apply W and release A. Shift to 2 above 24 km/h. Inspect Firing frequency and Pressure curve. Look inside the group for the fold and separate register gains. Use Undo after trying a new curve.')
]
for key,title,description in steps:
    png=(args.screens/(key+'.png')).read_bytes()
    assert png.startswith(b'\x89PNG')
    guide+=f'<h2>{title}</h2><p>{description}</p><img alt="{title}" src="data:image/png;base64,{base64.b64encode(png).decode()}">'
guide+='<h2>Try another control</h2><p>Open the Slip-driven Bayan example. Play notes with the engine off. Its manual signed test signal maps through Absolute slip to pitch and a separate level. In Third register, the additional tap is available for deliberate routing.</p>'
(dest/(prefix+'Walkthrough.html')).write_text(guide)
start='''# Play APEX Stage 09 M4.2.1

Open the included HTML in desktop Chromium. If browser restrictions prevent local audio, run `python3 launch.py` in this folder and use the printed loopback address. Start at low volume.

For the restored drive, press **Start engine** and wait for Running. For a car-free instrument, open **Examples → Bayan without a car** and press **Play notes**. The **Guide** folder shows how to build it yourself. The editable JSON files use generated banks. For prepared recordings, choose the same named example inside the private player.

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
    assert b'M4.2.1 Prototype' in raw
    assert (b'const drivePack=/*LOCAL_DRIVE*/null;' in raw) != private
    shutil.copyfile(source,dest/(name+'.html'))
    with ZipFile(dest/(name+'.zip'),'w',ZIP_DEFLATED,compresslevel=3) as z:
        z.write(source,entry)
        z.write(stage/'launch.py','launch.py')
        z.writestr('START-HERE.md',start)
        z.writestr('Guide/Walkthrough.html',guide)
        z.write(stage/'MILESTONE-4.2.1.md','Guide/MILESTONE-4.2.1.md')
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
