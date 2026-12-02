'use client';
// Every photo — from the camera or an upload — goes through here before it is kept:
//   · turned the right way up (phones store rotation separately), resized to ≤ 1600 px, re-saved as JPEG.
//     Re-saving drops all metadata (location, phone model, time), so nothing but the picture leaves the phone,
//     and files stay small enough to always reach his account.
//   · measured the same way whatever its source: light, sharpness, and a tiny greyscale print used to check
//     a later photo is framed like the first one.
import { analyseFrame } from '@/lib/cv/quality';

export const MAX_PX = 1600;
const PRINT = 32; // 32×32 greyscale "print" for framing comparisons

export interface Processed {
  blob: Blob;
  width: number;
  height: number;
  brightness: number;
  sharpness: number;
  clipped: number;
  print: number[];
  /** A canvas of the processed picture (for face landmarks on uploads). */
  canvas: HTMLCanvasElement;
}

export class PhotoError extends Error {
  constructor(public kind: 'unreadable' | 'heic') { super(kind); }
}
export const photoErrorText = (e: unknown) =>
  e instanceof PhotoError && e.kind === 'heic'
    ? 'This browser can’t open iPhone HEIC photos. Take one with the camera here, or share it as a JPEG.'
    : 'That file didn’t open as a photo. Try another, or take one with the camera here.';

async function decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    // Some browsers only decode certain files through an <img>
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    } catch {
      const heic = /hei[cf]/i.test(blob.type) || (blob instanceof File && /\.hei[cf]$/i.test(blob.name));
      throw new PhotoError(heic ? 'heic' : 'unreadable');
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

/** Measure light and sharpness on a small copy, the same way for every photo. */
export function measure(src: CanvasImageSource, w: number, h: number) {
  const W = 96, H = Math.max(1, Math.round((96 * h) / Math.max(1, w)));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, W, H);
  const q = analyseFrame(g.getImageData(0, 0, W, H).data, W, H);
  // framing print: centre square, greyscale, lightly blurred by the downscale
  const p = document.createElement('canvas'); p.width = PRINT; p.height = PRINT;
  const pg = p.getContext('2d', { willReadFrequently: true })!;
  const side = Math.min(w, h);
  pg.drawImage(src, (w - side) / 2, (h - side) / 2, side, side, 0, 0, PRINT, PRINT);
  const d = pg.getImageData(0, 0, PRINT, PRINT).data;
  const print: number[] = [];
  for (let i = 0; i < d.length; i += 4) print.push(Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]));
  return { brightness: q.brightness, sharpness: q.sharpness, clipped: q.clipped, print };
}

export async function processPhoto(src: Blob | HTMLCanvasElement | HTMLVideoElement): Promise<Processed> {
  let img: CanvasImageSource, w: number, h: number;
  if (src instanceof Blob) { const d = await decode(src); img = d; w = 'naturalWidth' in d ? d.naturalWidth : d.width; h = 'naturalHeight' in d ? d.naturalHeight : d.height; }
  else if (src instanceof HTMLVideoElement) { img = src; w = src.videoWidth; h = src.videoHeight; }
  else { img = src; w = src.width; h = src.height; }
  if (!w || !h) throw new PhotoError('unreadable');
  const s = Math.min(1, MAX_PX / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * s); canvas.height = Math.round(h * s);
  const g = canvas.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  if ('close' in img && typeof img.close === 'function') img.close();
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new PhotoError('unreadable'))), 'image/jpeg', 0.86));
  return { blob, width: canvas.width, height: canvas.height, ...measure(canvas, canvas.width, canvas.height), canvas };
}

/** How alike two framing prints are, 0..1 (normalised cross-correlation, mapped so a re-take of the same framing scores ≳ 0.8). */
export function frameSimilarity(a?: number[], b?: number[]): number | null {
  if (!a?.length || !b?.length || a.length !== b.length) return null;
  const n = a.length;
  const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
  if (da === 0 || db === 0) return 0;
  const ncc = num / Math.sqrt(da * db);
  return Math.max(0, Math.min(1, (ncc - 0.2) / 0.7));
}

export interface Quality { level: 'good' | 'ok' | 'poor'; notes: { ok: boolean; text: string }[] }

/** Plain-words verdict on a photo: what's fine and what to fix, so he can decide to keep it or retake. */
export function judge(m: { brightness: number; sharpness: number; clipped: number }, align: { score: number | null; reference: boolean }, pose?: string): Quality {
  const notes: Quality['notes'] = [];
  const dark = m.brightness < 0.28, bright = m.brightness > 0.8 || m.clipped > 0.06;
  notes.push(dark ? { ok: false, text: 'It’s dark. Face a window or turn on a light.' } : bright ? { ok: false, text: 'Too bright in places. Avoid direct light or a lamp behind you.' } : { ok: true, text: 'Good light' });
  const blurry = m.sharpness < 0.08;
  notes.push(blurry ? { ok: false, text: 'A little blurry. Hold still, or rest your elbows.' } : { ok: true, text: 'Sharp' });
  if (pose) notes.push({ ok: false, text: pose });
  if (align.reference) notes.push({ ok: true, text: 'This will be your starting photo of this spot' });
  else if (align.score != null) notes.push(align.score >= 0.8 ? { ok: true, text: `Lined up with your starting photo (${Math.round(align.score * 100)}%)` } : { ok: false, text: `Not quite the same framing as your starting photo (${Math.round(align.score * 100)}%). A closer match makes the comparison fairer.` });
  const bad = notes.filter((n) => !n.ok).length;
  return { level: dark || blurry ? 'poor' : bad ? 'ok' : 'good', notes };
}
