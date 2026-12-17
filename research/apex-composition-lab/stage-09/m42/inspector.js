const numericSettings42 = {
  hz: ['Pitch · Hz', .1], value: ['Ratio', .01], slip: ['Signed test slip', .01],
  cylinders: ['Synthesis cylinders', 1], harmonic: ['Harmonic', .1],
  interval: ['Local interval · cents', 1], pivot: ['Fold floor · Hz', 1],
  minimum: ['Floor', .01], maximum: ['Ceiling', .01], exponent: ['Exponent', .01],
  a: ['Local A · ratio', .01], b: ['Local B · ratio', .01], gain: ['Local gain', .01],
  fill: ['Fill', .01], level: ['Register trim', .01]
};
const settings42 = {
  constantHz: ['hz'], constantRatio: ['value'], slipTest: ['slip'], firing: ['cylinders','harmonic'],
  transpose: ['hz','interval'], octave: ['pivot'], pressureCurve: ['minimum','maximum','exponent'],
  ratioProduct: ['a','b','gain'], reedFill: ['fill'], reedSample: ['hz','gain','level']
};
const switches42 = { octave: ['fold','Fold octaves'], noteMode: ['notes','Quantize notes'], pressureCurve: ['bypass','Bypass · unity'] };
const localSettings42 = {
  transpose: { Pitch: 'hz', Interval: 'interval' }, ratioProduct: { A: 'a', B: 'b' },
  reedSample: { Pitch: 'hz', Gain: 'gain' }
};
function inputPolicy42(n, port) {
  const key = localSettings42[n.k]?.[port];
  if (key) return n.p[key];
  if (port === 'Bank') return n.k === 'reedSample' ? 'Local bank selection' : 'Historical missing-bank fallback';
  if (port === 'Enable') return true;
  if (n.k === 'pressureCurve' || n.k === 'absoluteSlip' || port === 'RPM') return 0;
  return 'Required';
}
function controls42(n, cable) {
  if (cable) {
    const source = sourcePort(cable), to = by(cable.b);
    return section('Cable signal') +
      diag('Source socket', esc(graphTitle(n) + ' · ' + titlePort42(n, source))) +
      diag('Type', esc(unitLabel(endpoint(g, n, undefined, source)))) +
      '<button data-open-target42="' + to.id + '">Open ' + esc(graphTitle(to)) + '</button>';
  }
  if (n.k==='motor') return '<button id="followEngine43" class="wide">Follow master recording</button><button id="pinDemo43" class="wide">Use generated engine</button>';
  if (!prototypeSpecs[n.k]) return '';
  const p = n.p, toggle = switches42[n.k];
  const fields = (settings42[n.k] || []).map((k) => {
    const [label, step] = numericSettings42[k];
    return field(k, label, p[k], ...limits[k], step);
  });
  if (toggle) fields.push(dropdown('toggle42', toggle[1], {off:'Off', on:'On'}, p[toggle[0]] ? 'on' : 'off'));
  if (n.k === 'roots' || n.k === 'reedSample') {
    fields.push(dropdown('profile42', 'Register profile', {foundation:'Foundation · 35 cent hold',extension:'Extension · 18 cent hold'}, p.profile));
    const choices = {generated:'Generated sustain'};
    if (drivePack) choices[drivePack.identity] = 'Prepared V16';
    for (const bank of libraryBanks.values()) if (compatibleReeds(bank).length) choices[bank.id] = bank.name;
    choices[p.collection] ??= 'Missing bank';
    const connected=n.k==='reedSample' && srcOf(n.id,'Bank');
    fields.push(dropdown('collection42', connected ? 'Local fallback if disconnected' : 'Local sustain bank',
      {follow43:'Follow master',...choices}, p.masterPolicy==='follow'?'follow43':p.collection));
    fields.push('<button class="wide" id="relink42">Relink bank in Library</button>');
  }
  fields.push(section('Inputs and outputs'));
  for (const [port, type] of Object.entries(ins(n))) {
    const connected = inputLink42(n.id, port);
    const local = inputPolicy42(n, port);
    fields.push(diag(esc(port + ' · ' + unitLabel(type)), '—', 'in42-' + Object.keys(ins(n)).indexOf(port)));
    if (connected) {
      fields.push('<button class="wide" data-open-wire42="' + g.links.indexOf(connected) + '">Inspect ' +
        esc(graphTitle(by(connected.a)) + ' → ' + port) + '</button>');
    }
    fields.push('<small>' + esc((connected ? 'Disconnect → ' : 'Default · ') +
      (typeof local === 'string' ? local : format42(local, type))) + '</small>');
  }
  for (const port of outputs42(n)) fields.push(diag(titlePort42(n, port), '—', 'out42-' + port));
  if (n.k === 'reedSample') fields.push(diag('Playback target', '—', 'rate42'));
  const consumers = g.links.filter((l) => l.a === n.id);
  for (const l of consumers) fields.push('<button class="wide" data-open-wire42="' + g.links.indexOf(l) +
    '">' + esc(titlePort42(n, sourcePort(l)) + ' → ' + graphTitle(by(l.b)) + ' · ' + l.i) + '</button>');
  return fields.join('');
}
function bindInspector42(n, bind) {
  const toggle = switches42[n.k];
  if (toggle) bind('toggle42', (x) => { n.p[toggle[0]] = x === 'on'; });
  bind('collection42', (x) => {
    if(x==='follow43'){n.p.masterPolicy='follow';followNode43(n);}
    else{n.p.collection=x;pin43(n);}
  });
  bind('profile42', (x) => { n.p.profile = x; followNode43(n); });
  if ($('followEngine43')) $('followEngine43').onclick=()=>change(()=>{n.p.masterPolicy='follow';followNode43(n);});
  if ($('pinDemo43')) $('pinDemo43').onclick=()=>change(()=>{n.p.source=copy(demoSource);n.p.dg=false;pin43(n);});
  if ($('relink42')) $('relink42').onclick = () => openLibrary();
  for (const el of all('[data-open-wire42]', $('inside'))) el.onclick = () => {
    const cable = g.links[+el.dataset.openWire42];
    showDriveNode(cable.a);
    select(cable.a,cable);
  };
  for (const el of all('[data-open-target42]', $('inside'))) el.onclick = () => showDriveNode(el.dataset.openTarget42);
}
function refreshInspector42(n) {
  if (!prototypeSpecs[n.k] && !wireSel) return;
  const set = (id, text) => { const e = $(id); if (e && e.textContent !== text) e.textContent = text; };
  if (wireSel) {
    const port = sourcePort(wireSel), t = endpoint(g,n,undefined,port);
    if (t !== 'Audio') set('receiving', value42(n.id,port)===bypass45?'Bypassed · receiver policy':format42(value42(n.id,port),t));
    return;
  }
  Object.entries(ins(n)).forEach(([port,type],i) => {
    const fallback = inputPolicy42(n,port);
    const l = inputLink42(n.id,port), raw=l&&value42(l.a,sourcePort(l));
    const local=typeof fallback==='string'?undefined:fallback;
    const v = port==='Pitch'?pitch45(n):from42(n,port,local);
    set('in42-' + i, port === 'Bank' ? resolveBank42(n).text :
      format42(v,type) + (raw===bypass45 ? ' · Local via bypass' : l ? ' · Cable' : ' · Local'));
  });
  for (const port of outputs42(n)) {
    const t = endpoint(g,n,undefined,port);
    set('out42-' + port, t === 'Audio' ? diagnose42(n) || levelDB(peak(rack.get(n.id)?.meter)) : format42(value42(n.id,port),t));
  }
  if (n.k === 'reedSample') {
    const voice = rack.get(n.id)?.current;
    set('rate42', voice ? fmt(voice.a.f * voice.rate, 3) + ' Hz · ' + fmt(voice.rate, 3) + '× · anchor ' + fmt(voice.a.f,2) + ' Hz' + (Math.abs(voice.rate * voice.a.f - values.get(n.id)) > .01 ? ' · Rate limited' : '') : diagnose42(n) || 'No active anchor');
  }
}
