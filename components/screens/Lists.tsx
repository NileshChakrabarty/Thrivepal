'use client';
// Menu pages: Past answers and My photos.
import Link from 'next/link';
import { useAnswers, useActiveJourney, usePhotos } from '@/lib/journey';
import { answerHeadline } from '@/lib/copy';
import { formatDate } from '@/lib/time';
import { InkButton } from '@/components/primitives/base';
import { Frame, WipeCompare, photoCaption } from '@/components/primitives/media';
import type { Verdict } from '@/lib/types';

const DOT: Record<Verdict, string> = { on_track: 'bg-normal', too_early: 'bg-early', talk_to_doctor: 'bg-doctor' };

export function PastAnswers() {
  const { journey } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  if (!answers) return <div className="flex-1" />;
  const list = [...answers].reverse().filter((a) => !a.safety);
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col pt-4 md:pt-8" data-testid="past-answers">
      <h1 className="text-h1">Past answers</h1>
      {list.length === 0 ? (
        <p className="mt-2 text-ink-soft">Nothing yet. Ask on the home screen.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {list.map((a, i) => (
            <li key={a.id} className="tp-pop" style={{ ['--d' as string]: `${i * 60}ms` }}>
              <Link href={`/answer/${a.id}`} className="tp-press flex items-start gap-4 rounded-[24px] border-2 border-line bg-card p-5 transition-shadow hover:border-ink hover:shadow-[var(--shadow-sticker)]" data-testid="past-answer">
                <span className={`mt-1.5 size-4 shrink-0 rounded-full border-2 border-ink ${DOT[a.verdict]}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink-soft">Week {a.week} · {formatDate(a.createdAt)}</span>
                  <span className="mt-0.5 block font-display text-[21px] font-bold leading-[26px]">{answerHeadline(a)}</span>
                  {a.now.quote && <span className="mt-1 block text-[15px] text-ink-soft">You asked: “{a.now.quote}”</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto pt-10"><InkButton href="/">Ask something new</InkButton></div>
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
    <div className="mx-auto flex w-full max-w-[900px] flex-1 flex-col pt-4 md:pt-8" data-testid="my-photos">
      <h1 className="text-h1">My photos</h1>
      {sorted.length === 0 ? (
        <p className="mt-2 text-ink-soft">No photos yet. You’ll be asked for one when it helps.</p>
      ) : (
        <>
          {pair && (
            <section className="mt-6 max-w-[520px]" aria-label="Before and now">
              <p className="mb-3 text-ink-soft">Drag to compare before and now.</p>
              <WipeCompare then={pair.then} now={pair.now!} />
            </section>
          )}
          <div className="mt-8 grid grid-cols-3 gap-4 md:grid-cols-5">
            {sorted.map((p) => <Frame key={p.id} photo={p} caption={photoCaption(p)} size="lg" />)}
          </div>
        </>
      )}
      <div className="mt-auto max-w-[400px] pt-10"><InkButton href="/">Back to home</InkButton></div>
    </div>
  );
}
