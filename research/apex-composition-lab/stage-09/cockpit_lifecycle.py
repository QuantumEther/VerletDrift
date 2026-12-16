"""Exercise graph transactions and actual running Web Audio resources."""
from pilot import *
dev=p.context.new_cdp_session(p)
def census():
    wait(360)
    dev.send('HeapProfiler.collectGarbage')
    return ev("""()=>({nodes:g.nodes.length,links:g.links.length,rack:rack.size,
      active:[...rack.values()].filter(r=>r.voice||r.gen).length,
      bank:[...rack.values()].reduce((n,r)=>n+(r.bankVoices?.size||0),0),
      pins:g.pins?.length||0,history:history9.length,
      rpm:vehicle.rpm,gear:vehicle.gear,master:peak(finalMeter)})""") | dev.send('Runtime.getHeapUsage')

try:
    open_road()
    start()
    ev("""()=>{
      window.original=[engineSession,engineFrame,rack.get("car"),currentBus];
      window.eraseGroup=id=>{select(id);remove()};
      window.insertKey=k=>{if(!insertGraph(instrumentRecipe(k)))throw Error('insert '+k);return g.groups.at(-1).id};
      window.sameDrive=()=>original.every((x,i)=>x===[engineSession,engineFrame,rack.get("car"),currentBus][i]);
    }""")
    data={'start':census()}
    for name,count in [('bayan',100),('pitch',40),('pan',40),('mixed',20)]:
        for i in range(count//10):
            ev("""async k=>{
              for(let j=0;j<10;j++){
                const list=k==='mixed'?['pitch','bayan','pan','pitch','pan'].map(insertKey):[insertKey(k)];
                if(k==='bayan')one(j%6);
                if(k==='mixed')list.splice(1,0,list.pop());
                for(const id of list)eraseGroup(id);
                if(g.nodes.length!==2||g.links.length!==1||rack.size!==2||!sameDrive()||srcOf('final','In').id!=='car')throw Error(JSON.stringify(g));
                await new Promise(requestAnimationFrame)
              }
            }""",name)
            if i in [2,5,9,count//10-1]:data[f'{name}-{10*(i+1)}']=census()
    print(data,flush=True)
    assert all(r['nodes']==2 and r['links']==1 and r['rack']==2 and not r['active'] and not r['bank'] and r['gear']==2 and r['master']>1e-5 for r in data.values())
    (proof/'lifecycle.json').write_text(json.dumps(data,indent=2)+'\n')
    a=add('bayan')
    click('#inside [data-pin$="-level"]')
    b2=add('bayan')
    p.select_option('#sharePitch',index=0)
    click('[data-pad="2"]')
    check('shared tuning',ev("playableScales().length===1&&g.nodes.filter(n=>n.k==='voice').every(n=>values.get(n.id)>79)"))
    select_node(a);click('#del')
    wait(280)
    check('shared survives',ev("sameDrive()&&g.groups[0].name==='Bayan 2'&&!g.pins.length&&peak(rack.get(first('voice').id).meter)>.001"))
    click('#undo');check('undo pins',ev('g.pins.length===1&&g.groups.length===2'))
    click('#redo');check('redo',ev("g.groups.length===1&&g.padTarget===first('scale').id"))
    select_node(b2);click('#del')
    check('last user',ev("sameDrive()&&g.nodes.length===2"))
    # Two separate Maqam nodes driven by the same keyboard.
    check('shared keys',ev("""()=>{
      const a=insertKey('bayan'),b=insertKey('bayan'), second=playableScales()[1];
      connect(first('keys').id,second.id,'Degree');
      one(3);eraseGroup(a);
      return srcOf(second.id,'Degree')===first('keys')&&values.get(first('voice').id)>85
    }"""))
    check('disconnected work',ev("""()=>{
      const v=first('voice'),s=first('scale');
      change(()=>g.links=g.links.filter(l=>l.a!==s.id));
      return !activeScale()&&!g.padTarget&&$('padToggle').disabled&&by(s.id)&&!rack.get(v.id).voice
    }"""))
    click('#undo')
    check('restore pads',ev("!!activeScale()&&sameDrive()"))
    check('retained hand-built and edited mixer',ev("""()=>{
      const m=first('mix');
      change(()=>{m.p.a=.6;g.nodes.push(node('keys','draft'))});
      eraseGroup(g.groups[0].id);
      return by('draft')&&by(m.id)?.p.a===.6&&srcOf('final','In')===m&&sameDrive()
    }"""))
    check('shared processor input and pin',ev("""()=>{
      const id=insertKey('bayan'), v=first('voice');
      change(()=>{g.nodes.push(node('filter','custom'));g.pins.push({id:v.id,key:'level'})});
      connect(v.id,'custom','In');eraseGroup(id);
      return srcOf('custom','In')===v&&scaleFor(v)&&g.pins.length===1&&sameDrive()
    }"""))
    click('#stop');wait(250)
    p.reload();wait(300)
    open_road()
    check('reopen & remove',ev("""()=>{
      insertGraph(bayan());loadPatch(copy(pack()));select(g.groups[0].id);remove();
      return g.nodes.length===2&&g.links.length===1
    }"""))
    check('no output at start',ev('()=>{replaceGraph(factory("blank"));insertGraph(bayan());remove();return !g.nodes.length&&!g.links.length}'))
    ev("replaceGraph(directProject())")
    check('nonunity survivor',ev("""()=>{
      insertGraph(bayan());change(()=>removeNodes(['car']));
      return first('mix').p.b===.32 && srcOf('final','In')===first('mix')
    }"""))
finally:finish()
