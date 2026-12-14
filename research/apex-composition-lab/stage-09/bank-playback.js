// The Stage 07 foundation and extension voices preserve fractional pitch,
// retain an anchor in a small hysteresis window and crossfade prepared loops.
// Stage 09 scopes that policy to each sampler and bounds overlapping voices.
function disposeBankVoice(r, v) {
  try {
    v.src.stop();
  } catch {}
  v.src.disconnect();
  v.env.disconnect();
  r.bankVoices?.delete(v);
  if (r.bankCurrent === v) {
    r.bankCurrent = null;
    r.voice = null;
  }
}
function releaseBankVoice(r, v) {
  const now = ctx.currentTime;
  v.env.gain.cancelScheduledValues(now);
  v.env.gain.setTargetAtTime(0, now, 0.022);
  try {
    v.src.stop(now + 0.14);
  } catch {}
  if (r.bankCurrent === v) {
    r.bankCurrent = null;
    r.voice = null;
  }
}
function bankTick(n, r, triggered = false) {
  const b = bankFor(n),
    p = n.p,
    wanted = values.get(n.id);
  const event = !!srcOf(n.id, 'Strike');
  if (event && !triggered) return;
  const previous = r.bankHeld;
  const mapped = b ? entriesFor(n, b, r) : [];
  const changedBank = previous && !mapped.includes(previous);
  const held = changedBank ? null : previous;
  const modeChanged = r.bankMode !== p.bankMode;
  r.bankMode = p.bankMode;
  const velocityChanged = r.bankVelocity !== p.bankVelocity;
  r.bankVelocity = p.bankVelocity;
  const hysteresis = b?.kind === 'left' ? 35 : 18;
  const e =
    b &&
    BankFormat.choose(
      mapped,
      wanted,
      event || velocityChanged ? null : held,
      p.bankSpan,
      p.bankRoots,
      hysteresis,
      event ? r.bankVariant || 0 : 0,
      p.bankVelocity
    );
  r.bankStatus = !b
    ? 'Relink bank in Library'
    : !e
      ? mapped.some((x) => x.root || p.bankRoots[x.key])
        ? 'Outside bank pitch range'
        : 'Set a sample root in Library'
      : '';
  if (!e) {
    if (r.bankCurrent) releaseBankVoice(r, r.bankCurrent);
    r.bankHeld = null;
    return;
  }
  const root = p.bankRoots[e.key] ?? e.root;
  if (!triggered && !modeChanged && e === previous) {
    if (r.bankCurrent) {
      r.bankCurrent.root = root;
      target(r.voice.playbackRate, wanted / root, 0.018);
    }
    return;
  }
  r.bankHeld = e;
  let sustain = !event && p.bankMode === 'sustain' ? e.sustain : null;
  if (!sustain && !event && p.bankMode === 'sustain' && b.kind === 'ordinary') {
    // Relinking renamed audio can lose filename-derived pitch information.
    // Reuse (or build once) the sustain keyed to the saved pitch.
    e.prepared ??= ordinaryLoop(e.raw, root) || {};
    sustain = e.prepared.buffer ? e.prepared : null;
  }
  const original =
    !event && p.bankMode === 'original' && !!e.sustain && (b.kind === 'left' || b.kind === 'right');
  if (r.bankCurrent) releaseBankVoice(r, r.bankCurrent);
  r.bankVoices ??= new Set();
  while (r.bankVoices.size >= 4) disposeBankVoice(r, r.bankVoices.values().next().value);
  const now = ctx.currentTime,
    src = ctx.createBufferSource(),
    env = ctx.createGain();
  src.buffer = sustain?.buffer || e.raw;
  src.loop = !!sustain || original;
  if (sustain) {
    src.loopStart = sustain.start;
    src.loopEnd = sustain.end;
  }
  src.playbackRate.value = wanted / root;
  src.playbackRate.dest = src.playbackRate.value;
  env.gain.value = 0;
  env.gain.setTargetAtTime(sustain ? e.scale || 1 : 1, now, 0.018);
  src.connect(env).connect(r.input);
  const v = { src, env, entry: e, root };
  r.bankVoices.add(v);
  src.onended = () => disposeBankVoice(r, v);
  r.bankCurrent = v;
  r.voice = src;
  if (event) r.bankVariant = (r.bankVariant || 0) + 1;
  src.start(now, sustain && previous ? sustain.start : 0);
}
function samplerIssue(n) {
  if (!isBank(n)) return n.p.sound === 'Local' && !bank.Local ? 'Load the missing recording in Sampler.' : '';
  if (!bankFor(n)) return 'Relink ' + n.p.bankRef.name + ' in Library.';
  const r = rack.get(n.id);
  return (
    r?.bankStatus ||
    (r?.bankHeld && !r.voice ? 'Recording ended · choose a prepared sustain or another note.' : '')
  );
}
function bankReading(n) {
  const r = rack.get(n.id),
    voice = r?.bankCurrent;
  if (!voice) return samplerIssue(n) || 'Ready · play a note';
  return (
    voice.entry.name +
    ' · ' +
    fmt(values.get(n.id), 2) +
    ' Hz requested · root ' +
    fmt(voice.root, 3) +
    ' Hz · ' +
    fmt(voice.src.playbackRate.value, 4) +
    '× · ' +
    r.bankVoices.size +
    ' voices'
  );
}
