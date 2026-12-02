'use client';
// The two-column body of Home and the answer: the thing he acts on (ask, or the answer) leads; "Where you are"
// sits beside it on laptops and under it on phones. The page header above already says the week.
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Journey, ProductCard } from '@/lib/types';
import { phaseLine, pickQuote } from '@/lib/copy';
import { treatmentShort } from '@/content/catalog';
import { phaseFor } from '@/lib/verdict';
import { Growth, growthStage } from '@/components/illustrations/Spots';
import { CATEGORY } from '@/components/illustrations/brand';
import { MonoLabel, SerifQuote } from '@/components/primitives/base';
import { PlayStrip } from '@/components/primitives/media';
import { ProductThumb } from '@/components/ProductThumb';

const SEGMENT = ['bg-marigold', 'bg-tomato', 'bg-teal', 'bg-cobalt', 'bg-lime'];

/** Colourful strip of the treatment weeks, current week marked with a bold dot. */
export function ProgressStrip({ card, week }: { card: ProductCard; week: number }) {
  // The line ends where the recommended course ends (or where he is, if he's gone past it).
  const end = Math.max(card.courseWeeks, week);
  const pos = Math.min(week, end) / end;
  const current = phaseFor(card, week);
  return (
    <div data-testid="progress-strip">
      <div className="relative">
        <div className="flex h-3 gap-1" aria-hidden="true">
          {card.phases.filter((p) => p.fromWeek < end).map((p, i) => (
            <span
              key={p.fromWeek}
              className={`${SEGMENT[i % SEGMENT.length]} ${p === current ? '' : 'opacity-30'} rounded-full`}
              style={{ width: `${((Math.min(p.toWeek, end) - p.fromWeek) / end) * 100}%` }}
            />
          ))}
        </div>
        <span
          className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#1c1a26] shadow-[0_1px_4px_rgb(0_0_0/0.3)]"
          style={{ left: `clamp(10px, ${pos * 100}%, calc(100% - 10px))` }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] font-semibold text-on-color/70" aria-hidden="true">
        <span>Week 0</span>
        <span>Week {end}</span>
      </div>
      <p className="sr-only">Week {week} of {card.courseWeeks}.</p>
    </div>
  );
}

export function WhereYouAre({ journey, card, week, showBefore = true, compact = false }: { journey: Journey; card: ProductCard; week: number; showBefore?: boolean; compact?: boolean }) {
  const cat = CATEGORY[card.category];
  const quote = pickQuote(journey.baseline.transcript, 20);
  const phase = phaseFor(card, week);
  const i = card.phases.indexOf(phase);
  const next = card.phases[i + 1];
  return (
    <aside aria-label="Where you are" className="flex flex-col gap-4" data-testid="where-you-are">
      {compact ? (
        // Home already shows the week and the line at the top: here, what's normal right now and what's next.
        <Link href="/progress" className={`group block rounded-[20px] p-5 text-on-color transition-shadow hover:shadow-[var(--shadow-sticker)] md:p-6 ${cat.softCls}`} data-testid="open-progress">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <MonoLabel as="h2" className="!text-on-color/75">What’s normal now</MonoLabel>
              <p className="mt-1 flex items-center gap-2 text-[14px] font-bold">
                <ProductThumb journey={journey} size={22} className="!rounded-full" />
                <span className="discreet-hide truncate">{treatmentShort(journey, card)}</span>
                <span className="discreet-only">Your treatment</span>
                <span className="text-on-color/80">· Week {week}</span>
              </p>
              <p className="mt-3 font-display text-[26px] font-extrabold leading-8 md:text-[30px] md:leading-9">{phase.name.charAt(0).toUpperCase() + phase.name.slice(1)}</p>
            </div>
            <Growth stage={growthStage(Math.max(0, i), card.phases.length)} className="size-20 shrink-0" />
          </div>
          <p className="mt-2 text-[16px] font-medium leading-6" data-testid="phase-line">{phase.whatsNormal}</p>
          {next && next.fromWeek < Math.max(card.courseWeeks, week + 1) && (
            <p className="mt-3 rounded-[12px] border border-on-color/20 px-3 py-2 text-[14px] leading-5"><span className="font-bold">Next, from week {next.fromWeek}:</span> {next.whatsNormal}</p>
          )}
          <p className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-bold">
            <span className="underline decoration-on-color/40 decoration-2 underline-offset-[6px] group-hover:decoration-on-color">See every stage</span>
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
        </Link>
      ) : (
      <Link href="/progress" className={`group block rounded-[20px] p-5 text-on-color transition-shadow hover:shadow-[var(--shadow-sticker)] md:p-6 ${cat.softCls}`} data-testid="open-progress">
        <MonoLabel as="h2" className="!text-on-color/75">Where you are</MonoLabel>
        <p className="mt-1 flex items-center gap-2 text-[16px] font-bold">
          <ProductThumb journey={journey} size={28} />
          <span className="discreet-hide">{treatmentShort(journey, card)}</span>
          <span className="discreet-only">Your treatment</span>
        </p>
        <p className="font-display text-[44px] font-extrabold leading-[48px] tracking-[-0.02em] md:text-[56px] md:leading-[60px]">Week {week}<span className="text-[0.45em] font-bold tracking-normal text-on-color/60"> of {card.courseWeeks}</span></p>
        <div className="mt-4">
          <ProgressStrip card={card} week={week} />
        </div>
        <p className="mt-4 text-[16px] font-medium leading-6" data-testid="phase-line">{phaseLine(card, week)}</p>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-bold">
          <span className="underline decoration-on-color/40 decoration-2 underline-offset-[6px] group-hover:decoration-on-color">See your progress</span>
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
        </p>
      </Link>
      )}
      {showBefore && <section className="hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] p-5 md:block md:p-6" aria-label="When you started">
        <MonoLabel as="h2">Before</MonoLabel>
        <p className="mb-2 font-display text-[19px] font-bold">When you started</p>
        {quote ? <SerifQuote size="sm">{quote}</SerifQuote> : <p className="text-ink-soft">You didn’t say anything when you started.</p>}
        {(journey.baseline.audioSrc || journey.baseline.audioBlobId) && (
          <div className="mt-3">
            <PlayStrip ticks={journey.baseline.waveform ?? []} src={journey.baseline.audioSrc} blobId={journey.baseline.audioBlobId} sample={journey.isSample} label="Play your first voice note" />
          </div>
        )}
      </section>}
    </aside>
  );
}

export function TreatmentShell({ journey, card, week, children, showBefore, compact }: { journey: Journey; card: ProductCard; week: number; children: ReactNode; showBefore?: boolean; compact?: boolean }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-6">
      <div className="min-w-0">{children}</div>
      <WhereYouAre journey={journey} card={card} week={week} showBefore={showBefore} compact={compact} />
    </div>
  );
}
