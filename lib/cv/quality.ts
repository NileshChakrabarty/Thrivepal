// Frame quality checks — PRD §10.2. Pure functions over RGBA pixel data (testable).
export interface FrameQuality {
  brightness: number; // mean luminance 0..1 within ROI
  clipped: number; // fraction of highlight-clipped pixels
  sharpness: number; // normalised variance of Laplacian 0..1
  lightOk: boolean;
  sharpOk: boolean;
}

export const LIGHT_MIN = 0.35;
export const LIGHT_MAX = 0.75;
export const CLIP_MAX = 0.05;
export const SHARP_MIN = 0.12;

export function analyseFrame(data: Uint8ClampedArray, w: number, h: number, roi = { x: 0.15, y: 0.15, w: 0.7, h: 0.7 }): FrameQuality {
  const x0 = Math.floor(roi.x * w), y0 = Math.floor(roi.y * h);
  const x1 = Math.floor((roi.x + roi.w) * w), y1 = Math.floor((roi.y + roi.h) * h);
  const grey = new Float32Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) grey[p] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  let sum = 0, clip = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const g = grey[y * w + x]; sum += g; if (g >= 250) clip++; n++; }
  const brightness = n ? sum / n / 255 : 0;
  // variance of 4-neighbour Laplacian
  let ls = 0, ls2 = 0, m = 0;
  for (let y = Math.max(1, y0); y < Math.min(h - 1, y1); y++) {
    for (let x = Math.max(1, x0); x < Math.min(w - 1, x1); x++) {
      const i = y * w + x;
      const l = grey[i - 1] + grey[i + 1] + grey[i - w] + grey[i + w] - 4 * grey[i];
      ls += l; ls2 += l * l; m++;
    }
  }
  const variance = m ? ls2 / m - (ls / m) ** 2 : 0;
  const sharpness = Math.min(1, variance / 400);
  const clipped = n ? clip / n : 0;
  return { brightness, clipped, sharpness, lightOk: brightness >= LIGHT_MIN && brightness <= LIGHT_MAX && clipped < CLIP_MAX, sharpOk: sharpness >= SHARP_MIN };
}

/** Mean absolute difference between two grey thumbnails, 0..1 — a cheap "hold still" signal. */
export function motionBetween(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  if (a.length !== b.length) return 1;
  let d = 0;
  for (let i = 0; i < a.length; i += 16) d += Math.abs(a[i] - b[i]);
  return d / (a.length / 16) / 255;
}

/** Alignment of current landmarks with day-one landmarks (normalised x,y pairs) → 0..1. */
export function alignmentScore(now: number[], then?: number[]): number {
  if (!then || then.length !== now.length || !now.length) return 0;
  let d = 0;
  for (let i = 0; i < now.length; i += 2) d += Math.hypot(now[i] - then[i], now[i + 1] - then[i + 1]);
  const mean = d / (now.length / 2);
  return Math.max(0, Math.min(1, 1 - mean / 0.12));
}
