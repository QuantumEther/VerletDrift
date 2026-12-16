"""Build the portable public entry, or opt in to an out-of-tree private copy."""
import argparse, base64, gzip, json, re, wave, hashlib
from pathlib import Path

here = Path(__file__).resolve().parent
lab = here.parent
vehicle = lab.parent / 'scientific-rebuild/fast-vehicle-poc/variable-terrain'
host = lab / 'stage-07'


def encoded(data):
    return base64.b64encode(data).decode('ascii')


def pack(data):
    return encoded(gzip.compress(data, mtime=0))


def production():
    """Link the JS host boundary once at build time. Fail on reference drift."""
    html = (host/'index.html').read_text()
    # Extract the renderer independently below. Avoid starting its
    # separate renderer or packaging a second nested application.
    if html.count('  iframe.srcdoc="') != 1:
        raise ValueError('Check optional R4 frame')
    html = re.sub(r'^  iframe\.srcdoc=".*$', '', html, flags=re.M)
    hooks = {
        'AC=new (window.AudioContext||window.webkitAudioContext)()': 'AC=frameElement.audio.context',
        'sum.connect(AC.destination)': 'sum.connect(frameElement.audio.inlet)',
        'await tryKnob();await tryHigh();': '/* Optional takes are loaded via the Stage 09 bridge. */',
        'function v15Link(){try': 'function v15Link(){if(frameElement.audio.dg)return frameElement.audio.dg;try',
        'histCommit();apexSessionSetup();apexWelcome();': (here/'production.js').read_text(),
        'const wanted=new Map(),rpm=clamp(STATE.rpm,idle,audioCeiling())':
          'const wanted=new Map(),rpm=clamp(port09.wired?port09.rpm:STATE.rpm,idle,audioCeiling())',
        'function mix(){': 'function mix(){if(!frameElement.audio.rendering||v15Using())return;if(port09.wired&&!port09.attached){fadeLoops(.02);return;}',
        'drawScope();requestAnimationFrame(tick);': 'drawScope();publishVehicle(tick);',
    }
    for key in hooks:
        if html.count(key) != 1:
            raise ValueError('Production interface changed at ' + key)
    html = re.sub('|'.join(map(re.escape, hooks)), lambda m: hooks[m[0]], html)

    def inline(m):
        source = (vehicle / m[2].split('?')[0]).resolve()
        if not source.is_relative_to(lab.parent):
            raise ValueError(source)
        data = source.read_text()
        # The disabled worker and benchmark links normally resolve from external scripts.
        if source.name == 'modal-analysis.js':
            data = data.replace("document.currentScript.src", "document.baseURI")
        if source.name == 'performance.js':
            data = data.replace("""document.querySelector('script[src*="stage-06/performance.js"]').src""", "document.baseURI")
        if m[1] == 'link':
            return '<style>' + data + '</style>'
        return '<script>' + data.replace('</script>', r'<\/script>') + '</script>'
    html = re.sub(r'<(link|script) [^>]*(?:src|href)="([^"]+)"[^>]*>(?:</script>)?', inline, html)
    return pack(html.encode())


def bank_dsp():
    source = (host/'index.html').read_text()
    def section(start, end):
        assert source.count(start) == 1 and source.count(end) == 1
        return source[source.index(start):source.index(end)]
    left = section('const EB_DEFS=[', 'const EB={')
    left += section('function ebMakeLoop(decoded,def)', 'function ebStopVoice(v)')
    left = left.replace('AC.createBuffer', 'ctx.createBuffer')
    left += section('function rbRMS(b)', 'function rbInit()')
    rail = section('const R16_FILES={', 'const R16_NAMES=')
    left += rail + 'const railNames = new Set(Object.values(R16_FILES).map(n => n.toLowerCase()));'
    worker = 'const clamp = (x, a, b) => Math.min(b, Math.max(a, x));\n'
    worker += section('function eb5Rng(seed)', 'function eb5Selected(')
    worker += section('function rightTexturePCM(', 'function rightTextureBuffer(')
    left += re.search(r'function coastSmooth.*', source)[0]+'\n'
    left += section('function extensionGain(', 'function extensionUpdate(')
    left += re.search(r'function eb5Rng.*',source)[0]+'\n'
    return left, worker + (here/'bank-worker.js').read_text()


