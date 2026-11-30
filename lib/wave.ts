/** Deterministic PRNG (mulberry32) — used for waveforms, stipple patterns and the insights seed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A speech-like envelope of `n` ticks in 0..1 (phrases with pauses). */
export function seededWaveform(seed: number, n = 44): number[] {
  const rnd = mulberry32(seed);
  const out: number[] = [];
  let phrase = 0;
  for (let i = 0; i < n; i++) {
    if (phrase <= 0) phrase = 4 + Math.floor(rnd() * 8);
    phrase--;
    const pause = phrase === 0 && rnd() < 0.5;
    const v = pause ? 0.08 : 0.25 + rnd() * 0.75 * Math.sin(((i % 9) / 9) * Math.PI + 0.4);
    out.push(Math.max(0.06, Math.min(1, Math.abs(v))));
  }
  return out;
}

/** Downsample recorded peak levels to n ticks. */
export function compressWaveform(levels: number[], n = 44): number[] {
  if (!levels.length) return seededWaveform(7, n);
  const out: number[] = [];
  const step = levels.length / n;
  const max = Math.max(...levels, 0.01);
  for (let i = 0; i < n; i++) {
    const slice = levels.slice(Math.floor(i * step), Math.max(Math.floor((i + 1) * step), Math.floor(i * step) + 1));
    const peak = slice.length ? Math.max(...slice) : 0;
    out.push(Math.max(0.06, Math.min(1, peak / max)));
  }
  return out;
}
