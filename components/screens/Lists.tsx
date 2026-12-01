'use client';
// Menu pages: Past answers and My photos.
import Link from 'next/link';
import { useAnswers, useActiveJourney, usePhotos } from '@/lib/journey';
import { answerHeadline } from '@/lib/copy';
import { formatDate } from '@/lib/time';
import { ArrowLink, PageHeader } from '@/components/primitives/base';
import { Spot } from '@/components/illustrations/Spots';
import { Frame, WipeCompare, photoCaption } from '@/components/primitives/media';
import type { Verdict } from '@/lib/types';
import { romanize } from '@/lib/voice/romanize';

const DOT: Record<Verdict, string> = { on_track: 'bg-normal', too_early: 'bg-early', talk_to_doctor: 'bg-doctor' };

export function PastAnswers() {
  const { journey } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  if (!answers) return <div className="flex-1" />;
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
                  {a.now.quote && <span className="mt-1 block text-[15px] text-ink-soft">You asked: “{romanize(a.now.quote)}”</span>}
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
  const { journey } = useActiveJourney();
  const photos = usePhotos(journey?.id);
  if (!photos) return <div className="flex-1" />;
  const sorted = [...photos].sort((a, b) => a.week - b.week);
  const first = sorted.filter((p) => p.week === 0);
  const pair = first.map((t) => ({ then: t, now: sorted.filter((p) => p.view === t.view && p.week > 0).pop() })).find((x) => x.now);
  return (
    <div className="flex w-full flex-1 flex-col" data-testid="my-photos">
      <PageHeader eyebrow="Same spot, same angle" title="My photos" sub={pair ? 'Drag across the photo to compare your first day with now.' : 'Photos stay in your account. I only ask for one when it can change the answer.'} action={<ArrowLink href="/">Back to home</ArrowLink>} art={<Spot kind="photos" className="size-28" />} />
      {sorted.length === 0 ? (
        <Empty kind="photos" title="No photos yet." line="I’ll ask for one only when it can change the answer — same spot, same angle as your first day." href="/" cta="Back to home" />
      ) : (
        <>
          {pair && (
            <section className="max-w-[520px]" aria-label="Before and now">
              <WipeCompare then={pair.then} now={pair.now!} />
            </section>
          )}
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
