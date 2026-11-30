import { describe, expect, it } from 'vitest';
import { alignmentScore, analyseFrame, motionBetween } from '@/lib/cv/quality';

function frame(w: number, h: number, f: (x: number, y: number) => number) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  return d;
}

describe('guided capture quality checks', () => {
  it('dark frame fails light; mid-grey textured frame passes light + sharpness', () => {
    expect(analyseFrame(frame(64, 64, () => 20), 64, 64).lightOk).toBe(false);
    const textured = analyseFrame(frame(64, 64, (x, y) => ((x + y) % 2 ? 90 : 170)), 64, 64);
    expect(textured.lightOk).toBe(true);
    expect(textured.sharpOk).toBe(true);
  });
  it('flat frame fails sharpness ("hold still")', () => {
    expect(analyseFrame(frame(64, 64, () => 128), 64, 64).sharpOk).toBe(false);
  });
  it('blown highlights fail light', () => {
    expect(analyseFrame(frame(64, 64, () => 255), 64, 64).lightOk).toBe(false);
  });
  it('alignment: identical landmarks → 1, far → 0, missing → 0', () => {
    const a = [0.5, 0.2, 0.5, 0.8, 0.3, 0.5, 0.7, 0.5];
    expect(alignmentScore(a, a)).toBe(1);
    expect(alignmentScore(a, a.map((v) => v + 0.2))).toBe(0);
    expect(alignmentScore(a, undefined)).toBe(0);
  });
  it('motion between identical frames is 0', () => {
    const f = frame(16, 16, (x) => x * 10);
    expect(motionBetween(f, f)).toBe(0);
  });
});
