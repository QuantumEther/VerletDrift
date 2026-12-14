"""Generate and reopen an actual version 1 file from the unmodified prototype."""
from tests import *
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread

source=Path(os.environ['APEX_ORIGINAL']).resolve()
ref=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(source.parent)))
Thread(target=ref.serve_forever,daemon=True).start()
p.set_default_timeout(12000)
try:
 with tempfile.TemporaryDirectory() as d:
  url=p.url
  p.goto(f'http://127.0.0.1:{ref.server_port}/'+source.name)
  open_factory('drive')
  click('[data-node="h"] .title')
  bound=p.get_by_label('High',exact=True)
  bound.fill('3400');bound.press('Enter')
  file=d+'/v1.json'
  save('download',file)
  old=json.load(open(file))
  assert old['version']==1
  p.goto(url)
  restore(file)
  assert ev('!running && !ctx')
  assert ev('g')==old['graph']
  click('#go')
  assert peak()>.001
  save('download',d+'/v2.json')
  new=json.load(open(d+'/v2.json'))
  assert new['version']==2 and new['graph']==old['graph']
  click('#stop')
  # Validate cancellation during host preparation and repeated startup.
  open_factory('live');click('#go');click('#stop');wait(2200)
  assert ev('!running&&!busy&&!rack.size&&vehicle.mode==="off"') and peak()<1e-5
  for i in range(2):
   click('#go')
   p.wait_for_function('vehicle.mode==="running"',timeout=22000)
   wait(400)
   assert ev('engineFrame.audio.context===ctx && rack.size===5 && !!rack.get("reed").voice')
   assert peak()>.001
   click('#stop');wait(410)
   assert peak()<1e-5 and ev('!running&&!rack.size&&!vehicle.rawThrottle')
  assert ev('document.querySelectorAll("#powertrain").length===1')
  print('Version 1 import, edited graph, version 2 export, startup cancellation and two restarts passed')
  assert not errors,errors
finally:
 ref.shutdown()
 b.close();pw.stop()
