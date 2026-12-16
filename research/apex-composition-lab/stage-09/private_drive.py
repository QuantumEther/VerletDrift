"""Make one offline player from the public HTML and a local master folder or ZIP."""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import sys
import struct
import zipfile


def collect(source):
    archive = None
    if source.is_file():
        archive = zipfile.ZipFile(source)
        files = {n: n for n in archive.namelist() if not n.endswith('/')}
        if len(files) != len([n for n in archive.namelist() if not n.endswith('/')]):
            raise ValueError('Duplicate paths in archive')
    else:
        files = {p.relative_to(source).as_posix(): p for p in source.rglob('*')
                 if p.is_file() and p.resolve().is_relative_to(source)}
    def read(path):
        if path not in files:
            raise ValueError('Missing ' + path)
        entry = files[path]
        size = archive.getinfo(entry).file_size if archive else entry.stat().st_size
        if not 0 < size < 64000000:
            raise ValueError('Unexpected size for ' + path)
        return archive.read(entry) if archive else entry.read_bytes()
    suffix = '01_ElectroBayan/library.json'
    roots = [p[:-len(suffix)] for p in files if p.endswith(suffix)]
    if len(roots) != 1:
        raise ValueError('Choose one master library containing ' + suffix)
    eb, dg = [roots[0]+s+'/' for s in ('01_ElectroBayan','02_DG_R4_Full')]
    program = json.loads(read(eb+'library.json'))['assets']
    d = json.loads(read(dg+'engine.json'))
    g = json.loads(read(dg+'stationary/manifest.json'))
    right = eb+program['right']
    notes = json.loads(read(right))['notes']
    media = []
    digest = hashlib.sha256()
    def add(path, duration=None, frames=None):
        raw = read(path)
        if path.lower().endswith('.wav'):
            # Standard wave readers can reject the IEEE float G tables.
            pos, size, channels, rate, stride, fmt = 12, 0, 0, 0, 0, 0
            while pos+8 <= len(raw):
                kind,length = struct.unpack_from('<4sI', raw,pos)
                pos+=8
                if pos+length>len(raw):
                    raise ValueError('Truncated '+path)
                if kind==b'fmt ':
                    fmt,channels,rate,_,stride=struct.unpack_from('<HHIIH',raw,pos)
                if kind==b'data':
                    size=length
                pos+=length+length%2
            if (raw[:4]!=b'RIFF' or raw[8:12]!=b'WAVE' or fmt not in (1,3)
                or not size or channels not in (1,2) or not rate or not stride
                or (duration and abs(size/stride/rate-duration)>.35)
                or (frames and size!=stride*frames)):
                raise ValueError('Invalid recording for ' + path)
        digest.update(hashlib.sha256(raw).digest())
        media.append(base64.b64encode(raw).decode())
        return len(media)-1
    engine = eb+program['engine']
    identity = hashlib.sha256(read(engine)).hexdigest()
    if identity != d['source_sha256'] or identity != g['source_sha256']:
        raise ValueError('Engine recording and D/G banks have different sources')
    anchors = d['anchors']
    if (len(anchors)!=87 or len({a['id'] for a in anchors})!=87 or
        sorted(a['rpm'] for a in anchors)[::86] != [930,10000] or
        {a['mode'] for a in anchors} != {'idle','rise','rapid','overrun'} or
        g['cycles']!=38 or g['tables'][0]['rpm']!=3800 or len(g['tables'])<2):
        raise ValueError('Incomplete D/G bank')
    if sorted(map(int,notes))!=list(range(35,92)):
        raise ValueError('Expected the complete 57-note right hand')
    result = dict(engine=add(engine,92.1067), digest=identity,
                  extended={x:add(eb+program['extended'][x]) for x in ('1.5','2','2.5')},
                  shift=add(eb+program['shift']), left=add(eb+program['left']),
                  notes=[], anchors=[], tables=[], offsets=g['phase_offsets'])
    for m in range(35,92):
        n=notes[str(m)]
        f=n['estimated_hz']
        if n['midi']!=m or not abs(69+12*math.log2(f/440)-m)<.8:
            raise ValueError('Wrong pitch for MIDI '+str(m))
        folder=right.rsplit('/',1)[0]+'/'
        result['notes'].append([m,f,add(folder+n['selected_loop'],frames=n['loop_frames']),
                                add(folder+n['purified'])])
    for a in anchors:
        result['anchors'].append(dict(id='coherent:'+a['id'],mode=a['mode'],rpm=a['rpm'],
            actual=a['actual_rpm'],cycles=a['cycles'],offset=a['phase_offset_cycles'],
            index=add(dg+a['coherent'],frames=a['samples_per_cycle']*a['cycles'])))
    for t in g['tables']:
        result['tables'].append([t['rpm'],add(dg+t['path'],frames=t['frames'])])
    if archive:
        archive.close()
    digest.update(json.dumps(result,sort_keys=True).encode())
    result.update(media=media,identity=digest.hexdigest())
    return result


def main():
    if sys.version_info < (3,10):
        sys.exit('Python 3.10 or newer is required.')
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('library',type=Path)
    parser.add_argument('--player',type=Path,default=Path(__file__).with_name('index.html'))
    parser.add_argument('--out',type=Path,default=Path('APEX-Private.html'))
    args=parser.parse_args()
    out=args.out.resolve()
    if out.exists() or any((p/'.git').is_file() or (p/'.git/HEAD').exists() for p in out.parents) or out.is_relative_to(args.library.resolve()):
        parser.error('Choose a new output file outside Git and the sample library.')
    html=args.player.read_text(encoding='utf8')
    marker='/*LOCAL_DRIVE*/null'
    if html.count(marker)!=1:
        parser.error('Expected a public Stage 09 player with an empty private drive slot')
    bundle=collect(args.library.resolve())
    print('Validated VW, 3 extended takes, shift, left, 57 right and 87 D +',
          len(bundle['tables']),'G tables.')
    before,after=html.split(marker)
    with out.open('x',encoding='utf8') as f:
        f.write(before)
        for chunk in json.JSONEncoder(separators=(',',':'),allow_nan=False).iterencode(bundle):
            f.write(chunk.replace('<',r'\u003c'))
        f.write(after)
    print('Private offline player ready. Keep this file local.')


if __name__ == '__main__':
    main()
