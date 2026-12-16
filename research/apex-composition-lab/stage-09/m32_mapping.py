"""C1 mapping, retained manual bounds and synchronized signed gesture traces."""
from pilot import *
import math

try:
    results=ev("""()=>{
      const G=factory('rast');sourceBy(G,'b').p.root=C1;
      G.nodes.push(node('gain','trim'));
      G.links=G.links.filter(l=>l.b!=='e');
      G.links.push(link('d','trim','In'),link('trim','e','In'));
      replaceGraph(G);connect('b','trim','Level');
      const id=first('map').id;
      const samples=Array.from({length:8},(_,i)=>{one(i);return [values.get('b'),values.get('trim'),values.get('c')]});
      return {id,samples,range:[by(id).p.min,by(id).p.max]};
    }""")
    assert all(abs(f-h)<1e-8 for f,_,h in results['samples'])
    assert results['samples'][0][1]==0 and results['samples'][-1][1]==1
    assert all(a[1]<b[1] for a,b in zip(results['samples'],results['samples'][1:]))
    mid=results['id']
    select_node(mid)
    field('min',58);field('max',37)
    assert ev("first('map').p.autoIn===false")
    restored=ev("""id=>{
      change(()=>g.links=g.links.filter(l=>l.b!==id));
      connect('b',id,'Value');
      undo();undo(true);
      const data=copy(pack());loadPatch(data);
      const m=by(id);one(0);const low=values.get('trim');one(7);
      return [m.p.min,m.p.max,low,values.get('trim')]
    }""",mid)
    assert restored==[58,37,1,0],restored
    select_node(mid)
    assert 'Saturated' in p.locator('#mapClamp').inner_text()
    click('#fitInput')
    assert ev("Math.abs(first('map').p.min-C1)<1e-9&&first('map').p.autoIn")
    results['manualReversed']=restored
    trace=ev("""()=>{
      const points=[[0,0],[100,0],[200,1],[300,1],[400,0],[450,0],[500,1],
        [550,1],[600,0],[700,0],[800,.1],[1000,0],[1100,0],[1150,1],[1200,1]];
      const render=(source)=>{
        const k=(type,id,p)=>node(type,id,p);
        const G=graph('Signed rate',[k(source,'ped'),k('rate','der'),
          k('edge','attack',{limit:2,cool:.32}),k('edge','lift',{limit:2,cool:.32,release:true}),
          k('voice','p',{sound:'Blip'}),k('voice','r',{sound:'Blip'}),k('mix','sum'),k('out','end'),
          ...Object.keys(rateModes).map(mode=>k('map',mode,{min:mode==='signed'?-10:0,max:10,lo:0,hi:1,rateMode:mode})),
          k('map','legacy',{min:0,max:10,lo:0,hi:1})
        ],[link('ped','der','Input'),link('der','attack','Rate'),link('der','lift','Rate'),
          link('attack','p','Strike'),link('lift','r','Strike'),link('p','sum','A'),link('r','sum','B'),link('sum','end','In'),
          ...[...Object.keys(rateModes),'legacy'].map(id=>link('der',id,'Value'))]);
        replaceGraph(G);play();const initial=performance.now()+500;
        const rows=points.map(([ms,pedal])=>{
          by('ped').p.test=pedal;compute(initial+ms);
          const snap=Object.fromEntries(['der','signed','press','release','magnitude','legacy'].map(id=>[id,values.get(id)]));
          return {ms,pedal,rate:snap.der,signed:snap.signed,pressOnly:snap.press,releaseOnly:snap.release,
            magnitude:snap.magnitude,legacy:snap.legacy,press:values.get('attack'),release:values.get('lift'),
            pressVoice:!!rack.get('p').voice,releaseVoice:!!rack.get('r').voice};
        });
        stop();return rows;
      };
      const ramp=(dt,rise)=>{
        const rate=ApexTemporal.create({op:'rate',unit:'ratio',quantity:'Proportion'});
        const xs=Array.from({length:Math.ceil(rise/dt)+2},(_,i)=>rate.step(Math.min(1,i*dt/rise),i*dt)||0);
        return Math.max(...xs);
      };
      return {traces:Object.fromEntries(['throttle','brake','clutch'].map(k=>[k,render(k)])),
        frameRates:[30,60,120,240].map(f=>[f,ramp(1000/f,100),ramp(1000/f,1000/f)])};
    }""")
    for rows in trace['traces'].values():
        idx={r['ms']:r for r in rows}
        assert [idx[i]['rate'] for i in [100,200,400,500,600,800,1150]]==[0,10,-10,20,-20,1,20]
        assert idx[100]['signed']==.5 and idx[100]['releaseOnly']==0
        assert idx[400]['releaseOnly']==1 and idx[400]['pressOnly']==0 and idx[400]['magnitude']==1
        assert idx[600]['signed']==0 and idx[500]['signed']==1 and idx[600]['legacy']==0
        assert [r['ms'] for r in rows if r['press']]==[200,1150]
        assert [r['ms'] for r in rows if r['release']]==[400]
        assert idx[200]['pressVoice'] and idx[400]['releaseVoice']
    for hz,fixed,jump in trace['frameRates']:
        assert math.isclose(fixed,10) and math.isclose(jump,hz)
    results.update(trace)
    print(results,flush=True)
    (proof/'mapping.json').write_text(json.dumps(results,indent=2)+'\n')
finally:finish()
