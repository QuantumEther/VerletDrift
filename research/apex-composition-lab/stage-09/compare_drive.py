"""Private component comparison. Run from a checkout with APEX_ENTRY and M3_PROOF outside Git."""
import base64, json, os, re, subprocess
from pathlib import Path
import numpy as np

out=Path(os.environ['M3_PROOF']).resolve()
if any((d/'.git').is_file() or (d/'.git/HEAD').exists() for d in [out,*out.parents]):
    raise ValueError('Comparison recordings must stay outside Git.')
from pilot import p,click,ev,until,finish

def historical():
    s=subprocess.check_output(['git','show','368727dc3763caa26d45976a26d36850a51a983d:research/apex-composition-lab/stage-06/index.html']).decode()
    def part(a,b):
        i=s.index(a)
        return s[i:s.index(b,i)]
    page=json.loads(re.search(r'^  iframe.srcdoc=(.*);',s,re.M)[1])
    code=page.split('const worklet=`',1)[1].split('`;',1)[0]
    cabin=part('const cabinSources =','const railPositions=')+'''
    const acousticScene={enabled:false},cabinDb=db=>10**(db/20);
    '''+part('function cabinPath(', 'function cabinMode()')
    control="""
    const STATE={mode:'running'}, runtimeInspector=null, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
    const wireRead=k=>({ebLevel:.35,ebDetune:0,unifiedFill:.72})[k];
    const $=k=>({checked:k!=='eb10WetSolo',value:({ebRatio:4,ebCyl:4,ebMode:'track'})[k]});
    const eb7Shared=()=>null, ebNote=()=>'',specRegister=()=>{};
    const EB={bank:left.map(a=>({...a,buffer:a.base})),bus:low,last:0,voice:null,retiring:new Set(),quant:null};
    const EB5={bank:EB.bank,cache:new Map(EB.bank.map((a,i)=>[a,left[i]]))};
    const RB={bank:new Map(right.map((a,i)=>[i,{...a,b:a.buffer}]))};
    const UNI={voices:new Map(),last:0,bank:RB.bank,bus:high,quant:null,anchor:null};
    const Math=Object.create(globalThis.Math);
    """+part('function ebStopVoice(', 'function ebReset(')+part('function eb5Selected(', 'function eb5Build(')
    control+=part('function foundationUpdate(', "$('ebFile').addEventListener")
    control+=re.search(r'function coastSmooth.*',s)[0]+'\n'+part('function extensionGain(', 'function limiterAmount(')
    control+="""
    return (state,time)=>{
      Object.assign(STATE,state);
      Math.random=rng[0];foundationUpdate(time);
      Math.random=rng[1];extensionUpdate(time);
      return [EB.voice.anchor.f*EB.voice.rate,UNI.target,UNI.level,EB.voice.anchor.f,UNI.anchor.f];
    };
    """
    return dict(worklet=code,cabin=cabin,control=control)

def run():
    p.goto(p.url+'?seed=42')
    click('#go')
    until('vehicle.mode==="running"',timeout=60000)
    click('#go')
    if os.environ.get('M42_COMPARE') == '1':
        source=Path('compare_drive.js').read_text()
        marker='  function engine(code) {'
        assert source.count(marker)==1
        source=source.replace(marker,'  const m42 = benchTargets42(trace);\n'+marker)
        marker='      const v = reedControl(s.rpm, s.throttle, defaults.coupling, prepared.foundation, q, cents);'
        assert source.count(marker)==1
        source=source.replace(marker,'      const v = m42[i];')
        p.add_script_tag(content=Path('m42/bench.js').read_text()+'\n'+source)
    else:
        p.add_script_tag(path='compare_drive.js')
    musical=os.environ.get('M41_MUSICAL') == '1'
    meta=ev('([ref,musical])=>compareDrive(ref,musical)',[historical(),musical])
    print('Rendered',meta['sr'],meta['frames'],flush=True)
    def channel(i,j):
        encoded=ev("""([i,j])=>{
          const x=new Uint8Array(comparison[i].pcm[j].buffer);
          let s='';for(let k=0;k<x.length;k+=16384)s+=String.fromCharCode(...x.subarray(k,k+16384));
          return btoa(s);
        }""",[i,j])
        return np.frombuffer(base64.b64decode(encoded),'<f4')
    pcm=np.array([[channel(i,j) for j in range(6)] for i in range(3)])
    if musical:
        np.savez(out/'road.npz',pcm=np.array([channel(1,6),channel(1,7)]))
        assert np.array_equal(pcm[0,0],pcm[1,0]) and np.array_equal(pcm[0,0],pcm[2,0])
        assert np.max(np.abs(pcm[0,1:3]-pcm[1,1:3]))<1e-6
        assert np.max(np.abs(pcm[0,1:3]-pcm[2,1:3]))>1e-4
    assert np.isfinite(pcm).all()
    np.savez(out/'renders.npz',pcm=pcm)
    (out/'trace.json').write_text(json.dumps(meta))
try: run()
finally: finish()
