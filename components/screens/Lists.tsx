'use client';
// Menu pages: Past answers and My photos.
import { useAllowed } from '@/lib/data/consent';
import Link from 'next/link';
import { useAnswers, useActiveJourney, usePhotos } from '@/lib/data/journey';
import { answerHeadline } from '@/lib/answers/copy';
import { formatDate } from '@/lib/utils/time';
import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { ArrowLink, PageHeader } from '@/components/ui/base';
import { compareLine, TakePhoto, VIEW_LABEL, wantsPhoto } from '@/components/photos/TakePhoto';
import { Spot } from '@/components/illustrations/Spots';
import { Frame, WipeCompare, photoCaption } from '@/components/ui/media';
import type { Verdict } from '@/lib/types';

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
  const { journey, card, loading } = useActiveJourney();
  const photos = usePhotos(journey?.id);
  const [taking, setTaking] = useState(false);
  const [just, setJust] = useState<string | null>(null);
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
  const sorted = [...photos].sort((a, b) => a.week - b.week || a.takenAt.localeCompare(b.takenAt));
  // One comparison per spot: the first photo of that spot against the latest.
  const views = [...new Set(sorted.map((p) => p.view))];
  const pairs = views.map((view) => { const of = sorted.filter((p) => p.view === view); return { view, then: of[0], now: of.length > 1 ? of[of.length - 1] : undefined }; });
  const takeButton = visual && !taking ? (
    <button type="button" onClick={() => { setTaking(true); setJust(null); }} className="tp-press inline-flex min-h-[48px] items-center gap-2 rounded-full bg-ink px-6 text-[16px] font-bold text-cream" data-testid="add-photo">
      <Camera size={18} strokeWidth={2.25} aria-hidden="true" /> {sorted.length ? 'Take a new photo' : 'Take your first photo'}
    </button>
  ) : undefined;
  return (
    <div className="flex w-full flex-1 flex-col" data-testid="my-photos">
      <PageHeader eyebrow="Same spot, same angle" title="My photos"
        sub={!photosOk && wantsPhoto(card) ? <>Photos are off — you chose that. <Link href="/privacy" className="font-semibold text-ink underline underline-offset-4" data-testid="photos-off">Turn them on in Settings &amp; privacy</Link> to compare this week with your first day.</> : pairs.some((x) => x.now) ? 'Drag across a photo to compare your first one with the latest.' : visual ? 'One photo now, one every few weeks. That’s how you’ll see real change — not memory.' : 'This treatment doesn’t need photos. I’ll ask for one only if it can change an answer.'}
        action={takeButton ?? <ArrowLink href="/">Back to home</ArrowLink>} art={<Spot kind="photos" className="size-28" />} />
      {just && <p className="tp-drop mb-5 max-w-[720px] rounded-[14px] bg-normal-soft px-4 py-3 font-semibold text-on-color" role="status" data-testid="photo-saved">{just}</p>}
      {taking && visual && (
        <section className="tp-rise mb-8 max-w-[720px] rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-label="Take a photo">
          <TakePhoto journey={journey} card={card} onCancel={() => setTaking(false)} onDone={(p) => { setTaking(false); setJust(journey.baseline.photos.some((b) => b.view === p.view) ? `Saved. Week ${p.week} is next to your first photo below.` : 'Saved. This is the photo every later one of this spot will be compared with.'); }} />
        </section>
      )}
      {sorted.length === 0 ? (
        !taking && <Empty kind="photos" title="No photos yet." line={visual ? 'Take one now: it’s the photo every later one is compared with — same spot, same angle.' : 'This treatment doesn’t need photos.'} href="/" cta="Back to home" />
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            {pairs.map(({ view, then, now }) => (
              <section key={view} className="max-w-[520px]" aria-label={`${VIEW_LABEL[view]?.label ?? view}: first and latest`}>
                <h2 className="eyebrow mb-2">{VIEW_LABEL[view]?.label ?? view}</h2>
                {now ? (
                  <>
                    <WipeCompare then={then} now={now} />
                    {compareLine(view, now.analysis) && (
                      <div className="mt-2 rounded-[12px] bg-wash px-3 py-2" data-testid="compare-line">
                        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-soft">Photo check · a hint, not a diagnosis</p>
                        <p className="text-[14px] font-semibold">{compareLine(view, now.analysis)}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-4">
                    <Frame photo={then} caption={photoCaption(then)} size="lg" />
                    <p className="text-[15px] text-ink-soft">Your first photo of this spot. Take another in a few weeks to compare.</p>
                  </div>
                )}
              </section>
            ))}
          </div>
          <h2 className="eyebrow mt-8">All photos</h2>
          <div className="mt-3 grid grid-cols-3 gap-4 md:grid-cols-5">
            {sorted.map((p) => <Frame key={p.id} photo={p} caption={photoCaption(p)} size="lg" />)}
          </div>
        </>
      )}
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