def build():
    parser = argparse.ArgumentParser()
    parser.add_argument('--recordings', type=Path, help='Private prototype directory, never inferred')
    parser.add_argument('--private-engine',type=Path,help='Optional local engine WAV in an explicit personal build only')
    parser.add_argument('--out', type=Path, default=here/'index.html')
    parser.add_argument('--prototype', action='store_true', help='Build the isolated M4.2 entry')
    args = parser.parse_args()
    def source(name):
        content = (here / name).read_text()
        if args.prototype:
            from m42.integrate import adapt
            return adapt(name, content)
        return content

    if args.prototype and args.out == here / 'index.html':
        args.out = here / 'm42' / 'index.html'
    output = args.out.resolve()
    with wave.open(str(lab/'stage-07-phase-iv/blip-generated-comparison.wav')) as wav:
        assert wav.getparams()[:3] == (1, 2, 24000)
        blip = encoded(wav.readframes(wav.getnframes()))
    dsp, worker = bank_dsp()
    fixture=(lab/'stage-01/fixture/base.wav').read_bytes()
    demos={f.name:encoded(f.read_bytes()) for f in sorted((here/'demo-bank').glob('*.wav'))}
    examples={f.stem:json.loads(f.read_text()) for f in sorted((here/'examples').glob('*.json'))}
    nested=json.loads(re.search(r'^  iframe.srcdoc=(.*);', (host/'index.html').read_text(),re.M)[1])
    renderer=nested.split('const worklet=`',1)[1].split('`;',1)[0]
    # Preserve every active DSP operation. Suspend the kernel when detached.
    assert renderer.count('dgPlan(){') == 1 and renderer.count('process(_,outputs){') == 1
    renderer=renderer.replace("const m=e.data;", (
        "const m=e.data;if(m.type==='park'){this.parked=m.value;return;}"
        "if(m.type==='reset'){this.rpm=this.target=930;this.mix.clear();"
        "this.dgActive=false;this.dgTable=0;this.diagWrap.clear();return;}"
    ))
    renderer=renderer.replace('process(_,outputs){','process(_,outputs){if(this.parked)return true;')
    data = dict(renderer=renderer,demos=demos, examples=examples, fixtureDigest=hashlib.sha256(fixture).hexdigest(),bankWorker=worker, patches={p.stem: json.loads(p.read_text()) for p in sorted((here/'native').glob('*.json'))},
                sounds={'Blip': blip}, private=False, host=production(),
                fixture=pack(fixture))
    if args.private_engine and not args.recordings:
        parser.error('An embedded engine requires an out-of-tree private build.')
    if args.recordings:
        if output.is_relative_to(lab.parents[1]) or any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in output.parents):
            parser.error('Write private builds outside any repository.')
        data['private'] = True
        if args.private_engine:
            with wave.open(str(args.private_engine)) as w:
                if abs(w.getnframes()/w.getframerate()-92.1067)>.25:
                    parser.error('Expected original engine recording.')
            take=args.private_engine.read_bytes()
            data['localEngine']=dict(data=encoded(take),digest=hashlib.sha256(take).hexdigest())
        for key in ('Natural', 'Authority'):
            pcm = (args.recordings/(key+'.pcm')).read_bytes()
            if len(pcm) != 512000:
                raise ValueError('Expected original 32 kHz C1 PCM')
            data['sounds'][key] = encoded(pcm)
    fonts = ''
    for file, family, weight in [('Inter_400Regular','Inter',400),('Inter_700Bold','Inter',700),
                                 ('SpaceGrotesk_700Bold','Space',700)]:
        font = encoded((here/(file+'.woff')).read_bytes())
        fonts += f'@font-face{{font-family:{family};font-weight:{weight};src:url(data:font/woff;base64,{font}) format("woff")}}\n'
    native = [(host/(k+'.js')).read_text() for k in ('quantities','operations','collections','temporal','model')]
    native.append((here/'native/wire.js').read_text())
    js = [dsp] + [source(k+'.js') for k in (
        'bank-format','sample-library','graph','drive','r4','audio','bank-playback','vehicle','diagnostics','ui','inspector','library-ui','lifecycle','instruments','cockpit','composition','app'
    )]
    html = source('index.tpl').replace('/*NATIVE*/','\n'.join(native))
    html = html.replace('/*STYLE*/',fonts+source('style.css'))
    html = html.replace('/*DATA*/',json.dumps(data,separators=(',',':'))).replace('/*CODE*/','\n'.join(js))
    for file in ('Inter-OFL.txt','SpaceGrotesk-OFL.txt'):
        html += '\n<!--\n'+(here/file).read_text()+'\n-->\n'
    output.write_text(html)
    print('Private' if args.recordings else 'Generated reeds', output, output.stat().st_size)


if __name__ == '__main__':
    build()
