'use client';
// Looking after his photos: delete one, or make another the starting photo of its spot. Every change keeps the
// comparisons honest: the latest photo of the spot is re-measured against whichever photo is now the start.
import { db, getBlob } from '@/lib/data/db';
import { queueBlobDelete } from '@/lib/sync/outbox';
import { analyzeCompare } from '@/lib/answers/analyze';
import { alignmentScore } from '@/lib/cv/quality';
import { frameSimilarity } from '@/lib/photos/process';
import { viewSpec } from '@/lib/photos/views';
import type { Journey, PhotoRef } from '@/lib/types';

const byTime = (a: PhotoRef, b: PhotoRef) => a.week - b.week || a.takenAt.localeCompare(b.takenAt);

/** Head pose from the stored key points (forehead, chin, cheeks, nose…): enough to re-judge framing. */
function framingFromPoints(view: string, pts?: number[]): number {
  const spec = viewSpec(view);
  if (!spec.face) return 1;
  if (!pts || pts.length < 10) return 0.6;
  const [fx, fy, cx, cy, lx, , rx, , nx, ny] = pts;
  const width = Math.max(1e-3, rx - lx), height = Math.max(1e-3, cy - fy);
  const yaw = Math.abs(((nx - (lx + rx) / 2) / width) * 120);
  const pitch = ((ny - (fy + cy) / 2) / height) * 120 - 10;
  void fx; void cx;
  const [lo, hi] = spec.yaw ?? [0, 45];
  const ok = yaw >= lo && yaw <= hi && Math.abs(pitch) <= 15 && height >= 0.28 && height <= 0.72;
  return ok ? 1 : 0.65;
}

/** This photo as the start of its spot: its framing, not its match to an old start. */
const asStart = (p: PhotoRef): PhotoRef => ({ ...p, capture: { ...p.capture, alignmentScore: framingFromPoints(p.view, p.capture.landmarks), alignMethod: 'reference' }, analysis: p.analysis ? { ...p.analysis, comparedWithFirst: undefined } : undefined });

/** Re-measure the latest photo of a spot against its (new) start, and re-run the comparison in the background. */
async function refreshSpot(journeyId: string, view: string) {
  const d = db();
  const j = await d.journeys.get(journeyId);
  const start = j?.baseline.photos.find((p) => p.view === view);
  const all = (await d.photos.where('journeyId').equals(journeyId).toArray()).filter((p) => p.view === view).sort(byTime);
  if (!start) return;
  // every other photo's comparison referred to the old start: clear it
  for (const p of all) if (p.id !== start.id && p.analysis?.comparedWithFirst) await d.photos.update(p.id, { analysis: { ...p.analysis, comparedWithFirst: undefined } });
  const latest = [...all].reverse().find((p) => p.id !== start.id);
  if (!latest) return;
  const spec = viewSpec(view);
  const score = spec.face && start.capture.landmarks?.length && latest.capture.landmarks?.length
    ? alignmentScore(latest.capture.landmarks, start.capture.landmarks)
    : frameSimilarity(latest.capture.print, start.capture.print);
  const capture = { ...latest.capture, alignmentScore: score ?? 0, alignMethod: (score == null ? 'none' : spec.face && start.capture.landmarks?.length ? 'landmarks' : 'frame') as PhotoRef['capture']['alignMethod'] };
  await d.photos.update(latest.id, { capture });
  const blob = await getBlob(latest.blobId);
  if (!blob || view === 'scalp_closeup') return;
  analyzeCompare(start, { ...latest, capture }, blob)
    .then((c) => d.photos.update(latest.id, { analysis: { comparedWithFirst: c.result, visibleScalpRatio: c.nowRatio, notes: c.notes ?? '', confidence: c.confidence } }))
    .catch(() => {});
}

export async function setStartingPhoto(journey: Journey, photo: PhotoRef) {
  const d = db();
  const j = (await d.journeys.get(journey.id)) ?? journey;
  const start = asStart(photo);
  const photos = [...j.baseline.photos.filter((p) => p.view !== photo.view), start];
  await d.transaction('rw', [d.journeys, d.photos], async () => {
    await d.journeys.update(j.id, { baseline: { ...j.baseline, photos } });
    await d.photos.update(photo.id, { capture: start.capture, analysis: start.analysis });
  });
  await refreshSpot(j.id, photo.view);
}

export async function deletePhoto(journey: Journey, photo: PhotoRef) {
  const d = db();
  const j = (await d.journeys.get(journey.id)) ?? journey;
  const wasStart = j.baseline.photos.some((p) => p.id === photo.id);
  const sameSpot = (await d.photos.where('journeyId').equals(j.id).toArray()).filter((p) => p.view === photo.view && p.id !== photo.id).sort(byTime);
  await d.transaction('rw', [d.journeys, d.photos, d.blobs], async () => {
    await d.photos.delete(photo.id);
    if (wasStart) {
      const next = sameSpot[0];
      const photos = j.baseline.photos.filter((p) => p.id !== photo.id);
      if (next) { const s = asStart(next); photos.push(s); await d.photos.update(next.id, { capture: s.capture, analysis: s.analysis }); }
      await d.journeys.update(j.id, { baseline: { ...j.baseline, photos } });
    }
    if (photo.blobId) await d.blobs.delete(photo.blobId);
  });
  // the file in his account goes too, after any upload of it that is still on its way
  if (photo.blobId) queueBlobDelete(photo.blobId);
  if (sameSpot.length) await refreshSpot(j.id, photo.view);
}
