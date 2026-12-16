"""Export generated-only editable example files from the prototype runtime."""
import json
import os
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
os.environ['APEX_ENTRY'] = str(root / 'index.html')
from pilot import *

out=Path(sys.argv[1]).resolve()
if any((p/'.git').is_file() or (p/'.git/HEAD').exists() for p in [out,*out.parents]):
    raise ValueError('Export release examples outside Git')
out.mkdir(parents=True,exist_ok=True)
try:
    data=ev("""()=>Object.fromEntries(Object.keys(examples42).map(id=>[id,{
        format:'APEX09',version:5,graph:drive42(id),degree:0,volume:1,loop:false,reedSet:'generated',sample:null,
        cockpit:{tray:'',preferredBank:null,preferredEngine:null,fold:false}}]))""")
    for name,obj in data.items():
        (out/(name+'.json')).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
        print(name,len(obj['graph']['nodes']),len(obj['graph']['links']))
finally:
    finish()
