// Flat, bold illustrations — DESIGN §5: simple shapes in the brand palette, 2.5px ink outlines, no gradients, no faces.
import type { Category } from '@/lib/types';

const INK = '#1c1a26';
const S = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** Category colours (DESIGN §3): hair marigold, beard tomato, energy cobalt, dandruff teal. */
export const CATEGORY: Record<Category, { strong: string; soft: string; cls: string; softCls: string; onStrong: string }> = {
  hair: { strong: 'var(--marigold)', soft: '#ffe7b3', cls: 'bg-marigold', softCls: 'bg-[#ffefcc]', onStrong: 'text-on-color' },
  beard: { strong: 'var(--tomato)', soft: 'var(--blush)', cls: 'bg-tomato', softCls: 'bg-blush', onStrong: 'text-on-color' },
  energy: { strong: 'var(--cobalt)', soft: 'var(--sky)', cls: 'bg-cobalt', softCls: 'bg-sky', onStrong: 'text-white' },
  dandruff: { strong: 'var(--teal)', soft: 'var(--mint)', cls: 'bg-teal', softCls: 'bg-mint', onStrong: 'text-on-color' },
};

export function ProductArt({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      {id === 'minoxidil-5' || id === 'beard-minoxidil' ? (
        <>
          {/* dropper bottle */}
          <rect x="30" y="38" width="36" height="46" rx="10" fill="#fff" {...S} />
          <rect x="38" y="24" width="20" height="16" rx="4" fill={id === 'beard-minoxidil' ? 'var(--tomato)' : 'var(--marigold)'} {...S} />
          <path d="M48 24 V12" {...S} fill="none" />
          <circle cx="48" cy="10" r="4" fill={INK} />
          <rect x="36" y="52" width="24" height="16" rx="4" fill={id === 'beard-minoxidil' ? 'var(--blush)' : '#ffe7b3'} {...S} />
        </>
      ) : id === 'biotin-gummies' ? (
        <>
          {/* jar of gummies */}
          <rect x="24" y="34" width="48" height="50" rx="14" fill="#fff" {...S} />
          <rect x="28" y="22" width="40" height="14" rx="5" fill="var(--marigold)" {...S} />
          <circle cx="40" cy="58" r="7" fill="var(--tomato)" {...S} />
          <circle cx="56" cy="54" r="7" fill="var(--lime)" {...S} />
          <circle cx="50" cy="70" r="7" fill="var(--marigold)" {...S} />
        </>
      ) : id === 't-booster' ? (
        <>
          {/* two capsules */}
          <g transform="rotate(-35 48 48)">
            <rect x="18" y="34" width="60" height="26" rx="13" fill="#fff" {...S} />
            <path d="M48 34 V60" {...S} />
            <path d="M48 34 H65 A13 13 0 0 1 65 60 H48 Z" fill="var(--cobalt)" {...S} />
          </g>
          <circle cx="72" cy="72" r="8" fill="var(--lime)" {...S} />
        </>
      ) : (
        <>
          {/* shampoo bottle */}
          <path d="M32 40 Q32 30 42 30 H54 Q64 30 64 40 V80 Q64 86 58 86 H38 Q32 86 32 80 Z" fill="#fff" {...S} />
          <rect x="42" y="16" width="12" height="14" rx="3" fill={id === 'keto-shampoo' ? 'var(--teal)' : 'var(--marigold)'} {...S} />
          <path d="M54 20 H66" {...S} />
          <rect x="38" y="48" width="20" height="20" rx="5" fill={id === 'keto-shampoo' ? 'var(--mint)' : '#ffe7b3'} {...S} />
        </>
      )}
    </svg>
  );
}

/** Setup step art (DESIGN §6.2): a smiling sun-like blob, a calendar, a mic, a camera. */
export function StepArt({ step, className }: { step: 1 | 2 | 3 | 4; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {step === 1 && (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <path key={i} d={`M${60 + Math.cos(a) * 40} ${60 + Math.sin(a) * 40} L${60 + Math.cos(a) * 52} ${60 + Math.sin(a) * 52}`} {...S} strokeWidth={4} />;
          })}
          <circle cx="60" cy="60" r="30" fill="#fff" {...S} />
          <circle cx="50" cy="56" r="3" fill={INK} />
          <circle cx="70" cy="56" r="3" fill={INK} />
          <path d="M49 68 Q60 77 71 68" fill="none" {...S} />
        </>
      )}
      {step === 2 && (
        <>
          <rect x="22" y="28" width="76" height="70" rx="12" fill="#fff" {...S} />
          <path d="M22 48 H98" {...S} />
          <rect x="22" y="28" width="76" height="20" rx="10" fill="var(--cobalt)" {...S} />
          <path d="M42 20 V36 M78 20 V36" {...S} strokeWidth={4} />
          {[0, 1, 2, 3].map((c) => [0, 1].map((r) => (
            <rect key={`${c}${r}`} x={32 + c * 15} y={58 + r * 16} width="10" height="10" rx="3" fill={c === 2 && r === 0 ? 'var(--marigold)' : 'var(--line)'} {...S} strokeWidth={2} />
          )))}
        </>
      )}
      {step === 3 && (
        <>
          <rect x="44" y="18" width="32" height="54" rx="16" fill="var(--tomato)" {...S} />
          <path d="M32 58 Q32 86 60 86 Q88 86 88 58" fill="none" {...S} />
          <path d="M60 86 V100 M46 100 H74" {...S} />
          <path d="M52 34 H68 M52 44 H68" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      {step === 4 && (
        <>
          <rect x="16" y="36" width="88" height="60" rx="14" fill="#fff" {...S} />
          <path d="M42 36 L48 24 H72 L78 36" fill="var(--teal)" {...S} />
          <circle cx="60" cy="66" r="18" fill="var(--sky)" {...S} />
          <circle cx="60" cy="66" r="8" fill={INK} />
          <circle cx="90" cy="48" r="4" fill="var(--marigold)" {...S} strokeWidth={2} />
        </>
      )}
    </svg>
  );
}
