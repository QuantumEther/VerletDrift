"""Build the Stage 08 distribution from the native client dependency tree."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import re

folder = Path(__file__).resolve().parent
lab = folder.parent
root = lab.parents[1]
host = lab / 'stage-07/index.html'
terrain = lab.parent / 'scientific-rebuild/fast-vehicle-poc/variable-terrain'
archive = folder / 'APEX-Stage-08.zip'

paths = {host, lab / 'stage-01/fixture/base.wav', lab / 'stage-06/modal-worker.js',
         lab / 'stage-07-phase-iv/blip-factory.json',lab / 'stage-07-phase-iv/blip-generated-comparison.wav',lab / 'stage-07-phase-iv/continuity-results.json'}
for address in re.findall(r'<(?:link|script) [^>]*(?:src|href)="([^"]+)"', host.read_text()):
    if address.startswith(('http:', 'https:')):
        raise ValueError(address)
    paths.add((terrain / address.split('?')[0]).resolve())
for name in ('rast','hijaz','custom'):
    paths.add(lab / f'stage-07-phase-iv/examples/maqam-{name}.json')
for base in (lab / 'stage-08', folder):
    paths.update(file for file in base.rglob('*') if file.suffix in {
        '.md','.css','.js','.html','.json','.csv','.jpg','.png','.cjs','.py','.txt'
    } and not file.name.startswith('.'))
def write(z, name, body):
    info = ZipInfo(name)
    info.compress_type = ZIP_DEFLATED
    z.writestr(info, body)
with ZipFile(archive,'w') as z:
    write(z,'START.txt',b"""Run python3 -m http.server 3000 --bind 127.0.0.1 from the extracted folder.
Open http://127.0.0.1:3000/research/apex-composition-lab/stage-08/
For the review portal append -consolidation to the directory name.
Opening index.html as a file cannot load the modules or engine.
The archive includes a generated driving fixture. Supply original recordings locally.
Historical research, external links and older benchmark suites require the repository.
""")
    for file in sorted(paths):
        write(z,file.relative_to(root).as_posix(),file.read_bytes())
with ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(z.namelist()),archive.stat().st_size,sha256(archive.read_bytes()).hexdigest())
