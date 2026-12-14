"""Measure a 500-file generated directory using the ordinary picker."""
from tests import *
import struct,wave
import numpy as np
from demo_bank import tone

try:
 with tempfile.TemporaryDirectory() as td:
  folder=Path(td)/'500 short stereo notes'
  folder.mkdir()
  for i in range(500):
   tone(folder/f'C2 v96 rr{i}.wav',36,i%5,seconds=.105+i/12000)
  click('#library')
  ev("""()=>{
    window.loadFrames=[];
    let last=performance.now();
    function frame(t) {
      loadFrames.push(t-last);last=t;
      if (!window.endLoadProbe) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }""")
  with p.expect_file_chooser() as picker:click('#bankPick')
  picker.value.set_files(str(folder))
  p.wait_for_function('!libraryTask&&libraryBanks.size===1',timeout=120000)
  data=ev("""()=>{
    window.endLoadProbe=true;
    const bank=[...libraryBanks.values()][0];
    return {readiness:libraryReport,frames:loadFrames.slice(2),bytes:libraryBytes(),count:bank.entries.length,
        nodes:g.nodes.length,uiOptions:document.querySelectorAll('.library-choices button').length};
  }""")
  assert data['count']==500 and data['nodes']==5 and data['uiOptions']==3 and not errors
  frames=data.pop('frames')
  data['frameP95Ms']=float(np.percentile(frames,95))
  data['maxFrameMs']=max(frames)
  print(data)
  Path('/tmp/m2-load-benchmark.json').write_text(json.dumps(data,indent=2))
finally:
 b.close()
 pw.stop()
