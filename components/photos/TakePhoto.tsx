'use client';
// One way to take a tracking photo, everywhere (setup, My photos, Home): choose the spot that worries him,
// then the guided camera (with "Upload a photo instead"). The first photo becomes the one every later photo of
// that spot is compared with; later ones are progress photos at the week they were taken.
import { useEffect, useState } from 'react';
import { db, getBlobUrl, putBlob, uid } from '@/lib/data/db';
import { appNow } from '@/lib/data/settings';
import { analyzeCompare } from '@/lib/answers/analyze';
import { weekOf } from '@/lib/utils/time';
import type { Journey, PhotoRef, ProductCard } from '@/lib/types';
import { GuidedCamera, type CaptureResult, type Ghost } from '@/components/photos/GuidedCamera';
import { VIEWS } from '@/lib/photos/views';
import { cx } from '@/components/ui/base';

/** Label, hint and camera instruction for each spot (lib/photos/views.ts is the source). */
export const VIEW_LABEL: Record<string, { label: string; hint: string; guide: string }> = VIEWS;

/** Products whose results can be seen: they get a starting photo. */
export const wantsPhoto = (card?: ProductCard) => !!card && card.captureType.some((c) => c === 'scalp' || c === 'beard' || c === 'closeup');
export const cameraKind = (card: ProductCard) => (card.captureType.includes('beard') ? 'beard' : card.captureType.includes('closeup') ? 'closeup' : 'scalp') as 'beard' | 'closeup' | 'scalp';

/** Small drawing of each spot, so the choice is obvious at a glance. */
function SpotIcon({ view }: { view: string }) {
  const L = { stroke: 'currentColor', strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const mark = { fill: 'var(--marigold)', stroke: 'currentColor', strokeWidth: 2 };
  return (
    <svg viewBox="0 0 48 48" className="size-12" aria-hidden="true">
      {view === 'crown' ? (
        <><ellipse cx="24" cy="26" rx="15" ry="13" {...L} /><ellipse cx="24" cy="22" rx="7" ry="5" {...mark} /></>
      ) : view === 'scalp_closeup' ? (
        <><circle cx="24" cy="24" r="15" {...L} /><circle cx="19" cy="21" r="2" fill="currentColor" /><circle cx="27" cy="19" r="1.6" fill="currentColor" /><circle cx="25" cy="28" r="2" fill="currentColor" /><path d="M34 34l7 7" {...L} /></>
      ) : view.startsWith('beard') || view === 'chin' ? (
        <><path d="M14 18c0 14 4 22 10 22s10-8 10-22" {...L} /><path d={view === 'chin' ? 'M18 34c2 4 10 4 12 0' : view === 'beard_left' ? 'M14 22c0 8 2 12 5 14' : 'M34 22c0 8-2 12-5 14'} {...mark} strokeWidth={5} stroke="var(--marigold)" /></>
      ) : (
        <><path d="M12 30c0-12 5-20 12-20s12 8 12 20" {...L} /><path d="M12 30c0 6 5 10 12 10s12-4 12-10" {...L} />
          {view === 'hairline' ? <path d="M15 18c5-4 13-4 18 0" stroke="var(--marigold)" strokeWidth={5} fill="none" strokeLinecap="round" /> : <><circle cx="14.5" cy="20" r="3.5" {...mark} /><circle cx="33.5" cy="20" r="3.5" {...mark} /></>}
        </>
      )}
    </svg>
  );
}

/** "Which spot?" — one tap. */
export function ViewPicker({ views, value, onChange }: { views: string[]; value?: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Which spot to track">
      {views.map((v) => {
        const on = v === value;
        const info = VIEW_LABEL[v] ?? { label: v, hint: '', guide: '' };
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)} data-testid={`view-${v}`}
            className={cx('tp-press flex flex-col items-center gap-1 rounded-[16px] border px-2 py-3 text-center', on ? 'border-ink bg-ink text-cream' : 'border-line bg-card text-ink hover:border-ink/40')}>
            <SpotIcon view={v} />
            <span className="text-[14px] font-bold leading-5">{info.label}</span>
            <span className={cx('text-[12px] leading-4', on ? 'text-cream/75' : 'text-ink-soft')}>{info.hint}</span>
          </button>
        );
      })}
    </div>
  );
}

export function toPhotoRef(r: CaptureResult, journeyId: string, blobId: string, view: string, week: number): PhotoRef {
  return { id: uid('p_'), journeyId, blobId, view, takenAt: new Date().toISOString(), week, capture: captureOf(r) };
}

/** What we keep about how a photo was taken: measured values only. */
export function captureOf(r: CaptureResult): PhotoRef['capture'] {
  return { brightness: r.brightness, sharpness: r.sharpness, alignmentScore: r.alignmentScore, alignMethod: r.alignMethod, landmarks: r.landmarks, print: r.print, source: r.source };
}

/** The starting photo of a spot, as the faint guide for lining up a new one. */
export async function ghostOf(first?: PhotoRef): Promise<Ghost | undefined> {
  if (!first?.blobId) return undefined;
  const url = await getBlobUrl(first.blobId);
  return url ? { url, landmarks: first.capture.landmarks, print: first.capture.print } : undefined;
}

