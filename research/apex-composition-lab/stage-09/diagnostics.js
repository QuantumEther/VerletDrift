function componentLabel(n) {
  const group = containerOf(n.id);
  if (!group) return graphTitle(n) + ' · ' + n.id;
  const siblings = group.members.map(by).filter((x) => x.k === n.k);
  return groupDisplay(group) + (siblings.length > 1 ? ' · ' + graphTitle(n) + ' ' + (siblings.indexOf(n) + 1) : '');
}

function projectDependencies(G) {
  if (!Array.isArray(G?.nodes)) return '';
  const ref = G.nodes.find((n) => n?.k === 'motor')?.p?.source;
  const messages = [];
  if (missingEngine(ref)) messages.push('Missing engine WAV · ' + ref.name);
  if (embeddedEngine(ref)) messages.push('Engine WAV resolves to the exact embedded recording.');
  if (G.nodes.some((n) => n?.k === 'motor' && n.mute))
    messages.push('The engine is intentionally muted in this example.');
  const banks = G.nodes
    .filter((n) => n?.p && isBank(n) && !bankFor(n))
    .map((n) => n.p.bankRef?.name || 'Sample bank');
  const missingReeds = G.nodes.some((n) => isRegister(n) && n.p?.collection !== 'generated' &&
    n.p?.collection !== drivePack?.identity && !libraryBanks.has(n.p?.collection));
  if (missingReeds) messages.push('Missing sustained reeds · use the matching private player or relink the bank in Library.');
  if (banks.length)
    messages.push(
      'Missing banks · ' +
        [...new Set(banks)].join(', ') +
        '. Open Library to load the included demo bank or relink your folders.'
    );
  return messages.map((m) => '<p>' + esc(m) + '</p>').join('');
}

function localSoundIssue(n) {
  if (n.k === 'motor') {
    if (n.p.wired && !srcOf(n.id, 'RPM')) return 'Connect physical RPM';
    if (missing()) return 'Missing WAV · relink in Library';
    if (mediaError) return 'Engine WAV unavailable · relink and restart engine';
  }
  if (isRegister(n)) {
    if (!srcOf(n.id, 'Drive')) return 'Connect Reed coupling to Drive';
    if (!bankOf(n).length && n.p.collection !== 'generated' && n.p.collection !== drivePack?.identity)
      return 'Missing ' + graphTitle(n) + ' · Change sound';
    if (!live()) return 'Start engine';
  }
  if (n.k === 'voice') {
    if (isBank(n) && !bankFor(n)) return 'Missing bank · relink ' + n.p.bankRef.name + ' in Library';
    if (n.p.sound === 'Local' && !bank.Local) return 'Missing local sample · load it in Sampler';
  }
  if (n.mute) return 'Muted · unmute ' + componentLabel(n);
  if ((n.k === 'gain' && values.get(n.id) === 0) || n.p.level === 0 || (n.k === 'voice' && voiceLevel(n) === 0))
    return 'Zero gain · check Level on ' + componentLabel(n);
  return '';
}

function sourceIssue(n) {
  const local = localSoundIssue(n);
  if (local) return local;
  if (n.k === 'motor')
    return live()
      ? !sameSource(renderingRef, n.p.source)
        ? 'Restart engine to apply recording'
        : ''
      : 'Engine stopped · Start engine';
  const r = rack.get(n.id);
  if (!running || notesStopped || releasedPads.has(n.id) || endedScales.has(srcOf(n.id, 'Pitch')?.id))
    return 'Notes stopped · Play notes or use a pad';
  if (n.k !== 'voice') return '';
  if (r?.voice) return '';
  if (r?.bankHeld || r?.finishedShot) return 'Recording ended · play another note or choose a prepared sustain';
  if (srcOf(n.id, 'Strike')) return 'Waiting for trigger · move the pedal or use Test hit';
  return samplerIssue(n) || 'Waiting for sample · choose a recording or play a pad';
}

