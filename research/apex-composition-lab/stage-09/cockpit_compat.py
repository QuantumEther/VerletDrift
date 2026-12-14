"""Replay files exported by the unmodified M2 application into M3."""
from pilot import *
import base64,struct,math

def run(td):
    entry=p.url
    # Optionally supply M2 saved to a directory containing no private assets.
    legacy=Path(os.environ['APEX_M2']).resolve()
    import http.server,threading,functools
    class Legacy(http.server.BaseHTTPRequestHandler):
        def log_message(self,*a):pass
        def do_GET(self):
            self.send_response(200)
            self.send_header('Content-type','text/html')
            self.end_headers()
            self.wfile.write(legacy.read_bytes())
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Legacy)
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    p.goto('http://127.0.0.1:%s/'%srv.server_port)
    wait(250)
    def old(k):
        click('#presets');click(f'[data-choice="{k}"]')
    def export(k):
        click('#save');download('download',td/(k+'.json'))
    old('live');export('live')
    old('pitch');p.locator('#d-rpm').press('End');export('pitch')
    old('blank');export('blank')
    old('rast');scan(library_fixture(td/'Portable'))
    click('#applyLibraryBank')
    export('bank')
    click('#save');download('bridge',td/'studio.json')
    old('filter');click('#save');download('bridge',td/'filter.json')
    p.goto(entry);wait(400)
    srv.shutdown()
    def load(k):choose_project(td/(k+'.json'))
    load('live')
    check('M2 Live drive retained',ev("first('mix').p.a===.92&&by('sweep').p.lo===300&&by('sweep').p.hi===7000&&!live()"))
    load('pitch')
    click('#noteStop');wait(340)
    check('M2 manual settings retained',ev("first('rpm').p.test===6500&&Math.abs(rack.get('d').gen.frequency.value-740)<.1&&peak(finalMeter)>.001"))
    load('blank');check('M2 silent graph',ev('!running&&g.nodes.length===0'))
    load('bank')
    check('M2 bank relink required',ev("isBank(first('voice'))&&!bankFor(first('voice'))"))
    scan(td/'Portable');click('#close')
    click('[data-pad="2"]');wait(350)
    check('M2 bank relink',ev("rack.get('c').bankCurrent.entry.name==='E2 reed.wav'&&peak(finalMeter)>.001"))
    load('studio');check('Studio tuning',ev("first('scale').p.cents[2]===350"))
    load('filter');check('Studio mapping',ev("first('map').p.hi===8000"))
    v1=json.loads((td/'bank.json').read_text())
    v1.update(version=1,sample=dict(name='Tone',sr=12000,root=220,pcm=base64.b64encode(b''.join(
        struct.pack('<h',int(2000*math.sin(2*math.pi*i*220/12000))) for i in range(12000))).decode()))
    n=next(x for x in v1['graph']['nodes'] if x['k']=='voice')
    n['p']=dict(sound='Local',root=220,level=.5,hz=220)
    (td/'old.json').write_text(json.dumps(v1))
    load('old')
    click('[data-pad="0"]');wait(280)
    check('embedded clip plays',ev("peak(finalMeter)>.001&&by('c').p.sound==='Local'"))
    export('v4')
    check('embedded bytes round trip',json.loads((td/'v4.json').read_text())['sample']==v1['sample'])
    click('#stop')

try:
    with tempfile.TemporaryDirectory() as td:run(Path(td))
finally:finish()
