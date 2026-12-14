"""Optional live transfer check. Set STAGE08_DIR to the extracted Stage 08 distribution root."""
from tests import *
from functools import partial
import http.server,threading
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
with tempfile.TemporaryDirectory() as d:
 p.click('[data-pad="2"]');wait(160);click('#stop')
 save('bridge',d+'/rast.json')
 open_factory('filter');save('bridge',d+'/filter.json')
 httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=os.environ['STAGE08_DIR']))
 threading.Thread(target=httpd.serve_forever,daemon=True).start()
 p.goto(f'http://127.0.0.1:{httpd.server_port}/research/apex-composition-lab/stage-08/')
 p.wait_for_function('window.stage08?.studio && document.getElementById("loading").hidden',timeout=15000)
 for k in ['rast','filter']:
  click('#open');p.set_input_files('[aria-label="Open JSON file"]',d+'/'+k+'.json')
  p.locator('.inst-dialog').get_by_role('button',name='Open file',exact=True).click()
  wait(540)
  print(k,ev('[stage08.studio.data().name,stage08.studio.nodes().size,stage08.studio.readCollection("e3-degree-select")?.value]'))
  ok(k,ev('stage08.studio.nodes().size')==(25 if k=='rast' else 5))
  if k=='rast':
   ok('Rast degree 3',abs(ev('stage08.studio.readCollection("e3-degree-select")?.value')-65.4063913*2**(350/1200))<.001)
 ok('no browser errors',not errors)
 httpd.shutdown()
b.close();pw.stop()
