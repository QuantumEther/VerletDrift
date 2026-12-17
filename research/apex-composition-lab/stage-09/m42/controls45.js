function publishedControls45(preferred) {
  const preferredGroup = assembly(preferred) || containerOf(preferred);
  const targets = [];
  for (const group of g.groups || []) for (const p of group.interface || []) {
    const n = by(p.n);
    if (p.dir !== 'in' || !numericDomains42.has(ins(n)[p.port])) continue;
    targets.push({ key:group.id+'/'+p.id, n, port:p.port, group, label:groupDisplay(group)+' / '+p.label });
  }
  for (const n of g.nodes) {
    if (containerOf(n.id)) continue;
    for (const port of Object.keys(ins(n))) {
      if (!numericDomains42.has(ins(n)[port])) continue;
      targets.push({key:n.id+'/'+port,n,port,label:graphTitle(n)+' / '+port});
    }
  }
  if (!targets.length || by(preferred)?.k === 'coupling' ||
      (preferredGroup && !targets.some(t=>t.group===preferredGroup))) return false;
  const chosen = targets.find(t=>t.group===preferredGroup && t.group) ||
    targets.find(t=>t.n.id===preferred) || targets[0];
  const sources = [...pedals.filter(k=>k!=='motor').map(k=>({key:k, label:spec[k][0], kind:k}))];
  for (const n of g.nodes.filter(n=>!containerOf(n.id)&&!pedals.includes(n.k))) {
    for (const port of outputs42(n)) {
      if (numericDomains42.has(endpoint(g,n,undefined,port))) sources.push({key:n.id+'/'+port,label:graphTitle(n)+' · '+titlePort42(n,port),id:n.id,port});
    }
  }
  if (!sources.length) return false;
  show('Control existing',
    dropdown('publishedTarget','Destination',Object.fromEntries(targets.map(t=>[t.key,t.label+' · '+ins(t.n)[t.port]])),chosen.key)+
    dropdown('publishedSource','Source',Object.fromEntries(sources.map(t=>[t.key,t.label])),sources[0].key)+
    '<label><input id="publishedMap" type="checkbox" checked> Insert editable Map Range</label>'+
    '<div class="row" id="publishedBounds"><label class="field">Output low<input id="publishedLow" type="number" step="any"></label>'+
    '<label class="field">Output high<input id="publishedHigh" type="number" step="any"></label></div>'+
    '<p id="publishedPreview" aria-live="polite"></p><button class="mint wide" id="applyPublished">Connect</button>');
  const target = () => targets.find(t=>t.key===$('publishedTarget').value);
  const input = () => sources.find(s=>s.key===$('publishedSource').value);
  function refresh(reset) {
    const {n,port,label} = target();
    const l = inputLink42(n.id,port);
    const unit = ins(n)[port];
    if (reset) {
      const [lo,hi] = unit==='cents' && input().kind==='speed' ? [0,700] : destRange(n,port);
      $('publishedLow').value=lo;
      $('publishedHigh').value=hi;
    }
    $('publishedBounds').hidden=!$('publishedMap').checked;
    $('publishedPreview').textContent = label+' · '+unit+'. '+(l ?
      'Replace '+graphTitle(by(l.a))+' · '+titlePort42(by(l.a),sourcePort(l))+'.' :
      'Current local setting: '+inputPolicy42(n,port)+'.')+
      ' Other inputs retain their connections.';
    $('applyPublished').textContent=l?'Replace driver':'Connect source';
  }
  $('publishedTarget').onchange=()=>refresh(true);
  $('publishedSource').onchange=()=>refresh(true);
  $('publishedMap').onchange=()=>refresh(false);
  $('applyPublished').onclick=()=>{
    const t=target(), s=input();
    const lo=$('publishedLow').valueAsNumber, hi=$('publishedHigh').valueAsNumber, map=$('publishedMap').checked;
    const candidate=candidate42(()=>{
      const dest=by(t.n.id), unit=ins(dest)[t.port], owner=containerOf(dest.id), anchor=owner||dest;
      let src=s.id?by(s.id):first(s.kind), port=s.port||'out';
      if (!src) {
        src=node(s.kind,newid());src.auto='support';
        placeControl(src,anchor.x-452,anchor.y);g.nodes.push(src);
      }
      if (map) {
        const [min,max]=socketRange(dest,t.port,'permitted');
        if (![lo,hi].every(v=>Number.isFinite(v)&&v>=min&&v<=max))
          throw Error('Enter '+unit+' bounds between '+min+' and '+max+'.');
        if (src.id===dest.id) throw Error('Choose a different source.');
        const m=node('map',newid(),{unit,lo,hi,autoIn:true,autoOut:false});
        m.auto='support';placeControl(m,anchor.x-226,anchor.y);fitMapInput(m,src);
        g.nodes.push(m);
        wireCandidate42(src.id,m.id,'Value',port);
        src=m;port='out';
      }
      wireCandidate42(src.id,dest.id,t.port,port);
      selected=src.id;
    });
    if (candidate.error) {$('publishedPreview').textContent=candidate.error;return;}
    if (applyCandidate42(candidate)) {closeModal();focusNode(selected);}
  };
  refresh(true);
  return true;
}
