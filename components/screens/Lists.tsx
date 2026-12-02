'use client';
// Menu pages: Past answers and My photos.
import { useAllowed } from '@/lib/data/consent';
import Link from 'next/link';
import { useAnswers, useActiveJourney, usePhotos } from '@/lib/data/journey';
import { answerHeadline } from '@/lib/answers/copy';
import { formatDate } from '@/lib/utils/time';
import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { ArrowLink, PageHeader, cx } from '@/components/ui/base';
import { compareLine, TakePhoto, wantsPhoto } from '@/components/photos/TakePhoto';
import { PhotoViewer } from '@/components/photos/PhotoViewer';
import { deletePhoto, setStartingPhoto } from '@/lib/photos/manage';
import { PHOTO_EVERY_WEEKS, viewSpec } from '@/lib/photos/views';
import { Spot } from '@/components/illustrations/Spots';
import { Frame, WipeCompare, photoCaption } from '@/components/ui/media';
import type { PhotoRef, Verdict } from '@/lib/types';

const DOT: Record<Verdict, string> = { on_track: 'bg-normal', too_early: 'bg-early', talk_to_doctor: 'bg-doctor' };

export function PastAnswers() {
  const { journey } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  if (!answers) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  const list = [...answers].reverse().filter((a) => !a.safety);
  return (
    <div className="flex w-full flex-1 flex-col" data-testid="past-answers">
      <PageHeader eyebrow="Everything I’ve told you" title="Past answers" sub="Newest first. Each one keeps what you asked and what I compared it with." action={<ArrowLink href="/">Ask something new</ArrowLink>} art={<Spot kind="answers" className="size-28" />} />
      {list.length === 0 ? (
        <Empty kind="answers" title="Nothing asked yet." line="Whenever something worries you, ask on the home screen. Every answer is kept here." href="/" cta="Ask something" />
      ) : (
        <ul className="flex max-w-[860px] flex-col gap-3">
          {list.map((a, i) => (
            <li key={a.id} className="tp-pop" style={{ ['--d' as string]: `${i * 60}ms` }}>
              <Link href={`/answer/${a.id}`} className="tp-press flex items-start gap-4 rounded-[18px] border border-line bg-card p-5 transition-shadow hover:border-ink hover:shadow-[var(--shadow-sticker)]" data-testid="past-answer">
                <span className={`mt-1.5 size-4 shrink-0 rounded-full border border-ink/10 ${DOT[a.verdict]}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink-soft">Week {a.week} · {formatDate(a.createdAt)}</span>
                  <span className="mt-0.5 block font-display text-[20px] font-bold leading-[26px]">{answerHeadline(a)}</span>
                  {a.now.quote && <span className="mt-1 block text-[15px] text-ink-soft">You asked: “{a.now.quote}”</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MyPhotos() {
  const { journey, card, week, loading } = useActiveJourney();
  const photos = usePhotos(journey?.id);
  const [taking, setTaking] = useState<string | true | false>(false); // false, or the spot to start on
  const [just, setJust] = useState<string | null>(null);
  const [open, setOpen] = useState<PhotoRef | null>(null);
  const photosOk = useAllowed('photos');
  useEffect(() => { if (new URLSearchParams(window.location.search).get('take') === '1') setTaking(true); }, []);
  if (!loading && journey === null) {
    return (
      <div className="flex w-full flex-1 flex-col" data-testid="my-photos">
        <PageHeader eyebrow="Same spot, same angle" title="My photos" art={<Spot kind="photos" className="size-28" />} />
        <Empty kind="photos" title="No treatment yet." line="Add the product you’re using first. Photos are kept for each treatment, so you can compare the same spot over time." href="/" cta="Set up" />
      </div>
    );
  }
  if (!photos || !journey || !card) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  const visual = wantsPhoto(card) && photosOk;
  const byTime = (a: PhotoRef, b: PhotoRef) => a.week - b.week || a.takenAt.localeCompare(b.takenAt);
  const isTracking = (p: PhotoRef) => card.photoViews.includes(p.view) || viewSpec(p.view).tracking;
  const tracked = photos.filter(isTracking).sort(byTime);
  const others = photos.filter((p) => !isTracking(p)).sort(byTime);
  const startOf = (view: string) => journey.baseline.photos.find((p) => p.view === view);
  // one section per spot: its starting photo, its latest, and every photo in between
  const spots = [...new Set(tracked.map((p) => p.view))].map((view) => {
    const of = tracked.filter((p) => p.view === view);
    const start = of.find((p) => p.id === startOf(view)?.id) ?? of[0];
    const latest = [...of].reverse().find((p) => p.id !== start.id);
    const lastWeek = of.at(-1)!.week;
    return { view, of, start, latest, next: lastWeek + PHOTO_EVERY_WEEKS };
  });
  const takeButton = visual && !taking ? (
    <button type="button" onClick={() => { setTaking(true); setJust(null); }} className="tp-press inline-flex min-h-[48px] items-center gap-2 rounded-full bg-ink px-6 text-[16px] font-bold text-cream" data-testid="add-photo">
      <Camera size={18} strokeWidth={2.25} aria-hidden="true" /> {tracked.length ? 'Take a new photo' : 'Take your first photo'}
    </button>
  ) : undefined;
  return (
    <div className="flex w-full flex-1 flex-col" data-testid="my-photos">
      <PageHeader eyebrow="Same spot, same angle" title="My photos"
        sub={!photosOk && wantsPhoto(card) ? <>Photos are off — you chose that. <Link href="/privacy" className="font-semibold text-ink underline underline-offset-4" data-testid="photos-off">Turn them on in Settings &amp; privacy</Link> to compare this week with your first day.</> : spots.some((x) => x.latest) ? 'Your starting photo next to the latest. Drag across to compare, or tap any photo to see it full size.' : visual ? 'One photo now, one every few weeks. That’s how you’ll see real change — not memory.' : 'This treatment doesn’t need photos. I’ll ask for one only if it can change an answer.'}
        action={takeButton ?? <ArrowLink href="/">Back to home</ArrowLink>} art={<Spot kind="photos" className="size-28" />} />
      {just && <p className="tp-drop mb-5 max-w-[720px] rounded-[14px] bg-normal-soft px-4 py-3 font-semibold text-on-color" role="status" data-testid="photo-saved">{just}</p>}
      {taking && visual && (
        <section className="tp-rise mb-8 max-w-[720px] rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-label="Take a photo">
          <TakePhoto journey={journey} card={card} initialView={typeof taking === 'string' ? taking : undefined} onCancel={() => setTaking(false)} onDone={(p) => { setTaking(false); setJust(journey.baseline.photos.some((b) => b.view === p.view) ? `Saved. Week ${p.week} is next to your starting photo below.` : 'Saved. This is the starting photo every later one of this spot will be compared with.'); }} />
        </section>
      )}
      {tracked.length === 0 && others.length === 0 ? (
        !taking && <Empty kind="photos" title="No photos yet." line={visual ? 'Take one now: it’s the photo every later one is compared with — same spot, same angle.' : 'This treatment doesn’t need photos.'} href="/" cta="Back to home" />
      ) : (
        <div className="flex flex-col gap-10">
          {spots.map(({ view, of, start, latest, next }) => (
            <section key={view} className="max-w-[860px]" aria-label={`${viewSpec(view).label}: your photos`} data-testid={`spot-${view}`}>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 className="font-display text-[22px] font-extrabold">{viewSpec(view).label}</h2>
                {visual && (next <= week
                  ? <button type="button" onClick={() => { setTaking(view); setJust(null); }} className="tp-press rounded-full bg-marigold px-4 py-1.5 text-[14px] font-bold text-on-color" data-testid={`due-${view}`}>Photo due · take it now</button>
                  : <span className="text-[14px] font-semibold text-ink-soft" data-testid={`next-${view}`}>Next photo: week {next}</span>)}
              </div>
              {latest ? (
                <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                  <div>
                    <CompareSpot start={start} latest={latest} />
                    {compareLine(view, latest.analysis, latest.capture) && (
                      <div className="mt-2 rounded-[12px] bg-wash px-3 py-2" data-testid="compare-line">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-soft">Photo check · a hint, not a diagnosis</p>
                        <p className="text-[14px] font-semibold">{compareLine(view, latest.analysis, latest.capture)}</p>
                      </div>
                    )}
                  </div>
                  <Timeline photos={of} startId={start.id} onOpen={setOpen} />
                </div>
              ) : (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <button type="button" onClick={() => setOpen(start)} className="w-full max-w-[280px] text-left" aria-label={`Open your starting photo of the ${viewSpec(view).label.toLowerCase()}`}>
                    <Frame photo={start} caption={`Starting photo · week ${start.week}`} size="lg" />
                  </button>
                  <p className="max-w-[360px] text-[15px] text-ink-soft">Your starting photo of this spot. Take the next one around week {next} — same spot, same angle — and they’ll sit side by side here.</p>
                </div>
              )}
            </section>
          ))}
          {others.length > 0 && (
            <section aria-label="Photos from your questions">
              <h2 className="eyebrow mb-1">From your questions</h2>
              <p className="mb-3 text-[14px] text-ink-soft">Photos you took to answer a question, like a bottle label. They aren’t progress photos.</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
                {others.map((p) => (
                  <button key={p.id} type="button" onClick={() => setOpen(p)} className="text-left" aria-label={`Open ${viewSpec(p.view).label.toLowerCase()} photo, week ${p.week}`}>
                    <Frame photo={p} caption={`${viewSpec(p.view).label} · week ${p.week}`} size="lg" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
      {open && (
        <PhotoViewer photo={open} isStart={journey.baseline.photos.some((b) => b.id === open.id)} canMakeStart={isTracking(open)}
          onClose={() => setOpen(null)}
          onMakeStart={async () => { await setStartingPhoto(journey, open); setOpen(null); setJust(`Week ${open.week} is now the starting photo of this spot. Later photos are compared with it.`); }}
          onDelete={async () => { await deletePhoto(journey, open); setOpen(null); setJust('Photo deleted from your account and this device.'); }} />
      )}
    </div>
  );
}

/** Starting photo vs latest: drag to compare, or side by side. */
function CompareSpot({ start, latest }: { start: PhotoRef; latest: PhotoRef }) {
  const [mode, setMode] = useState<'drag' | 'side'>('drag');
  return (
    <div>
      <div className="mb-2 inline-flex rounded-full border border-line-strong p-1" role="group" aria-label="How to compare">
        {(['drag', 'side'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={cx('min-h-9 rounded-full px-4 text-[14px] font-bold', mode === m ? 'bg-ink text-cream' : 'text-ink')} data-testid={`compare-${m}`}>
            {m === 'drag' ? 'Drag to compare' : 'Side by side'}
          </button>
        ))}
      </div>
      {mode === 'drag' ? <WipeCompare then={start} now={latest} /> : (
        <div className="grid grid-cols-2 gap-3">
          <Frame photo={start} caption={`Start · week ${start.week}`} size="lg" />
          <Frame photo={latest} caption={`Latest · week ${latest.week}`} size="lg" />
        </div>
      )}
    </div>
  );
}

/** Every photo of a spot, oldest first; tap one to see it full size. */
function Timeline({ photos, startId, onOpen }: { photos: PhotoRef[]; startId: string; onOpen: (p: PhotoRef) => void }) {
  return (
    <div>
      <p className="eyebrow mb-2">Every photo of this spot</p>
      <ol className="grid grid-cols-3 gap-3" data-testid="photo-timeline">
        {photos.map((p) => (
          <li key={p.id} className="relative">
            <button type="button" onClick={() => onOpen(p)} className="w-full text-left" aria-label={`Open photo from week ${p.week}${p.id === startId ? ' (starting photo)' : ''}`} data-testid="timeline-photo">
              <Frame photo={p} caption={`Week ${p.week}`} size="lg" />
            </button>
            {p.id === startId && <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-full bg-marigold px-2 py-0.5 text-[11px] font-bold text-on-color">Start</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Empty({ kind, title, line, href, cta }: { kind: 'answers' | 'photos'; title: string; line: string; href: string; cta: string }) {
  return (
    <div className="tp-rise flex max-w-[560px] flex-col items-center rounded-[24px] border border-dashed border-line-strong px-6 py-10 text-center md:items-start md:text-left">
      <Spot kind={kind} className="size-28" />
      <p className="mt-3 font-display text-[22px] font-bold">{title}</p>
      <p className="mt-1 text-ink-soft">{line}</p>
      <div className="mt-4"><ArrowLink href={href}>{cta}</ArrowLink></div>
    </div>
  );
}
