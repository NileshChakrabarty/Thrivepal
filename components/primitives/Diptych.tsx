'use client';
// Before / Now — DESIGN §6.4: two side-by-side cards, "When you started" (soft colour) and "Today" (white).
import type { Confidence, PhotoRef } from '@/lib/types';
import { MonoLabel, SerifQuote } from './base';
import { Frame, PlayStrip, photoCaption } from './media';

export interface DiptychThen {
  quote?: string;
  markers: string[];
  photo?: PhotoRef;
  audioSrc?: string;
  audioBlobId?: string;
  waveform?: number[];
  sampleAudio?: boolean;
}
export interface DiptychNow {
  quote?: string;
  finding?: string;
  photo?: PhotoRef;
  measurementLine?: string;
  confidence?: Confidence;
  batch?: string;
}

export function Diptych({ then, now, week, soft = 'bg-sky' }: { then: DiptychThen; now: DiptychNow; week: number; soft?: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-testid="diptych">
      <section aria-label="Before, when you started" style={{ ['--d' as string]: '80ms' }} className={`tp-pop rounded-[28px] border-2 border-ink p-5 text-on-color ${soft}`}>
        <MonoLabel as="h3" className="mb-1 !text-on-color">Before</MonoLabel>
        <p className="mb-3 font-display text-[20px] font-bold leading-6">When you started</p>
        {then.quote ? <SerifQuote size="sm" className="!text-on-color">{then.quote}</SerifQuote> : <p className="text-[15px]">You didn’t say anything when you started.</p>}
        {then.photo && <Frame photo={then.photo} caption={photoCaption(then.photo)} className="mt-4" />}
        {(then.audioSrc || then.audioBlobId) && (
          <div className="mt-4">
            <PlayStrip ticks={then.waveform ?? []} src={then.audioSrc} blobId={then.audioBlobId} sample={then.sampleAudio} label="Play your first voice note" testId="play-first" />
          </div>
        )}
      </section>
      <section aria-label={`Now, week ${week}`} style={{ ['--d' as string]: '160ms' }} className="tp-pop rounded-[28px] border-2 border-ink bg-card p-5">
        <MonoLabel as="h3" className="mb-1">Now · week {week}</MonoLabel>
        <p className="mb-3 font-display text-[20px] font-bold leading-6">Today</p>
        {now.quote && <SerifQuote size="sm">{now.quote}</SerifQuote>}
        {now.finding && <p className="mt-2 text-[15px] text-ink">{now.finding}</p>}
        {now.photo && <Frame photo={now.photo} caption={photoCaption(now.photo)} className="mt-4" batch={now.batch} />}
        {now.measurementLine && (
          <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-[15px] font-semibold leading-[22px] text-ink" data-testid="measurement-line">
            {now.measurementLine}
          </p>
        )}
      </section>
    </div>
  );
}