function upstreamIssue(n, memo = new Map()) {
  if (memo.has(n.id)) return memo.get(n.id);
  let reason = localSoundIssue(n);
  if (!reason) {
    if (sounds.includes(n.k)) reason = sourceIssue(n);
    else {
      const ports =
        n.k === 'mix' ? ['A', 'B'].filter((p) => !n.p.listen || n.p.listen === p.toLowerCase()) : ['In'];
      const active = ports.filter((p) => n.k !== 'mix' || n.p[p.toLowerCase()] > 0);
      const inputs = active.map((p) => srcOf(n.id, p)).filter(Boolean);
      const reasons = inputs.map((src) => upstreamIssue(src, memo));
      if (!inputs.length)
        reason = active.length ? 'Disconnected input · connect audio' : 'Zero gain · raise a Mix input';
      else reason = reasons.includes('') ? '' : reasons.join(' · ');
    }
  }
  memo.set(n.id, reason);
  return reason;
}

function pathIssue(n, wire = null, memo = new Map()) {
  const endpoint = solo || plan.master?.id;
  function walk(a, edge = null) {
    if (!edge && memo.has(a.id)) return memo.get(a.id);
    let result = localSoundIssue(a);
    if (!result && a.id !== endpoint) {
      const next = edge ? [edge] : g.links.filter((l) => l.a === a.id);
      const reasons = next.map((l) => {
        const dest = by(l.b),
          side = l.i.toLowerCase();
        if (dest.k === 'mix') {
          if (dest.p.listen && dest.p.listen !== side) return 'Isolated · choose Both in Mix';
          if (!dest.p[side]) return 'Zero gain · raise Mix ' + l.i;
        }
        return walk(dest);
      });
      result = reasons.includes('')
        ? ''
        : reasons[0] || (solo ? 'Outside solo · return to mix' : 'Disconnected · route to Output');
    }
    if (!edge) memo.set(a.id, result);
    return result;
  }
  if (sounds.includes(n.k)) {
    const local = localSoundIssue(n);
    if (local) return local;
  }
  if (!volume) return 'Master muted · raise master';
  if (cls(out(n)) !== 'ac') return '';
  const path = walk(n, wire && ins(by(wire.b))[wire.i] === 'Audio' ? wire : null);
  if (path) return path;
  if (ctx?.state === 'suspended') return 'Audio suspended · resume playback';
  return upstreamIssue(n);
}

function instrumentStatuses(nodes, scope) {
  return nodes
    .map(
      (n) =>
        '<p class="soundStatus"><strong>' +
        esc(componentLabel(n)) +
        '</strong> · ' +
        '<span data-status="' +
        n.id +
        '" data-scope="' +
        scope +
        '">' +
        esc(pathIssue(n) || 'Passing signal') +
        '</span></p>'
    )
    .join('');
}
function refreshSoundStatus() {
  const memo = new Map(),
    status = new Map();
  const unavailable = g.nodes.filter(
    (n) => n.k === 'voice' && ((isBank(n) && !bankFor(n)) || (n.p.sound === 'Local' && !bank.Local))
  );
  const badge = $('missingVoices');
  if (badge) {
    badge.hidden = !unavailable.length;
    badge.textContent = unavailable.length ? ' · ' + unavailable.length + ' missing' : '';
    $('mixToggle').title = unavailable.map((n) => componentLabel(n) + ' · ' + localSoundIssue(n)).join('\n');
  }
  for (const el of all('[data-status]')) {
    if (el.closest('[hidden]')) continue;
    const id = el.dataset.status,
      n = by(id);
    if (!n) continue;
    if (!status.has(id)) status.set(id, pathIssue(n, null, memo) || 'Passing signal');
    const value = status.get(id);
    if (el.textContent !== value) el.textContent = value;
    if (el.title !== value) el.title = value;
  }
}
