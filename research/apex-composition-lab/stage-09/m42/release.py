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
prefix = 'APEX-Stage09-M4.4-'
guide = '''<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
<link rel=icon href="data:,"><title>APEX M4.4 · Smart Cable Groups</title>
<style>body{margin:5vh auto;padding:0 16px;max-width:1000px;background:#101719;color:#d8e5e4;font:16px/1.55 system-ui}
h1,h2{color:#6de4c5}img{width:100%;height:auto;border-radius:9px}p,ol{max-width:77ch}</style>
<h1>Follow a signal through an instrument</h1>
<p>Choose a step or use Previous and Next. Open the public player with generated sounds or load the master from Library. The private edition includes the recordings.</p>
<nav><button id="prev">← Previous</button> <select aria-label="Walkthrough step" id="step"></select> <button id="next">Next →</button></nav>
<style>nav{position:sticky;top:0;background:#101719;padding:12px 0}button,select{font:inherit;background:#203135;border:1px solid #487068;color:#dcfcf6;border-radius:6px;padding:7px;max-width:100%}button:disabled{opacity:.5}img{cursor:zoom-in}img.large{width:1440px;cursor:zoom-out}</style>'''
steps = [
 ('before','Previous workspace','In M4.3.1 the internal multiplier is visible. Its Pressure curve connection disappears at the boundary.'),
 ('collapsed','Find the instrument','Select ElectroBayan from the graph overview or click its Cockpit button. Select Expand inline or click ⊞ on the card.'),
 ('inline','Stay in the patch','The enclosure contains the same processors. Drag its title to move it. Use Inputs and Outputs above the canvas to zoom in at either end.'),
 ('inputs','Read the interface','Group Input shows external sources and local settings. In the drive patch Transpose uses 0 cents and Level uses 1. Drag either interface header to reposition the card.'),
 ('trace1','Follow Pitch','Select Pitch to see Firing frequency and its destination. Select the destination in the inspector to focus the first Transpose.'),
 ('trace3','Trace Expression','Choose Expression to see both gain branches. Pick Pressure curve to reveal the source, then Follow inside to return. End trace restores the normal inspector.'),
 ('trace5','Trace Mix backwards','Choose Outputs and click Mix. Follow the external destination or trace Reed cabin back to the internal mixer and register voices.'),
 ('after','Enter and edit','Double-click the instrument title or choose Edit inside. The Patch breadcrumb returns to the parent. Inline and dedicated editing share the same positions and wiring.'),
 ('waypoint','Preserve a cable','Drag an internal cable to add a waypoint. Select Lock route in the inspector. Use the same handle in either presentation.'),
 ('two','Compare instruments','Open Examples → Two Bayans · shared controllers. Expand both instruments and change the gain of one. Use the separate Inputs and Outputs controls to compare them.'),
 ('frozen','Save a performance layout','Choose Routing → Frozen, then Layout Lock. Save → Download project. Open the saved file again to recover the view. Try the included Frozen-group.json with the public player and unlock the layout to make changes.')
]
for key,title,description in steps:
    png=(args.screens/(key+'.png')).read_bytes()
    assert png.startswith(b'\x89PNG')
    guide+=f'<article hidden><h2>{title}</h2><p>{description}</p><img alt="{title}" src="data:image/png;base64,{base64.b64encode(png).decode()}"></article>'
guide+='''<script>
const pages=[...document.querySelectorAll('article')],picker=document.querySelector('#step');
pages.forEach((page,i)=>{
  picker.add(new Option(page.querySelector('h2').textContent,i));
  const img=page.querySelector('img');
  img.onclick=()=>img.classList.toggle('large');
});
function show(i){
  picker.selectedIndex=i;
  pages.forEach((page,j)=>page.hidden=i!==j);
  document.querySelector('#prev').disabled=i===0;
  document.querySelector('#next').disabled=i===pages.length-1;
}
picker.onchange=()=>show(picker.selectedIndex);
document.querySelector('#prev').onclick=()=>show(picker.selectedIndex-1);
document.querySelector('#next').onclick=()=>show(picker.selectedIndex+1);
show(0);
</script>'''
(dest/(prefix+'Walkthrough.html')).write_text(guide)
start='''# Play APEX Stage 09 M4.4

Open the included HTML in desktop Chromium. If browser restrictions prevent local audio, run `python3 launch.py` in this folder and use the printed loopback address. Start at low volume.

Select the ElectroBayan and choose **Expand inline**. Choose **Inputs** to inspect Pitch or Expression. Click **Routing** to switch between Adaptive and Technical and between Live, On release and Frozen. See **Guide/Walkthrough.html** for the editing gestures.

For the restored drive in the public build, open **Library → Load master folder**, choose the extracted master once, then press **Start engine**. The private edition also starts with its bundled recordings. For a car-free instrument, open **Examples → Bayan without a car** and press **Play notes**. The **Guide** folder includes an interactive signal walkthrough. The editable JSON files use generated banks. For prepared recordings, choose the same named example inside the private player.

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
    assert 'M4.4 · SmartCG-1'.encode() in raw
    assert (b'const drivePack=/*LOCAL_DRIVE*/null;' in raw) != private
    shutil.copyfile(source,dest/(name+'.html'))
    with ZipFile(dest/(name+'.zip'),'w',ZIP_DEFLATED,compresslevel=3) as z:
        z.write(source,entry)
        z.write(stage/'launch.py','launch.py')
        z.writestr('START-HERE.md',start)
        z.writestr('Guide/Walkthrough.html',guide)
        z.write(stage/'MILESTONE-4.4.md','Guide/MILESTONE-4.4.md')
        for example in ('Frozen-group.json',):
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
            z.write(root/'routing-fixtures.json','Source/m42/routing-fixtures.json')
            for path in sorted(root.iterdir()):
                if path.suffix in ('.py','.js','.css'):
                    z.write(path,'Source/m42/'+path.name)
            for path in sorted(stage.iterdir()):
                if path.suffix in ('.py','.js','.css','.tpl'):
                    z.write(path,'Source/'+path.name)
    with ZipFile(dest/(name+'.zip')) as z:
        assert not z.testzip() and z.read(entry)==raw
        print(name,len(z.namelist()),(dest/(name+'.zip')).stat().st_size)
