({old})=>{
  const results={};
  function shape(depth,shared){
    const nodes=[node(shared?'addCents':'constantHz','base')],links=[];
    let prev='base';
    for(let i=0;i<depth;i++){
      const n=node(shared?'addCents':'transpose','n'+i);
      nodes.push(n);links.push(link(prev,n.id,shared?'A':'Pitch'));
      if(shared)links.push(link(prev,n.id,'B'));
      prev=n.id;
    }
    if(shared){nodes.push(node('transpose','pitch'));links.push(link(prev,'pitch','Interval'));prev='pitch';}
    nodes.push(node('noteMode','note'));links.push(link(prev,'note','Pitch'));
    return graph('Compare edit latency',nodes,links);
  }
  function audioGraph(parallel){
    const nodes=[],links=[];
    let last;
    for(let i=0;i<79;i++){
      const n=node(parallel?(i<40?'voice':'mix'):(i?'filter':'osc'),'a'+i);
      nodes.push(n);
      if(parallel&&i>=40){links.push(link(i===40?'a0':'a'+(i-1),n.id,'A'),link('a'+(i-39),n.id,'B'));}
      if(!parallel&&last)links.push(link(last,n.id,'In'));
      last=n.id;
    }
    nodes.push(node('out','final'));links.push(link(last,'final','In'));
    return graph('Compare replace latency',nodes,links);
  }
  function summarize(values){
    const sorted=values.slice().sort((a,b)=>a-b);
    return {n:sorted.length,median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.ceil(sorted.length*.95)-1],max:sorted.at(-1),values};
  }
  for(const [name,patch] of Object.entries({linear16:shape(16,false),shared8:shape(8,true),...(old?{}:{linear90:shape(90,false),shared50:shape(50,true),drive:drive42()})})){
    replaceGraph(patch);
    const times=[],searches=[];
    for(let i=0;i<(old?5:21);i++){
      const count=routingStats431.searches,t=performance.now();
      change(()=>g.nodes.push(node('constantRatio','spare')));
      const ms=performance.now()-t;
      if(i){times.push(ms);searches.push(routingStats431.searches-count);}
      undo();
    }
    results[name]={total:summarize(times),searches};
  }
  for(const [name,make] of [['voice80',()=>audioGraph(true)],['chain80',()=>audioGraph(false)],['chain95',()=>shape(93,false)]]){
    const compileTimes=[],replaceTimes=[];
    for(let i=0;i<16;i++){
      const G=make(), t=performance.now();compile(G);const c=performance.now();
      replaceGraph(G);const r=performance.now();
      if(i){compileTimes.push(c-t);replaceTimes.push(r-c);}
    }
    results[name]={compile:summarize(compileTimes),replace:summarize(replaceTimes)};
  }
  return results;
}
