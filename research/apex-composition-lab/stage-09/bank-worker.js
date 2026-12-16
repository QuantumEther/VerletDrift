// Production texture functions are prepended by build.py.
function estimatePitch(data, sr) {
  const size = Math.min(2304, Math.floor(data.length * 0.55));
  const min = Math.max(2, Math.floor(sr / 2400)),
    max = Math.min(Math.floor(sr / 16), data.length - size);
  if (size < 100 || max <= min) return { root: null, confidence: 0 };
  const diff = new Float64Array(max + 1);
  let sum = 0;
  for (let d = 1; d <= max; d++) {
    let v = 0;
    for (let j = 0; j < size; j++) v += (data[j] - data[j + d]) ** 2;
    sum += v;
    diff[d] = sum > 1e-12 ? (v * d) / sum : 1;
  }
  for (let d = min; d < max; d++) {
    if (diff[d] > 0.16 || diff[d + 1] < diff[d]) continue;
    const den = diff[d + 1] + diff[d - 1] - 2 * diff[d];
    const dt = den > 1e-9 ? (0.5 * (diff[d - 1] - diff[d + 1])) / den : 0;
    // A longer, substantially better match can reveal a dominant harmonic.
    let uncertain = false;
    for (let i = 2; i <= 4 && i * d < max; i++) if (diff[i * d] + 0.04 < diff[d]) uncertain = true;
    return { root: sr / (d + dt), confidence: 1 - diff[d], uncertain };
  }
  return { root: null, confidence: 0, uncertain: true };
}

self.onmessage = ({ data: { id, kind, pcm, sr, root, midi, seed } }) => {
  try {
    const value =
      kind === 'left'
        ? eb5Texture(pcm, sr, root, { seconds: 30, flatten: 0.75, overlap: 80 }, seed)
        : kind === 'pitch'
          ? estimatePitch(pcm, sr)
          : rightTexturePCM(pcm, sr, root, (Math.imul(midi + 1, 2654435761) ^ 0x14ba7a11) >>> 0);
    self.postMessage({ id, value }, value.pcm ? [value.pcm.buffer] : []);
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
};
