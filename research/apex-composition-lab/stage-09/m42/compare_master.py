"""Compare prepared V16 texture samples against the live master import at seed 42."""
import functools
import http.server
import os
from pathlib import Path
import sys
import threading

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
os.environ.setdefault('APEX_ENTRY',str(root/'index.html'))
from pilot import *

reference=Path(os.environ['APEX_PREPARED']).resolve()
folder=Path(os.environ['APEX_MASTER']).resolve()
old_server=http.server.ThreadingHTTPServer(('127.0.0.1',0),
    functools.partial(Local,directory=str(reference.parent)))
threading.Thread(target=old_server.serve_forever,daemon=True).start()
probe="""async local=>{
  const banks=local?['foundation','extension'].map(k=>master43.banks[k].entries.map(x=>
    [x.root,x.scale||1,x.texture||x.sustain.buffer])):
    ['foundation','extension'].map(k=>reedSets.get(drivePack.identity)[k].map(x=>[x.f,x.scale,x.buffer]));
  const results=[];
  for(const entry of banks){
    const row=[];
    for(const [hz,scale,buf] of entry)row.push([hz,scale,buf.length,await BankFormat.digest(buf.getChannelData(0).buffer)]);
    results.push(row);
  }
  return results;
}"""
try:
    p.set_default_timeout(60000)
    p.goto(p.url+'?seed=42')
    click('#library')
    with p.expect_file_chooser() as picker:click('#masterPick')
    picker.value.set_files(folder)
    until('!libraryTask&&master43.banks.extension',timeout=150000)
    actual=ev(probe,True)
    alias=ev('master43.alias')
    p.goto('http://127.0.0.1:'+str(old_server.server_port)+'/'+reference.name+'?seed=42')
    ignition()
    expected=ev(probe,False)
    print('sample-identical prepared textures',[sum(a==b for a,b in zip(x,y)) for x,y in zip(actual,expected)])
    check('both banks match at fixed seed',actual==expected)
    check('legacy combined pack identity matches',ev('drivePack.identity')==alias)
finally:
    finish()
    old_server.shutdown()
