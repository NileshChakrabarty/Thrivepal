'use client';
// Progress: the reason to keep going, told honestly. Not streaks or badges for opening the app — the real shape
// of his treatment: how far he's come, the stage he's in and what's normal there, the stages ahead and when it can
// be fairly judged, his own words from the first day, and every answer since. Past, now, next.
import Link from 'next/link';
import { Camera, Check, ExternalLink, Eye, MessageCircle } from 'lucide-react';
import { useActiveJourney, useAnswers, usePhotos } from '@/lib/data/journey';
import { answerHeadline, pickQuote } from '@/lib/answers/copy';
import { nextCheckWeek, phaseFor } from '@/lib/answers/verdict';
import { addDays, formatDate, toISODate } from '@/lib/utils/time';
import { shopUrl, skuOf, treatmentShort } from '@/content/catalog';
import type { Verdict } from '@/lib/types';
import { ArrowLink, PageHeader, Panel, cx } from '@/components/ui/base';
import { Growth, growthStage } from '@/components/illustrations/Spots';
import { ProductThumb } from '@/components/products/ProductThumb';
import { AddToCalendar } from '@/components/ui/AddToCalendar';
import { StartingPoint, startingLabel } from '@/components/home/StartingPoint';

const COLS: Record<number, string> = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const DOT: Record<Verdict, string> = { on_track: 'bg-normal', too_early: 'bg-early', talk_to_doctor: 'bg-doctor' };

type Row = { key: string; week: number; when: string; title: string; body?: string; href?: string; kind: 'start' | 'answer' | 'now' | 'ahead'; dot?: string; tag?: string };

function Ring({ value, max }: { value: number; max: number }) {
  const r = 52, c = 2 * Math.PI * r;
  const pct = Math.min(1, value / max);
  return (
    <svg viewBox="0 0 128 128" className="size-[128px] shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="64" cy="64" r={r} fill="none" stroke="var(--wash)" strokeWidth="12" />
      <circle cx="64" cy="64" r={r} fill="none" stroke="var(--marigold)" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="tp-ring" style={{ ['--ring-full' as string]: c }} />
    </svg>
  );
}

