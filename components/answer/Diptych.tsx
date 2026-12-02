'use client';
// Your first day / Today — DESIGN §6.4: two side-by-side cards (soft colour, then white).
import type { Confidence, PhotoRef } from '@/lib/types';
import { MonoLabel, SerifQuote } from '@/components/ui/base';
import { Frame, PlayStrip, photoCaption } from '@/components/ui/media';

export interface DiptychThen {
  /** The week his starting point was written (0 = first day). */
  week?: number;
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
      <section aria-label="Your first day" style={{ ['--d' as string]: '80ms' }} className={`tp-pop rounded-[20px] border border-ink/10 p-5 text-on-color ${soft}`}>
        <MonoLabel as="h3" className="mb-1 !text-on-color">Week {then.week ?? 0}</MonoLabel>
        <p className="mb-3 font-display text-[20px] font-bold leading-6">{(then.week ?? 0) <= 1 ? 'Your first day' : 'When you joined'}</p>
        {then.quote ? <SerifQuote size="sm" className="!text-on-color">{then.quote}</SerifQuote> : <p className="text-[15px]">You didn’t say anything when you started.</p>}
        {then.photo && <Frame photo={then.photo} caption={photoCaption(then.photo)} className="mt-4" />}
        {(then.audioSrc || then.audioBlobId) && (
          <div className="mt-4">
            <PlayStrip ticks={then.waveform ?? []} src={then.audioSrc} blobId={then.audioBlobId} sample={then.sampleAudio} label="Play your first voice note" testId="play-first" />
          </div>
        )}
      </section>
      <section aria-label={`Today, week ${week}`} style={{ ['--d' as string]: '160ms' }} className="tp-pop rounded-[20px] border border-ink/10 bg-card p-5">
        <MonoLabel as="h3" className="mb-1">Week {week}</MonoLabel>
        <p className="mb-3 font-display text-[20px] font-bold leading-6">Today</p>
        {now.quote && <SerifQuote size="sm">{now.quote}</SerifQuote>}
        {now.finding && <p className="mt-2 text-[15px] text-ink">{now.finding}</p>}
        {now.photo && <Frame photo={now.photo} caption={photoCaption(now.photo)} className="mt-4" batch={now.batch} />}
        {now.photo && then.photo && <p className="mt-3 text-[13px] text-ink-soft">Same spot, same angle — look for yourself first.</p>}
        {now.measurementLine && (
          <div className="mt-3 rounded-2xl bg-cream px-4 py-3" data-testid="measurement-line">
            {now.photo && <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-soft">Photo check · a hint, not a diagnosis</p>}
            <p className="text-[15px] font-semibold leading-[22px] text-ink">{now.measurementLine}</p>
          </div>
        )}
      </section>
    </div>
  );
}
