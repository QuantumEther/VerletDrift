fixtures=>{
  const prior={g,plan};
  const stats={direct:0,adapter:0,explicit:0,incompatible:0},ok=[],bad=[];
  let exceptions=0;
  for(const [name,G] of Object.entries(fixtures)){
    try{compile(G);ok.push(name);}catch(e){bad.push([name,e.message]);}
  }
  for(const s of kinds)for(const o of outputs42({k:s}))for(const d of kinds)for(const i of Object.keys(ins(node(d,'bb')))){
    const a=node(s,'aa'),b=node(d,'bb');
    g=graph('Socket matrix',[a,b],[]);
    let rule;
    try{rule=connectionRule42(a,b,o,i);}
    catch(e){rule=/explicit Map Range/i.test(e.message)?'explicit':'incompatible';}
    stats[rule]++;
    try{
      plan=compile(g);
      const edit=candidate42(()=>wireCandidate42(a.id,b.id,i,o));
      if(edit.error?['direct','adapter'].includes(rule):edit.kind!==rule)
        bad.push([s,o,d,i,rule,edit.error||edit.kind]);
    }catch(e){if(s==='motor'&&d==='motor')exceptions++;else bad.push([s,o,d,i,e.message]);}
  }
  ({g,plan}=prior);
  return {stats,ok,bad,exceptions};
}
