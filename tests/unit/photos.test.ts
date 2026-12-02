import { describe, expect, it } from 'vitest';
import { frameSimilarity, judge } from '@/lib/photos/process';
import { VIEWS, viewSpec } from '@/lib/photos/views';

const print = (f: (i: number) => number) => Array.from({ length: 1024 }, (_, i) => f(i));
const scene = print((i) => ((i % 32) * 7 + Math.floor(i / 32) * 3) % 255);

describe('framing: is a later photo framed like the starting one?', () => {
  it('the same framing scores high, a different picture low', () => {
    expect(frameSimilarity(scene, scene)).toBe(1);
    const lighter = scene.map((x) => Math.min(255, x + 30)); // same framing, a bit more light
    expect(frameSimilarity(lighter, scene)!).toBeGreaterThan(0.9);
    const other = print((i) => (i * 97) % 255);
    expect(frameSimilarity(other, scene)!).toBeLessThan(0.5);
  });
  it('says nothing rather than guessing when there is nothing to compare', () => {
    expect(frameSimilarity(undefined, scene)).toBeNull();
    expect(frameSimilarity([1, 2], scene)).toBeNull();
  });
});

describe('the review screen tells him plainly what to fix', () => {
  const fine = { brightness: 0.55, sharpness: 0.5, clipped: 0 };
  it('a good starting photo is good', () => {
    const q = judge(fine, { score: 1, reference: true });
    expect(q.level).toBe('good');
    expect(q.notes.map((n) => n.text).join(' ')).toMatch(/starting photo/);
  });
  it('dark or blurry is poor (suggest a retake), with advice', () => {
    expect(judge({ ...fine, brightness: 0.15 }, { score: null, reference: false })).toMatchObject({ level: 'poor' });
    expect(judge({ ...fine, sharpness: 0.02 }, { score: null, reference: false }).notes.some((n) => /blurry/.test(n.text))).toBe(true);
  });
  it('a later photo shows how well it lines up — measured, never assumed', () => {
    expect(judge(fine, { score: 0.9, reference: false }).notes.some((n) => /Lined up .*90%/.test(n.text))).toBe(true);
    expect(judge(fine, { score: 0.5, reference: false }).level).toBe('ok');
    expect(judge(fine, { score: null, reference: false }).notes.some((n) => /Lined up|framing/.test(n.text))).toBe(false);
  });
});

describe('each spot opens the right camera', () => {
  it('face spots use the selfie camera; the crown uses the back camera with a timer', () => {
    for (const v of ['hairline', 'left_temple', 'beard_left', 'beard_right', 'chin']) expect(VIEWS[v].facing).toBe('user');
    expect(VIEWS.crown).toMatchObject({ facing: 'environment', timer: 5, face: false });
    expect(viewSpec('bottle').tracking).toBe(false);
  });
  it('turned-head spots expect a turned head (no contradiction with the instruction)', () => {
    expect(VIEWS.left_temple.yaw![0]).toBeGreaterThan(0);
    expect(VIEWS.left_temple.guide).toMatch(/Turn your head/);
  });
});

import { linedUp } from '@/lib/photos/align';
describe('do two photos line up? the measured match decides', () => {
  const start = (s: number) => ({ capture: { alignmentScore: s, alignMethod: 'reference' } });
  it('a measured match of the new photo with the start is what counts', () => {
    expect(linedUp(start(0.6), { capture: { alignmentScore: 1, alignMethod: 'frame' } })).toBe(true); // start had no face found, but the photos match
    expect(linedUp(start(1), { capture: { alignmentScore: 0.5, alignMethod: 'landmarks' } })).toBe(false);
  });
  it('older photos without a measurement need both to score well; nothing measured means not lined up', () => {
    expect(linedUp({ capture: { alignmentScore: 0.9 } }, { capture: { alignmentScore: 0.85 } })).toBe(true);
    expect(linedUp({ capture: { alignmentScore: 0.9 } }, { capture: { alignmentScore: 0, alignMethod: 'none' } })).toBe(false);
    expect(linedUp(undefined, { capture: { alignmentScore: 1, alignMethod: 'frame' } })).toBe(false);
  });
});
