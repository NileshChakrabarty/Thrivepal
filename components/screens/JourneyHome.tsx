'use client';
// Journey home — PRD §7.3, DESIGN §6.8 / §7. A notebook opened to the next blank page.
import Link from 'next/link';
import { useState } from 'react';
import { useAnswers, useActiveJourney, usePhotos } from '@/lib/journey';
import { appNow, setSettings, useSettings } from '@/lib/settings';
import { daysOfSupplyLeft, shouldRefillEarly } from '@/lib/supply';
import { formatDate } from '@/lib/time';
import { nextCheckWeek } from '@/lib/verdict';
import { CHIP_TYPES } from '@/lib/chips';
import { findProduct } from '@/content/products';
import { Almanac } from '@/components/primitives/Almanac';
import { VerdictMark } from '@/components/primitives/VerdictMark';
import { InkButton, MonoLabel, Sheet, SerifQuote, TextChip } from '@/components/primitives/base';
import { Frame, PlayStrip, WipeCompare, photoCaption } from '@/components/primitives/media';

export function JourneyHome() {
  const { journey, card, week, loading } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  const photos = usePhotos(journey?.id);
  const s = useSettings();
  const [compare, setCompare] = useState(false);

  if (loading) return <div className="flex-1" />;
  if (!journey || !card) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6 pt-6" data-testid="no-journey">
        <h1 className="text-h1">No journey on this phone yet.</h1>
        <p className="text-ink-soft">Set your day one in about 90 seconds, or look around a sample journey first.</p>
        <InkButton href="/start">Start my day one</InkButton>
        <InkButton href="/" variant="quiet">Try a sample journey</InkButton>
      </div>
    );
  }

  const now = appNow();
  const standardDose = card.doseOptions?.includes('twice') ? 'twice' : 'once';
  const daysLeft = daysOfSupplyLeft({ startDate: journey.startDate, lastRefillDate: journey.lastRefillDate, packDays: journey.packDays, doseFrequency: journey.doseFrequency, standardDose }, now);
  const early = shouldRefillEarly(daysLeft, s.courierDelayDays);
  const last = answers?.[answers.length - 1];
  const nextCheck = Math.max(nextCheckWeek(card, week + 1), week + 1);
  const due = journey.nudgesOn ? card.nudges.filter((n) => n.week <= week) : [];
  const toast = due.find((n) => !s.dismissedNudges.includes(`${journey.id}:${n.week}`));
  const dayOnePhotos = (photos ?? []).filter((p) => p.week === 0);
  const latestSameView = (view: string) => (photos ?? []).filter((p) => p.view === view && p.week > 0).sort((a, b) => b.week - a.week)[0];
  const pair = dayOnePhotos.map((p) => ({ then: p, now: latestSameView(p.view) })).find((x) => x.now);
  const also = (journey.alsoUsing ?? []).map((id) => findProduct(id)?.shortName).filter(Boolean);

  return (
    <div className="flex flex-col pt-3" data-testid="journey-home">
      <header>
        <h1 className="text-h1">
          <span className="discreet-hide">{card.shortName}</span>
          <span className="discreet-only">Your journey</span>
        </h1>
        <p className="label-mono mt-1 text-ink" data-testid="week-label">
          Week {week} of {card.courseWeeks}
          <span className="discreet-hide text-ink-soft">{also.length ? ` · with ${also.join(', ')}` : ''}</span>
        </p>
      </header>

      {toast && (
        <div className="mt-5 flex items-center justify-between gap-3 border-y border-rule py-2" role="status" data-testid="nudge-toast">
          <p className="text-[15px] leading-[21px]">{toast.text}</p>
          <button type="button" className="label-mono min-h-11 shrink-0 text-ink-soft hover:text-kohl" onClick={() => setSettings({ dismissedNudges: [...s.dismissedNudges, `${journey.id}:${toast.week}`] })}>
            close
          </button>
        </div>
      )}

      <section className="mt-7" aria-label="Your timeline">
        <Almanac card={card} week={week} checkIns={(answers ?? []).map((a) => ({ week: a.week, answerId: a.id, verdict: a.verdict }))} discreet={s.discreet} />
      </section>

      {/* Centre of gravity */}
      <section className="mt-12" aria-labelledby="off">
        <div className="flex items-center justify-between gap-4">
          <h2 id="off" className="font-serif text-[36px] leading-[40px] tracking-[-0.01em]">Something feels off?</h2>
          <Link href="/doubt?voice=1" aria-label="Record a voice note about what feels off" data-testid="journey-seal" className="grid size-16 shrink-0 place-items-center rounded-full border-[1.5px] border-kohl hover:bg-kohl/5">
            <span className="block size-3 rounded-full bg-kohl" />
          </Link>
        </div>
        <Link href="/doubt" className="mt-3 inline-flex min-h-11 items-center text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]" data-testid="something-feels-off">
          Tell me in your words →
        </Link>
        <div className="mt-3 flex flex-wrap gap-2">
          {CHIP_TYPES.filter((c) => card.category === 'hair' || card.category === 'beard' || c.type !== 'shedding_increase').map((c) => (
            <Link key={c.type} href={`/doubt?chip=${c.type}`} className="inline-flex min-h-11 items-center rounded-full border border-rule-strong px-4 text-[15px] text-ink hover:border-kohl hover:text-kohl">
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      {last && (
        <section className="mt-10" aria-label="Last answer">
          <MonoLabel as="h2" className="mb-2">Last answer · {formatDate(last.createdAt)} · week {last.week}</MonoLabel>
          <Link href={`/answer/${last.id}`} className="block rounded-[14px] border border-rule bg-sheet p-4 hover:border-rule-strong" data-testid="last-answer">
            <VerdictMark verdict={last.verdict} label={last.verdictLabel} size="sm" animate={false} />
            <p className="mt-2 line-clamp-2 text-[15px] leading-[22px] text-ink-soft">{last.whatItMeans}</p>
          </Link>
        </section>
      )}

      <section className="mt-8 flex flex-col gap-1 border-t border-rule pt-4">
        <p className="text-[15px] leading-[22px]">
          Next sensible check: <span className="data-mono">week {nextCheck}</span> <span className="text-ink-soft">(in {nextCheck - week} week{nextCheck - week === 1 ? '' : 's'})</span>
        </p>
        <p className="text-small text-ink-soft">Just information — not a task.</p>
        <p className="label-mono mt-3 text-ink" data-testid="supply">≈ {daysLeft} days of supply left</p>
        {early && <p className="text-small text-ink-soft">Refill early — deliveries to your area can take longer.</p>}
      </section>

      <nav className="mt-6 flex flex-wrap gap-x-5 gap-y-1" aria-label="More">
        <button type="button" onClick={() => setCompare((c) => !c)} className="min-h-11 text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]" aria-expanded={compare} data-testid="compare-toggle">
          compare then &amp; now
        </button>
        <Link href="/decide?mode=refill" className="inline-flex min-h-11 items-center text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]" data-testid="refill-link">refill check</Link>
        <Link href="/decide?mode=stop" className="inline-flex min-h-11 items-center text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]" data-testid="stop-link">I want to stop</Link>
      </nav>

      {compare && (
        <Sheet className="mt-4 p-4" data-testid="compare-sheet">
          <MonoLabel as="h2" className="mb-3">Then &amp; now</MonoLabel>
          {pair ? <WipeCompare then={pair.then} now={pair.now!} /> : null}
          {!pair && dayOnePhotos.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {dayOnePhotos.map((p) => <Frame key={p.id} photo={p} caption={photoCaption(p)} />)}
            </div>
          )}
          <div className="mt-4">
            <SerifQuote size="sm">{journey.baseline.transcript}</SerifQuote>
            <div className="mt-2 flex flex-wrap gap-1">
              {journey.baseline.markers.map((m) => <TextChip key={m.id} size="sm">{m.label}</TextChip>)}
            </div>
            {(journey.baseline.audioSrc || journey.baseline.audioBlobId) && (
              <div className="mt-3"><PlayStrip ticks={journey.baseline.waveform ?? []} src={journey.baseline.audioSrc} blobId={journey.baseline.audioBlobId} sample={journey.isSample} /></div>
            )}
          </div>
        </Sheet>
      )}

    </div>
  );
}