export function Progress() {
  const { journey, card, week, loading } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  const photos = usePhotos(journey?.id);
  if (!loading && journey === null) {
    return (
      <div className="flex w-full flex-1 flex-col" data-testid="progress-empty">
        <PageHeader eyebrow="Your progress" title="Nothing to show yet." sub="Add the product you’re using, and this page shows where you are, what’s normal now, and what comes next." />
        <div className="max-w-[360px]"><ArrowLink href="/">Set up your treatment</ArrowLink></div>
      </div>
    );
  }
  if (!journey || !card || !answers || !photos) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;

  const name = treatmentShort(journey, card);
  const end = card.courseWeeks;
  const dateFor = (w: number) => formatDate(toISODate(addDays(journey.startDate, w * 7)));
  const list = answers.filter((a) => !a.safety);
  const last = list[list.length - 1];
  const checkAt = last?.nextStep.checkAtWeek && last.nextStep.checkAtWeek > week ? last.nextStep.checkAtWeek : nextCheckWeek(card, week + 1);
  const first = pickQuote(journey.baseline.transcript, 30);
  const current = phaseFor(card, week);
  const stage = Math.max(0, card.phases.indexOf(current));
  const phases = card.phases.filter((p) => p.fromWeek < Math.max(end, week + 1) || p === current);
  const days = Math.max(0, week * 7);
  const judgeIn = card.judgeAtWeek - week;

  const rows: Row[] = [
    { key: 'start', week: 0, when: `Week 0 · ${formatDate(journey.startDate)}`, kind: 'start', tag: 'Your first day', title: 'You started.', body: first && startingLabel(journey).week <= 1 ? `You said: “${first}”` : journey.baseline.photos.length ? 'You took a photo to compare against later.' : undefined },
    ...(first && startingLabel(journey).week > 1 ? [{ key: 'joined', week: startingLabel(journey).week, when: `Week ${startingLabel(journey).week} · ${startingLabel(journey).date}`, kind: 'start' as const, tag: 'When you joined', title: 'Your starting point.', body: `You said: “${first}”` }] : []),
    ...list.map<Row>((a) => ({ key: a.id, week: a.week, when: `Week ${a.week} · ${formatDate(a.createdAt)}`, kind: 'answer', dot: DOT[a.verdict], href: `/answer/${a.id}`, title: answerHeadline(a), body: a.now.quote ? `You asked: “${a.now.quote}”` : undefined })),
    { key: 'now', week, when: `Now · Week ${week}`, kind: 'now', tag: 'You’re here', title: current.whatsNormal },
  ];
  const ahead: Row[] = [];
  if (checkAt > week) ahead.push({ key: 'check', week: checkAt, when: `Week ${checkAt} · ${dateFor(checkAt)}`, kind: 'ahead', title: 'Check-in', body: checkAt === card.judgeAtWeek ? 'A fair time to judge. I’ll ask how it’s going, and compare it with your first day.' : 'I’ll ask how it’s going, and compare it with your first day.' });
  if (card.judgeAtWeek > week && card.judgeAtWeek !== checkAt) ahead.push({ key: 'judge', week: card.judgeAtWeek, when: `Week ${card.judgeAtWeek} · ${dateFor(card.judgeAtWeek)}`, kind: 'ahead', title: 'A fair time to judge', body: 'Before this, most changes are too early to read.' });
  if (end > week && end !== checkAt && end !== card.judgeAtWeek) ahead.push({ key: 'end', week: end, when: `Week ${end} · ${dateFor(end)}`, kind: 'ahead', title: 'End of the course', body: 'Time to decide with everything in front of you.' });
  ahead.sort((a, b) => a.week - b.week);
  const snaps = journey.baseline.photos.length + photos.filter((p) => p.week > 0).length;

  return (
    <div className="flex flex-1 flex-col" data-testid="progress">
      <PageHeader
        eyebrow={<><span className="discreet-hide">{name}</span><span className="discreet-only">Your treatment</span> · The long view</>}
        title={`Week ${week} of ${end}.`}
        sub="Showing up is most of it. Here’s how far you’ve come, what’s normal right now, and what’s ahead."
        action={<ArrowLink href="/">Ask something</ArrowLink>}
      />

      {/* How far he's come */}
      <section className="tp-rise grid items-center gap-6 overflow-hidden rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:grid-cols-[auto_minmax(0,1fr)_auto] md:p-7" aria-label="How far you’ve come" data-testid="progress-hero">
        <Growth stage={growthStage(stage, card.phases.length)} className="size-[132px] shrink-0 md:size-[156px]" label={`Stage ${stage + 1} of ${card.phases.length}: ${current.name}`} />
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2"><ProductThumb journey={journey} size={22} className="!rounded-full" link />Stage {stage + 1} of {card.phases.length}</p>
          <p className="mt-1 font-display text-[28px] font-extrabold leading-8 md:text-[34px] md:leading-10">{cap(current.name)}</p>
          <p className="mt-1 text-[16px] leading-6 text-ink-soft">{current.whatsNormal}</p>
          <ul className="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold">
            <li className="rounded-full bg-wash px-3 py-1.5">{days} days in</li>
            {checkAt > week && <li className="rounded-full bg-wash px-3 py-1.5">Check-in at week {checkAt}</li>}
            <li className={cx('rounded-full px-3 py-1.5 text-on-color', judgeIn > 0 ? 'bg-[#ffefcc]' : 'bg-normal-soft')}>{judgeIn > 0 ? `${judgeIn} week${judgeIn === 1 ? '' : 's'} until a fair judgement` : 'Given a fair try'}</li>
          </ul>
          {skuOf(journey) && (
            <a href={shopUrl(journey, 'product')} target="_blank" rel="noopener noreferrer" className="discreet-hide mt-3 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-bold underline decoration-marigold decoration-2 underline-offset-[5px]" data-testid="view-on-mm">
              View {skuOf(journey)!.name} on Man Matters <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
          {checkAt > week && !journey.isSample && (
            <AddToCalendar className="mt-4" id={`check-${journey.id}-${checkAt}`} date={addDays(journey.startDate, checkAt * 7)} path="/"
              title="Check-in: how’s it going? (thrivepal)" body={`Week ${checkAt}. Open thrivepal and tell me how it’s going — I’ll compare it with when you started.`} label={`Remind me at week ${checkAt}`} />
          )}
        </div>
        <div className="relative grid place-items-center justify-self-start md:justify-self-end">
          <Ring value={week} max={end} />
          <div className="absolute text-center">
            <p className="font-display text-[34px] font-extrabold leading-9">{Math.min(100, Math.round((week / end) * 100))}%</p>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft">of the course</p>
          </div>
        </div>
      </section>

      {/* The stages: done, here, ahead */}
      <section className="mt-8" aria-labelledby="stages-h">
        <p className="eyebrow">The road</p>
        <h2 id="stages-h" className="mt-1 font-display text-[22px] font-bold">Every stage, and where you are</h2>
        <ol className={cx('mt-4 grid gap-3 sm:grid-cols-2', COLS[phases.length] ?? 'lg:grid-cols-5')} data-testid="stages">
          {phases.map((p, i) => {
            const done = week >= p.toWeek && p !== current;
            const here = p === current;
            return (
              <li key={p.fromWeek} className={cx('tp-rise relative flex flex-col rounded-[18px] border p-4', here ? 'border-marigold bg-[#fff6e2] text-on-color shadow-[var(--shadow-card)]' : done ? 'border-line bg-card' : 'border-dashed border-line-strong')} style={{ ['--d' as string]: `${i * 70}ms` }} data-state={here ? 'here' : done ? 'done' : 'ahead'}>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] opacity-70">Weeks {p.fromWeek}–{p.toWeek}</span>
                  {done ? <span className="grid size-6 place-items-center rounded-full bg-normal text-white" role="img" aria-label="Done"><Check size={14} strokeWidth={3} /></span>
                    : here ? <span className="rounded-full bg-marigold px-2 py-0.5 text-[11px] font-bold text-on-color">You’re here</span>
                    : <span className="text-[11px] font-bold text-ink-soft">Ahead</span>}
                </div>
                <Growth stage={growthStage(i, card.phases.length)} className={cx('mx-auto my-2 size-24', !done && !here && 'opacity-50 grayscale')} label={p.name} />
                <p className="font-display text-[17px] font-bold leading-6">{cap(p.name)}</p>
                <p className="mt-1 text-[14px] leading-5 opacity-75">{p.whatsNormal}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* What "working" honestly looks like for this product, so he knows what to watch for in the slow weeks */}
      <section className="mt-8 grid gap-4 rounded-[24px] bg-wash p-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:p-7" aria-labelledby="working-h" data-testid="what-working-looks-like">
        <div>
          <p className="eyebrow">What to watch for</p>
          <h2 id="working-h" className="mt-1 font-display text-[22px] font-bold">What “working” looks like</h2>
          <p className="mt-2 text-[15px] leading-6 text-ink-soft">{card.expectations.whatWorkingMeans}</p>
          <p className="mt-2 text-[15px] leading-6 text-ink-soft">{card.expectations.whenChangeShows}</p>
        </div>
        <ul className="grid content-start gap-2.5">
          {card.signalsOfWorking.map((sig) => (
            <li key={sig} className="flex items-center gap-3 rounded-[14px] bg-card px-4 py-3 text-[15px] font-semibold shadow-[var(--shadow-card)]">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-wash text-ink" aria-hidden="true"><Eye size={15} strokeWidth={2.5} /></span>
              {sig}
            </li>
          ))}
          <li className="px-1 text-[13px] text-ink-soft">Noticed one of these? Tell me on Home — I’ll compare it with when you started.</li>
        </ul>
      </section>

      <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <section className="rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-labelledby="tl-h">
          <p className="eyebrow">Your timeline</p>
          <h2 id="tl-h" className="mt-1 font-display text-[22px] font-bold">What’s happened, and what’s next</h2>
          <ol className="relative mt-6" data-testid="timeline">
            {[...rows, ...ahead].map((r, i, all) => (
              <li key={r.key} className="tp-rise relative flex gap-4 pb-7 last:pb-0" style={{ ['--d' as string]: `${i * 50}ms` }} data-testid={`tl-${r.kind}`}>
                {i < all.length - 1 && <span className={cx('absolute left-[11px] top-7 h-[calc(100%-22px)] w-0.5', r.kind === 'ahead' || all[i + 1].kind === 'ahead' ? 'border-l-2 border-dashed border-line-strong' : 'bg-line-strong')} aria-hidden="true" />}
                <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center" aria-hidden="true">
                  {r.kind === 'now' ? <span className="grid size-6 place-items-center rounded-full bg-marigold/30"><span className="size-3 rounded-full bg-marigold" /></span>
                    : r.kind === 'ahead' ? <span className="size-4 rounded-full border-2 border-line-strong bg-card" />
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
          {!first && !journey.isSample && <StartingPoint journey={journey} card={card} className="sm:col-span-2 xl:col-span-1" />}
          {first && (
            <section className="rounded-[20px] bg-[#ffefcc] p-5 text-on-color sm:col-span-2 md:p-6 xl:col-span-1" aria-label="Why you started" data-testid="why-started">
              <p className="eyebrow !text-on-color/70">Why you started</p>
              <p className="mt-2 font-display text-[20px] font-bold leading-7">“{first}”</p>
              <p className="mt-2 text-[14px] text-on-color/75">You, {startingLabel(journey).week > 1 ? `at week ${startingLabel(journey).week}, ` : ''}on {startingLabel(journey).date}. Worth remembering on a bad day.</p>
            </section>
          )}
          <Panel icon={<MessageCircle size={19} strokeWidth={2.25} />} tone="bg-[#d4f5e4]" eyebrow="Past answers" title={list.length ? `${list.length} answer${list.length === 1 ? '' : 's'}` : 'None yet'} action={<ArrowLink href="/answers">See them all</ArrowLink>}>
            Each one keeps what you asked and what I compared it with.
          </Panel>
          <Panel icon={<Camera size={19} strokeWidth={2.25} />} tone="bg-[#cdebff]" eyebrow="My photos" title={snaps ? `${snaps} photo${snaps === 1 ? '' : 's'}` : 'No photos'} action={<ArrowLink href="/photos">Compare</ArrowLink>}>
            {journey.baseline.photos.length ? 'Same spot, same angle as your first day.' : 'I’ll only ask for one when it can change the answer.'}
          </Panel>
        </div>
      </div>
    </div>
  );
}
