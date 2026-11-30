'use client';
// The Almanac — DESIGN §6.3. A ruler of weeks. Never a progress bar, never percentages.
import Link from 'next/link';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ProductCard, Verdict } from '@/lib/types';
import { phaseFor } from '@/lib/verdict';

export interface CheckIn {
  week: number;
  answerId: string;
  verdict: Verdict;
}

export function Almanac({
  card,
  week,
  checkIns = [],
  mini = false,
  caption,
  discreet = false,
}: {
  card: ProductCard;
  week: number;
  checkIns?: CheckIn[];
  mini?: boolean;
  caption?: string;
  discreet?: boolean;
}) {
  const reduce = useReducedMotion();
  const total = Math.max(card.phases[card.phases.length - 1].toWeek, card.courseWeeks, week + 1);
  const pct = (w: number) => (Math.min(w, total) / total) * 100;
  const current = phaseFor(card, week);
  const [openPhase, setOpenPhase] = useState<number | null>(null);
  const shown = openPhase !== null ? card.phases[openPhase] : null;
  const hereX = pct(Math.min(week + 0.5, total));

  return (
    <div className="select-none" data-testid="almanac">
      {/* Phase labels above the ruler, serif italic, separated by thin vertical rules */}
      <div className={`relative ${mini ? 'h-6' : 'h-[46px]'}`}>
        {card.phases.map((ph, i) => {
          const isCurrent = ph === current;
          if (mini && !isCurrent) return null;
          const row = mini ? 0 : i % 2;
          return (
            <button
              key={ph.name}
              type="button"
              onClick={() => setOpenPhase(openPhase === i ? null : i)}
              aria-expanded={openPhase === i}
              aria-label={`Phase: ${ph.name}, weeks ${ph.fromWeek} to ${ph.toWeek}. ${ph.whatsNormal}`}
              className="absolute bottom-0 flex items-end text-left"
              style={{ left: `${pct(ph.fromWeek)}%`, width: `${pct(ph.toWeek) - pct(ph.fromWeek)}%`, height: row ? '50%' : '100%' }}
            >
              <span className="absolute bottom-0 left-0 h-full w-px bg-rule-strong" aria-hidden="true" />
              <span
                className={`absolute left-1.5 whitespace-nowrap font-serif text-[14px] italic leading-4 ${row ? 'bottom-[3px]' : mini ? 'bottom-1' : 'top-0'} ${
                  isCurrent ? 'text-ink' : 'text-ink-soft'
                } ${openPhase === i ? 'underline decoration-kohl underline-offset-2' : ''}`}
              >
                {ph.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Ruler */}
      <div className="relative h-[34px]">
        <svg className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${total * 10} 34`} aria-hidden="true">
          <motion.line
            x1="0"
            y1="1"
            x2={total * 10}
            y2="1"
            stroke="var(--ink)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}
          />
          {Array.from({ length: total + 1 }, (_, w) => (
            <line
              key={w}
              x1={w * 10}
              x2={w * 10}
              y1="1"
              y2={w % 4 === 0 ? 11 : 6}
              stroke={w <= week ? 'var(--ink)' : 'var(--rule-strong)'}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {/* mono week numbers every 4 weeks */}
        {Array.from({ length: Math.floor(total / 4) + 1 }, (_, i) => i * 4).map((w) => (
          <span key={w} className="label-mono absolute top-[14px] -translate-x-1/2 text-[10px] text-ink-soft" style={{ left: `${pct(w)}%` }} aria-hidden="true">
            {w}
          </span>
        ))}
        {/* past check-ins: tiny ink dots on the ruler */}
        {checkIns.map((c) => (
          <Link
            key={c.answerId}
            href={`/answer/${c.answerId}`}
            className="absolute top-[-6px] grid size-[14px] -translate-x-1/2 place-items-center rounded-full"
            style={{ left: `${pct(c.week + 0.5)}%` }}
            aria-label={`Answer from week ${c.week}`}
          >
            <span className="size-[6px] rounded-full bg-ink" />
          </Link>
        ))}
        {/* you are here — a saffron notch */}
        <div className="pointer-events-none absolute top-[-10px] -translate-x-1/2" style={{ left: `${hereX}%` }} aria-hidden="true">
          <svg width="12" height="24" viewBox="0 0 12 24">
            <path d="M1 0 L11 0 L6 7 Z" fill="var(--saffron)" />
            <line x1="6" y1="7" x2="6" y2="22" stroke="var(--saffron)" strokeWidth="1.5" />
          </svg>
        </div>
      </div>

      <div className="mt-0.5 flex items-baseline gap-3" aria-live="polite">
        <span className="label-mono text-ink">Week {week}</span>
        <span className="font-serif text-[17px] leading-[22px] text-ink">
          {shown ? (
            <>
              <em className="not-italic text-ink-soft">
                weeks {shown.fromWeek}–{shown.toWeek} ·{' '}
              </em>
              {shown.whatsNormal}
            </>
          ) : (
            caption ?? (discreet ? `Weeks ${current.fromWeek}–${current.toWeek}` : current.whatsNormal)
          )}
        </span>
      </div>
    </div>
  );
}
