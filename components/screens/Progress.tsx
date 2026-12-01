'use client';
// Progress: his treatment as one line — the first day, every answer since, where he is now, and what's ahead
// (the check-in I promised, the week it can be fairly judged, the end of the course). Past, now, next.
import Link from 'next/link';
import { Camera, MessageCircle } from 'lucide-react';
import { useActiveJourney, useAnswers, usePhotos } from '@/lib/journey';
import { answerHeadline, phaseLine, pickQuote } from '@/lib/copy';
import { nextCheckWeek } from '@/lib/verdict';
import { addDays, formatDate, toISODate } from '@/lib/time';
import { treatmentShort } from '@/content/catalog';
import type { Verdict } from '@/lib/types';
import { ArrowLink, PageHeader, Panel, cx } from '@/components/primitives/base';
import { ProgressStrip } from './Shell';

const DOT: Record<Verdict, string> = { on_track: 'bg-normal', too_early: 'bg-early', talk_to_doctor: 'bg-doctor' };

type Row = { key: string; week: number; when: string; title: string; body?: string; href?: string; kind: 'start' | 'answer' | 'now' | 'ahead'; dot?: string; tag?: string };

export function Progress() {
  const { journey, card, week } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  const photos = usePhotos(journey?.id);
  if (!journey || !card || !answers || !photos) return <div className="flex-1" />;

  const dateFor = (w: number) => formatDate(toISODate(addDays(journey.startDate, w * 7)));
  const list = answers.filter((a) => !a.safety);
  const last = list[list.length - 1];
  const checkAt = last?.nextStep.checkAtWeek && last.nextStep.checkAtWeek > week ? last.nextStep.checkAtWeek : nextCheckWeek(card, week + 1);
  const first = pickQuote(journey.baseline.transcript, 24);

  const rows: Row[] = [
    {
      key: 'start', week: 0, when: `Week 0 · ${formatDate(journey.startDate)}`, kind: 'start', tag: 'Your first day',
      title: 'You started.',
      body: first ? `You said: “${first}”` : journey.baseline.photos.length ? 'You took a photo to compare against later.' : undefined,
    },
    ...list.map<Row>((a) => ({
      key: a.id, week: a.week, when: `Week ${a.week} · ${formatDate(a.createdAt)}`, kind: 'answer', dot: DOT[a.verdict], href: `/answer/${a.id}`,
      title: answerHeadline(a), body: a.now.quote ? `You asked: “${a.now.quote}”` : undefined,
    })),
    { key: 'now', week, when: `Now · Week ${week}`, kind: 'now', tag: 'You’re here', title: phaseLine(card, week) },
  ];
  const ahead: Row[] = [];
  if (checkAt > week) ahead.push({ key: 'check', week: checkAt, when: `Week ${checkAt} · ${dateFor(checkAt)}`, kind: 'ahead', title: 'Check-in', body: 'I’ll ask how it’s going, and compare it with your first day.' });
  if (card.judgeAtWeek > week && card.judgeAtWeek !== checkAt) ahead.push({ key: 'judge', week: card.judgeAtWeek, when: `Week ${card.judgeAtWeek} · ${dateFor(card.judgeAtWeek)}`, kind: 'ahead', title: 'A fair time to judge', body: 'Before this, most changes are too early to read.' });
  else if (card.judgeAtWeek === checkAt && checkAt > week) ahead[0].body = 'A fair time to judge. I’ll ask how it’s going, and compare it with your first day.';
  if (card.courseWeeks > week && card.courseWeeks !== checkAt && card.courseWeeks !== card.judgeAtWeek) ahead.push({ key: 'end', week: card.courseWeeks, when: `Week ${card.courseWeeks} · ${dateFor(card.courseWeeks)}`, kind: 'ahead', title: 'End of the course', body: 'Time to decide with everything in front of you.' });
  ahead.sort((a, b) => a.week - b.week);

  const snaps = photos.filter((p) => p.week > 0).length;
  return (
    <div className="flex flex-1 flex-col" data-testid="progress">
      <PageHeader
        eyebrow={<><span className="discreet-hide">{treatmentShort(journey, card)}</span><span className="discreet-only">Your treatment</span> · The long view</>}
        title="Your progress, in one line."
        sub="From your first day to the week it can be fairly judged. Every answer you’ve had, in order."
        action={<ArrowLink href="/">Ask something</ArrowLink>}
      />

      <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-label="Where you are">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="font-display text-[56px] font-extrabold leading-[56px] tracking-[-0.02em] md:text-[72px] md:leading-[72px]">Week {week}<span className="text-[0.4em] font-bold tracking-normal text-ink-soft"> of {card.courseWeeks}</span></p>
          <p className="max-w-[360px] text-[15px] text-ink-soft">Started {formatDate(journey.startDate)}. {week < card.judgeAtWeek ? `Week ${card.judgeAtWeek} is the first fair time to judge.` : 'You’re past the point where it can be fairly judged.'}</p>
        </div>
        <div className="mt-5 [&_.text-on-color\/70]:text-ink-soft"><ProgressStrip card={card} week={week} /></div>
      </section>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-labelledby="tl-h">
          <p className="eyebrow">Your timeline</p>
          <h2 id="tl-h" className="mt-1 font-display text-[22px] font-bold">What’s happened, and what’s next</h2>
          <ol className="relative mt-6" data-testid="timeline">
            {[...rows, ...ahead].map((r, i, all) => (
              <li key={r.key} className="tp-rise relative flex gap-4 pb-7 last:pb-0" style={{ ['--d' as string]: `${i * 50}ms` }} data-testid={`tl-${r.kind}`}>
                {i < all.length - 1 && <span className={cx('absolute left-[11px] top-7 h-[calc(100%-22px)] w-0.5', r.kind === 'ahead' || all[i + 1].kind === 'ahead' ? 'border-l-2 border-dashed border-line-strong' : 'bg-line-strong')} aria-hidden="true" />}
                <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center" aria-hidden="true">
                  {r.kind === 'now' ? <span className="grid size-6 place-items-center rounded-full bg-marigold/30"><span className="size-3 rounded-full bg-marigold" /></span>
                    : r.kind === 'ahead' ? <span className="size-4 rounded-full border border-line-strong bg-card" />
                    : r.kind === 'start' ? <span className="size-4 rounded-full bg-ink" />
                    : <span className={cx('size-4 rounded-full', r.dot)} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-soft">
                    {r.when}{r.tag && <span className={cx('rounded-full px-2 py-0.5 normal-case tracking-normal', r.kind === 'now' ? 'bg-marigold text-on-color' : 'bg-wash text-ink')}>{r.tag}</span>}
                  </p>
                  {r.href
                    ? <Link href={r.href} className="mt-1 block font-display text-[18px] font-bold leading-6 underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-marigold">{r.title}</Link>
                    : <p className={cx('mt-1 font-display text-[18px] font-bold leading-6', r.kind === 'ahead' && 'text-ink/80')}>{r.title}</p>}
                  {r.body && <p className="mt-0.5 text-[15px] leading-6 text-ink-soft">{r.body}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Panel icon={<MessageCircle size={19} strokeWidth={2.25} />} tone="bg-mint" eyebrow="Past answers" title={list.length ? `${list.length} answer${list.length === 1 ? '' : 's'}` : 'None yet'} action={<ArrowLink href="/answers">See them all</ArrowLink>}>
            Each one keeps what you asked and what I compared it with.
          </Panel>
          <Panel icon={<Camera size={19} strokeWidth={2.25} />} tone="bg-sky" eyebrow="My photos" title={journey.baseline.photos.length ? `${journey.baseline.photos.length + snaps} photo${journey.baseline.photos.length + snaps === 1 ? '' : 's'}` : 'No photos'} action={<ArrowLink href="/photos">Compare</ArrowLink>}>
            {journey.baseline.photos.length ? 'Same spot, same angle as your first day.' : 'I’ll only ask for one when it can change the answer.'}
          </Panel>
        </div>
      </div>
    </div>
  );
}
