'use client';
// Hair segmentation — PRD §10.4. visibleScalpRatio = skin / (skin + hair) within a scalp ROI.
import { getSegmenter } from './mediapipe';

// selfie_multiclass_256x256 categories: 0 background, 1 hair, 2 body-skin, 3 face-skin, 4 clothes, 5 others
const HAIR = 1;
const SKIN = new Set([2, 3]);

function roiFor(view: string) {
  if (view === 'crown') return { kind: 'circle' as const, cx: 0.5, cy: 0.5, r: 0.32 };
  if (view.startsWith('beard') || view === 'chin') return { kind: 'rect' as const, x: 0.2, y: 0.55, w: 0.6, h: 0.35 };
  if (view === 'left_temple') return { kind: 'rect' as const, x: 0.12, y: 0.08, w: 0.4, h: 0.34 };
  return { kind: 'rect' as const, x: 0.2, y: 0.06, w: 0.6, h: 0.34 }; // hairline
}

export async function visibleScalpRatio(blob: Blob, view: string): Promise<number | null> {
  const seg = await getSegmenter();
  if (!seg) return null;
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  const s = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const res = seg.segment(c);
  const mask = res.categoryMask;
  if (!mask) return null;
  const arr = mask.getAsUint8Array();
  const w = mask.width, h = mask.height;
  const roi = roiFor(view);
  let hair = 0, skin = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w, ny = y / h;
      const inside = roi.kind === 'circle' ? Math.hypot(nx - roi.cx, ny - roi.cy) <= roi.r : nx >= roi.x && nx <= roi.x + roi.w && ny >= roi.y && ny <= roi.y + roi.h;
      if (!inside) continue;
      const v = arr[y * w + x];
      if (v === HAIR) hair++;
      else if (SKIN.has(v)) skin++;
    }
  }
  res.close();
  const total = hair + skin;
  return total < 50 ? null : skin / total;
}
