async()=>{
  const results={},nextFrame=()=>new Promise(requestAnimationFrame);
  const stats=list=>{
    const sorted=list.sort((a,b)=>a-b);
    return {median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.ceil(sorted.length*.95)-1],max:sorted.at(-1)};
  };
  async function measure(name,count,fn){
    const rows=[];
    for(let i=0;i<count;i++){
      const frame=await nextFrame(),t=performance.now(),a={...routingStats431};
      fn(i);
      const ms=performance.now()-t,b={...routingStats431};
      rows.push({ms,solver:b.solveMs-a.solveMs,solves:b.solves-a.solves,changed:b.changed-a.changed,
        cards:document.querySelectorAll('.node,.portal44').length,cables:document.querySelectorAll('.hit,.bindingPath44').length,
        frame:(await nextFrame())-frame});
    }
    results[name]=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,stats(rows.map(r=>r[k]))]));
  }
  const graphBefore=snapshot(),history=history9.length,counters={...calls44};
  await measure('initial',1,()=>toggle44('reeds'));
  toggle44('reeds');
  await measure('expandCollapse',100,()=>{toggle44('reeds');toggle44('reeds');});
  await measure('enterReturn',15,()=>{enterGroup('reeds');home();});
  results.stable=graphBefore===snapshot()&&history9.length===history&&calls44.compile===counters.compile&&
    calls44.rack===counters.rack&&document.querySelectorAll('.hit').length===routeState431().edges.size;
  toggle44('reeds');
  await measure('trace',10,()=>{tracePort44('reeds/p3');endTrace44();});
  for(const mode of ['live','release','frozen']){
    routePrefs431({mode});
    for(const id of ['primary','reeds','car']){
      const n=viewBy(id),el=document.querySelector('[data-node="'+id+'"]');
      await measure(mode+'-'+id,10,i=>{
        n.x+=i%2?-8:8;el.style.left=n.x+'px';
        updateRouting431({moved:id,preview:mode==='release'});
      });
      updateRouting431({moved:id});
    }
  }
  routePrefs431({layout:true});
  await measure('locked',5,()=>{enterGroup('reeds');home();});
  const idle=routingStats431.solves;
  for(let i=0;i<15;i++)await nextFrame();
  results.idle=routingStats431.solves-idle;
  for(const count of [10,30,60,90,96]){
    const patch=count===10?drive42('six'):drive42(count>=60?'shared':'drive');
    if(count===10){
      patch.groups=[{id:'mini',name:'Pair',icon:'wave',members:['low','high','hands'],exposed:[],x:450,y:900}];
      captureInterface42(patch,patch.groups[0]);
    }
    while(patch.nodes.length<count){
      const i=patch.nodes.length;
      patch.nodes.push(Object.assign(node('constantRatio','extra'+i),{x:i%9*210,y:1900+160*Math.floor(i/9)}));
    }
    replaceGraph(patch);
    await measure('scale'+count,5,()=>{for(const a of g.groups)toggle44(a.id);for(const a of g.groups)toggle44(a.id);});
  }
  return results;
}
