"""Run the same user-visible regression on the M3 and M3.1 HTML."""
from pilot import *
from statistics import median
import numpy as np

def read_pitch():
    wait(420)
    signal=ev("""()=>{const m=meter();m.fftSize=16384;finalMeter.connect(m);
        return new Promise(ok=>setTimeout(()=>{peak(m);finalMeter.disconnect(m);ok([...m.buf])},500))}""")
    y=np.array(signal)
    hz=np.argmax(abs(np.fft.rfft(y*np.hanning(len(y)),131072)))*ev("ctx.sampleRate")/131072
    return ev("""()=>{const n=first('voice');return {target:activeScale()?.id,visible:$('target').value,
      scaleHz:values.get(activeScale()?.id),sourceHz:n.p.root*rack.get(n.id).voice.playbackRate.value,
      nodes:g.nodes.length,links:g.links.length}}""")|dict(renderedHz=float(hz))

result={}
try:
    add('bayan');add('bayan')
    click('#del')
    click('[data-pad="2"]')
    result['pad']=read_pitch()
    with tempfile.TemporaryDirectory() as t:
        path=Path(t)/'local.json'
        click('#save');download('download',path)
        choose_project(path)
        p.keyboard.press('c')
        result['reopen']=read_pitch()
    if os.getenv('PAD_CASE'):
        choose_project(Path(os.environ['PAD_CASE']))
        click('[data-pad="2"]')
        result['legacy']=read_pitch()
    p.reload();wait(300)
    result['cycles']=ev("""async()=>{
      let results=[];
      for(let i=1;i<=30;i++){
        const start=performance.now();
        if(!insertGraph(bayan()))throw Error('Insertion failed');
        remove();
        results.push({i,nodes:g.nodes.length,links:g.links.length,rack:rack.size,ms:performance.now()-start});
        await new Promise(requestAnimationFrame)
      }
      return results
    }""")
    print(result['cycles'][0],result['cycles'][-1],median(x['ms'] for x in result['cycles']),flush=True)
    p.reload();wait(300)
    add('bayan');add('bayan')
    result['names']=ev("g.groups.map(a=>a.name)")
    click('#mixToggle')
    voice=ev('first("voice").id')
    click(f'[data-solo="{voice}"]')
    result['monitored']=ev('[...rack.values()].filter(r=>r.listening).map(r=>r.kind)')
    (proof/'defects.json').write_text(json.dumps(result,indent=2)+'\n')
    print({k:v for k,v in result.items() if k!='cycles'})
    assert all(abs(result[k][h]-80.06)<.4 for k in ['pad','reopen','legacy'] if k in result for h in ['sourceHz','renderedHz','scaleHz'])
    assert all((r['nodes'],r['links'],r['rack'])==(2,1,2) for r in result['cycles'])
    assert len(set(result['names']))==2 and result['monitored']==['filter']
finally:finish()
