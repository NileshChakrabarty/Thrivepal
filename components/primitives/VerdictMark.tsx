'use client';
// Verdict marks — DESIGN §6.4: a word in the serif + a simple drawn shape, never colour alone.
import type { Verdict } from '@/lib/types';
import { VERDICT_WORDS } from '@/lib/copy';

const COLOR: Record<Verdict, string> = {
  on_track: 'var(--moss)',
  too_early: 'var(--ochre)',
  talk_to_doctor: 'var(--indigo-ink)',
};
const TEXT: Record<Verdict, string> = {
  on_track: 'text-moss',
  too_early: 'text-ochre-ink',
  talk_to_doctor: 'text-indigo-ink',
};

export function VerdictMark({
  verdict,
  label,
  size = 'lg',
  animate = true,
}: {
  verdict: Verdict;
  label?: string;
  size?: 'lg' | 'sm';
  animate?: boolean;
}) {
  const word = label ?? VERDICT_WORDS[verdict];
  const draw = animate;
  const lg = size === 'lg';
  const stroke = COLOR[verdict];

  return (
    <span
      data-testid="verdict-mark"
      data-verdict={verdict}
      className={`relative inline-flex items-center font-serif ${TEXT[verdict]} ${lg ? 'text-[34px] leading-[40px]' : 'text-[17px] leading-[22px]'} ${draw ? 'tp-stamp' : ''}`}
    >
      {verdict === 'talk_to_doctor' && (
        <svg aria-hidden="true" className={lg ? 'mr-3 h-[44px] w-[10px]' : 'mr-2 h-[22px] w-[6px]'} viewBox="0 0 10 44" preserveAspectRatio="none">
          <path
            d="M9 2 H3 V42 H9"
            fill="none"
            stroke={stroke}
            strokeWidth={lg ? 1.8 : 1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            className={draw ? 'tp-stroke' : undefined}
          />
        </svg>
      )}
      <span className={verdict === 'on_track' ? (lg ? 'px-4 py-1' : 'px-2') : undefined}>{word}</span>
      {verdict === 'on_track' && (
        <svg aria-hidden="true" className="pointer-events-none absolute -inset-x-0.5 -inset-y-1 h-[calc(100%+8px)] w-[calc(100%+4px)] overflow-visible" viewBox="0 0 200 60" preserveAspectRatio="none">
          <path
            d="M108 5 C168 3 197 16 196 31 C195 49 146 57 98 56 C44 55 4 46 5 29 C6 13 46 4 92 4 C104 4 116 6 124 9"
            fill="none"
            stroke={stroke}
            strokeWidth={lg ? 1.6 : 1.2}
            strokeLinecap="round"
            pathLength={1}
            className={draw ? 'tp-stroke' : undefined}
          />
        </svg>
      )}
      {verdict === 'too_early' && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-1.5 h-2 w-full overflow-visible" viewBox="0 0 200 8" preserveAspectRatio="none">
          <g className={draw ? 'tp-scalex' : undefined} style={{ ['--d' as string]: '180ms' }}>
            <line
              x1="1"
              y1="4"
              x2="199"
              y2="4"
              stroke={stroke}
              strokeWidth={lg ? 2.2 : 1.6}
              strokeLinecap="round"
              strokeDasharray="0.1 6"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
      )}
    </span>
  );
}
