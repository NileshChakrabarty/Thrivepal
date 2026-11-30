'use client';
// The Diptych — DESIGN §6.1. Two sheets like an open notebook: DAY 1 (aged) beside TODAY.
import { motion, useReducedMotion } from 'motion/react';
import type { Confidence, PhotoRef } from '@/lib/types';
import { MonoLabel, SerifQuote, TextChip, ThenNowMark } from './base';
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

export function Diptych({ then, now, week }: { then: DiptychThen; now: DiptychNow; week: number }) {
  const reduce = useReducedMotion();
  const ease = [0.2, 0.7, 0.2, 1] as const;
  return (
    <div className="relative" data-testid="diptych">
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2">
        {/* DAY 1 */}
        <section aria-label="Day one" className="rounded-t-[14px] border border-rule bg-sheet-aged p-3.5 min-[360px]:rounded-l-[14px] min-[360px]:rounded-tr-none min-[360px]:border-r-0">
          <MonoLabel as="h3" className="mb-2">Day 1 · week 0</MonoLabel>
          {then.quote && <SerifQuote size="sm" className="text-ink/85">{then.quote}</SerifQuote>}
          {then.markers.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {then.markers.slice(0, 3).map((m) => (
                <TextChip key={m} size="sm" className="border-ink/30 text-ink-soft">
                  {m}
                </TextChip>
              ))}
            </div>
          )}
          {then.photo && <Frame photo={then.photo} caption={photoCaption(then.photo)} size="sm" className="mt-3" />}
          {(then.audioSrc || then.audioBlobId) && (
            <div className="mt-3">
              <PlayStrip ticks={then.waveform ?? []} src={then.audioSrc} blobId={then.audioBlobId} sample={then.sampleAudio} testId="play-day-one" />
            </div>
          )}
        </section>

        {/* TODAY */}
        <motion.section
          aria-label={`Today, week ${week}`}
          className="relative rounded-b-[14px] border border-rule bg-sheet p-3.5 min-[360px]:rounded-r-[14px] min-[360px]:rounded-bl-none"
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.32, delay: 0.22, ease }}
        >
          {/* notebook spine */}
          <span className="absolute inset-x-3 top-0 h-px bg-rule-strong min-[360px]:inset-x-auto min-[360px]:inset-y-3 min-[360px]:left-0 min-[360px]:h-auto min-[360px]:w-px" aria-hidden="true" />
          <MonoLabel as="h3" className="mb-2 text-ink">Today · week {week}</MonoLabel>
          {now.quote && <SerifQuote size="sm">{now.quote}</SerifQuote>}
          {now.finding && <p className="mt-2 text-[14px] leading-5 text-ink">{now.finding}</p>}
          {now.photo && <Frame photo={now.photo} caption={photoCaption(now.photo)} size="sm" className="mt-3" batch={now.batch} />}
          {now.measurementLine && (
            <p className="data-mono mt-3 text-[12px] leading-[17px] text-ink" data-testid="measurement-line">
              {now.measurementLine}
              {now.confidence && !/confidence/.test(now.measurementLine) && <> · confidence: {now.confidence}</>}
            </p>
          )}
          {(now.photo || now.measurementLine) && <p className="label-mono mt-1.5 text-[10px] text-ink-soft">Trends, not a diagnosis.</p>}
        </motion.section>
      </div>
      {/* then → now connector over the spine */}
      <span className="pointer-events-none absolute left-1/2 top-[13px] hidden -translate-x-1/2 bg-paper px-0.5 text-ink min-[360px]:block" aria-hidden="true">
        <ThenNowMark size={7} />
      </span>
    </div>
  );
}
