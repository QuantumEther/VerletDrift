from playwright.sync_api import sync_playwright
import pathlib,os
from pathlib import Path
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu','--autoplay-policy=user-gesture-required'])
p=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
p.set_default_timeout(3500)
p.set_default_navigation_timeout(30000)
errors=[]
def err(e):
 errors.append(str(e));print('ERROR',e.stack[:450] if hasattr(e,'stack') else e)
p.on('pageerror',err)
p.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
import http.server, threading, functools
class Local(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(Path(os.getenv('APEX_ENTRY',Path(__file__).with_name('index.html'))).resolve().parent)))
threading.Thread(target=server.serve_forever,daemon=True).start()
p.goto('http://127.0.0.1:%s/%s'%(server.server_port,Path(os.getenv('APEX_ENTRY','index.html')).name))
p.wait_for_timeout(350)
ev=p.evaluate
click=p.click
wait=p.wait_for_timeout
def snap(k):
 p.screenshot(path='/tmp/new'+k+'.png')
if __name__=='__main__':
 snap('start')
 print(ev('document.body.innerText.slice(0,400)'))
 click('#sequence');wait(640)
 print(ev('[running,degree,peak(finalMeter),values.get("b")]'))
 snap('play');b.close();pw.stop()