/** Save a photo for an existing treatment. If there's no starting photo of that spot yet, this becomes it. */
export async function saveTrackingPhoto(journey: Journey, r: CaptureResult, view: string): Promise<PhotoRef> {
  const blobId = await putBlob(r.blob);
  const week = weekOf(journey.startDate, appNow());
  const photo = toPhotoRef(r, journey.id, blobId, view, week);
  const d = db();
  const firstOfSpot = journey.baseline.photos.find((p) => p.view === view);
  await d.transaction('rw', [d.journeys, d.photos], async () => {
    await d.photos.put(photo);
    if (!firstOfSpot) await d.journeys.update(journey.id, { baseline: { ...journey.baseline, photos: [...journey.baseline.photos, photo] } });
  });
  // Compare with the first photo of this spot in the background (never blocks him): more / about the same /
  // less showing, with how sure — never a count.
  if (firstOfSpot && view !== 'scalp_closeup') {
    analyzeCompare(firstOfSpot, photo, r.blob)
      .then((c) => d.photos.update(photo.id, { analysis: { comparedWithFirst: c.result, visibleScalpRatio: c.nowRatio, notes: c.notes ?? '', confidence: c.confidence } }))
      .catch(() => {});
  }
  return photo;
}

/** The whole flow as a panel: pick the spot, take or upload, done. */
export function TakePhoto({ journey, card, onDone, onCancel, initialView }: { journey: Journey; card: ProductCard; onDone: (p: PhotoRef) => void; onCancel?: () => void; initialView?: string }) {
  const tracked = journey.baseline.photos[0]?.view;
  const [view, setView] = useState<string>(initialView ?? tracked ?? card.photoViews[0]);
  const [camera, setCamera] = useState(false);
  const [saving, setSaving] = useState(false);
  const first = !journey.baseline.photos.some((p) => p.view === view);
  // A faint copy of the first photo of this spot, so the new one lines up — same spot, same angle, fair comparison.
  const [ghost, setGhost] = useState<Ghost | undefined>();
  useEffect(() => {
    let live = true;
    void ghostOf(journey.baseline.photos.find((p) => p.view === view && p.blobId)).then((g) => live && setGhost(g));
    return () => { live = false; };
  }, [journey.baseline.photos, view]);
  return (
    <div className="flex flex-col gap-4" data-testid="take-photo-panel">
      {card.photoViews.length > 1 && (
        <div>
          <p className="mb-2 text-[15px] font-bold">{first ? 'Where are you most worried?' : 'Which spot?'}</p>
          <ViewPicker views={card.photoViews} value={view} onChange={setView} />
        </div>
      )}
      <p className="text-[15px] text-ink-soft">
        {first ? 'This becomes the photo every later one of this spot is compared with. It’s saved privately to your account.' : 'Same spot, same angle as your starting photo. A faint copy of it on the camera helps you line up.'}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setCamera(true)} disabled={saving} className="tp-press inline-flex min-h-[52px] items-center rounded-full bg-ink px-7 text-[17px] font-bold text-cream" data-testid="open-camera">
          {saving ? 'Saving…' : 'Take photo'}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className="min-h-11 px-2 font-semibold text-ink-soft underline underline-offset-[6px]">Not now</button>}
      </div>
      {camera && (
        <GuidedCamera
          kind={cameraKind(card)}
          view={view}
          title={VIEW_LABEL[view]?.guide ?? 'Hold still.'}
          ghost={first ? undefined : ghost}
          onCapture={async (r) => { setCamera(false); setSaving(true); const p = await saveTrackingPhoto(journey, r, view); setSaving(false); onDone(p); }}
          onSkip={() => setCamera(false)}
          skipLabel="Cancel"
          skipTestId="skip-camera"
        />
      )}
    </div>
  );
}

/** Plain words for a comparison with the first photo — "showing" is scalp on the head, skin on a beard. */
export function compareLine(view: string, a?: { comparedWithFirst?: string; confidence: string }, capture?: PhotoRef['capture']) {
  if (!a?.comparedWithFirst) return null;
  const what = view.startsWith('beard') || view === 'chin' ? 'skin' : 'scalp';
  const sure = a.confidence === 'high' ? 'Sure.' : a.confidence === 'medium' ? 'Fairly sure.' : 'Not sure — the light or framing differs from the starting photo.';
  switch (a.comparedWithFirst) {
    case 'less_visible_scalp': return `Less ${what} showing than in your starting photo. ${sure}`;
    case 'about_same': return `About the same as your starting photo. ${sure}`;
    case 'more_visible_scalp': return `More ${what} showing than in your starting photo. ${sure}`;
    default: {
      // say the real reason: the photos didn't match, or they matched but the area wasn't clear enough to read
      const measured = capture?.alignMethod === 'landmarks' || capture?.alignMethod === 'frame';
      return measured && (capture?.alignmentScore ?? 0) >= 0.8
        ? `Hard to tell from these photos — the ${what} isn’t clear enough to read. Part your hair and use bright, even light next time.`
        : 'Hard to tell — the photos don’t line up well. Try the same light and angle next time.';
    }
  }
}
