"""Serve just the adjacent player, on loopback, without directory listing."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import sys
import webbrowser

player=Path(__file__).resolve().with_name('APEX-Private.html')
if not player.is_file():
    player=player.with_name('index.html')
if not player.is_file():
    sys.exit('Place launch.py beside APEX-Private.html or index.html first.')


class Player(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] != '/' or self.headers.get('Host') != '127.0.0.1:'+str(self.server.server_port):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Length',str(player.stat().st_size))
        self.end_headers()
        with player.open('rb') as f:
            shutil.copyfileobj(f,self.wfile)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Player) as server:
        url='http://127.0.0.1:'+str(server.server_port)+'/'
        print(url, ' · Ctrl+C to stop',flush=True)
        if '--no-browser' not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
