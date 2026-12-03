// Original spot illustrations in the brand style: flat colour, soft ink lines, a warm blob behind, no faces.
// Growth is the one picture that moves with him: a plant that grows one stage per phase of his treatment.
import type { ReactNode } from 'react';

const INK = '#1c1a26';
const L = { stroke: INK, strokeWidth: 2.25, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Blob({ fill }: { fill: string }) {
  return <path d="M60 8c22 0 46 12 50 38s-8 52-36 58-56-2-62-28S30 8 60 8Z" fill={fill} />;
}

function Frame({ children, className, bg, label }: { children: ReactNode; className?: string; bg: string; label?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Blob fill={bg} />
      {children}
    </svg>
  );
}

export type SpotKind = 'answers' | 'photos' | 'refill' | 'stop' | 'doctor' | 'privacy' | 'bell' | 'calendar' | 'voice' | 'start';

export function Spot({ kind, className, label }: { kind: SpotKind; className?: string; label?: string }) {
  switch (kind) {
    case 'answers':
      return (
        <Frame className={className} bg="#d4f5e4" label={label}>
          <rect x="18" y="30" width="58" height="36" rx="12" fill="#fff" {...L} />
          <path d="M30 66 l-4 12 14-12" fill="#fff" {...L} />
          <path d="M30 44h34M30 54h22" {...L} />
          <rect x="50" y="56" width="52" height="34" rx="12" fill="var(--normal)" {...L} />
          <path d="M90 90 l6 10-16-10" fill="var(--normal)" {...L} />
          <path d="m66 73 6 6 12-12" {...L} stroke="#fff" strokeWidth={3} fill="none" />
        </Frame>
      );
    case 'photos':
      return (
        <Frame className={className} bg="#cdebff" label={label}>
          <rect x="22" y="38" width="76" height="52" rx="12" fill="#fff" {...L} />
          <path d="M44 38l6-10h20l6 10" fill="#fff" {...L} />
          <circle cx="60" cy="64" r="15" fill="var(--sky)" {...L} />
          <circle cx="60" cy="64" r="7" fill={INK} />
          <circle cx="86" cy="49" r="3" fill="var(--marigold)" />
        </Frame>
      );
    case 'refill':
      return (
        <Frame className={className} bg="#ffefcc" label={label}>
          <path d="M26 46 60 32l34 14v38L60 98 26 84Z" fill="#fff" {...L} />
          <path d="M26 46l34 14 34-14M60 60v38" {...L} fill="none" />
          <path d="M43 39l34 14v12" {...L} fill="none" stroke="var(--marigold)" strokeWidth={5} />
          <path d="M86 18a14 14 0 1 1-12 21" {...L} fill="none" />
          <path d="M72 34l2 6 6-2" {...L} fill="none" />
        </Frame>
      );
    case 'stop':
      return (
        <Frame className={className} bg="#ffd6c9" label={label}>
          <path d="M60 100V22" {...L} strokeWidth={3} />
          <path d="M60 32h34l8 9-8 9H60Z" fill="var(--normal)" {...L} />
          <path d="M60 58H28l-8 9 8 9h32Z" fill="#fff" {...L} />
          <path d="M44 100h32" {...L} strokeWidth={3} />
        </Frame>
      );
    case 'doctor':
      return (
        <Frame className={className} bg="#e3eaff" label={label}>
          <rect x="34" y="20" width="44" height="80" rx="10" fill="#fff" {...L} />
          <path d="M50 28h12" {...L} />
          <rect x="41" y="38" width="30" height="40" rx="6" fill="var(--doctor-soft)" {...L} />
          <path d="M56 48v20M46 58h20" {...L} stroke="var(--doctor)" strokeWidth={4} />
          <path d="M78 58c14 0 18 10 18 18a10 10 0 0 1-20 0" {...L} fill="none" />
          <circle cx="76" cy="86" r="5" fill="var(--marigold)" {...L} />
        </Frame>
      );
    case 'privacy':
      return (
        <Frame className={className} bg="#d4f5e4" label={label}>
          <path d="M60 18l32 12v26c0 22-14 36-32 44-18-8-32-22-32-44V30Z" fill="#fff" {...L} />
          <path d="M40 60c6-9 13-13 20-13s14 4 20 13c-6 9-13 13-20 13s-14-4-20-13Z" fill="var(--mint)" {...L} />
          <circle cx="60" cy="60" r="5" fill={INK} />
          <path d="M42 78 78 42" {...L} strokeWidth={3} />
        </Frame>
      );
    case 'bell':
      return (
        <Frame className={className} bg="#ffefcc" label={label}>
          <path d="M60 24a22 22 0 0 1 22 22v18l8 12H30l8-12V46a22 22 0 0 1 22-22Z" fill="#fff" {...L} />
          <path d="M52 82a8 8 0 0 0 16 0" {...L} fill="none" />
          <circle cx="84" cy="30" r="12" fill="var(--normal)" {...L} />
          <path d="m78 30 4 4 8-8" {...L} stroke="#fff" strokeWidth={3} fill="none" />
        </Frame>
      );
    case 'calendar':
      return (
        <Frame className={className} bg="#ffefcc" label={label}>
          <rect x="22" y="30" width="76" height="66" rx="12" fill="#fff" {...L} />
          <path d="M22 50h76" {...L} />
          <path d="M42 22v16M78 22v16" {...L} strokeWidth={3.5} />
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={36 + i * 16} cy="64" r="3.5" fill={i < 2 ? 'var(--normal)' : '#e8dfd0'} />)}
          {[0, 1, 2, 3].map((i) => <circle key={`b${i}`} cx={36 + i * 16} cy="80" r="3.5" fill={i === 0 ? 'var(--marigold)' : '#e8dfd0'} />)}
        </Frame>
      );
    case 'voice':
      return (
        <Frame className={className} bg="#ffd6c9" label={label}>
          <rect x="46" y="22" width="28" height="48" rx="14" fill="var(--marigold)" {...L} />
          <path d="M36 58a24 24 0 0 0 48 0M60 82v14M48 96h24" {...L} fill="none" />
          <path d="M24 46v12M16 50v4M96 46v12M104 50v4" {...L} />
        </Frame>
      );
    case 'start':
    default:
      return (
        <Frame className={className} bg="#ffefcc" label={label}>
          <circle cx="60" cy="62" r="20" fill="var(--marigold)" {...L} />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = Math.PI + (i * Math.PI) / 4;
            const r2 = (n: number) => +n.toFixed(2);
            return <path key={i} d={`M${r2(60 + Math.cos(a) * 28)} ${r2(62 + Math.sin(a) * 28)}L${r2(60 + Math.cos(a) * 36)} ${r2(62 + Math.sin(a) * 36)}`} {...L} strokeWidth={3} />;
          })}
          <path d="M14 76c20-8 32-6 46 0s28 8 46 0v20H14Z" fill="var(--normal)" {...L} />
        </Frame>
      );
  }
}

/** Plant stage (0–4) for phase i of n, so every product grows from seed to flower. */
export const growthStage = (i: number, n: number) => (n <= 1 ? 4 : Math.round((i * 4) / (n - 1)));

/** A plant that grows one stage per phase: seed, sprout, young stem, leaves, in flower. */
export function Growth({ stage, className, label }: { stage: number; className?: string; label?: string }) {
  const s = Math.max(0, Math.min(4, stage));
  const stemTop = [92, 70, 58, 46, 34][s];
  return (
    <svg viewBox="0 0 160 160" className={className} role="img" aria-label={label ?? `Stage ${s + 1} of 5`}>
      <circle cx="80" cy="80" r="74" fill="#ffefcc" />
      <circle cx="80" cy="80" r="56" fill="#fff6e2" />
      <g transform="translate(80 150) scale(1.14) translate(-80 -144)">
      {/* soil + pot */}
      <path d="M46 104h68l-8 36H54Z" fill="var(--tomato)" {...L} />
      <path d="M42 98h76v10H42Z" fill="#ff7a5f" {...L} />
      <ellipse cx="80" cy="99" rx="30" ry="4" fill="#6b4a3a" />
      {s === 0 && <ellipse cx="80" cy="94" rx="7" ry="5" fill="#8a6a4f" {...L} />}
      {s > 0 && (
        <g className="tp-grow" style={{ transformOrigin: '80px 98px' }}>
          <path d={`M80 98 C80 ${(98 + stemTop) / 2} 82 ${(98 + stemTop) / 2} 80 ${stemTop}`} fill="none" {...L} stroke="#1f8a52" strokeWidth={4} />
          {/* first pair of leaves */}
          <path d={`M80 ${stemTop + 10} c-14 -10 -24 -4 -26 6 c12 6 22 2 26 -6Z`} fill="var(--normal)" {...L} />
          <path d={`M80 ${stemTop + 6} c12 -12 24 -8 26 2 c-12 8 -22 4 -26 -2Z`} fill="#3cc27e" {...L} />
          {s >= 2 && <path d="M80 80 c-16 -6 -26 2 -26 10 c14 4 22 -2 26 -10Z" fill="#3cc27e" {...L} />}
          {s >= 3 && <path d="M80 70 c16 -8 28 0 28 8 c-14 6 -24 0 -28 -8Z" fill="var(--normal)" {...L} />}
          {s >= 4 && (
            <g>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const a = (i * Math.PI) / 3;
                // Rounded: server and browser can differ in the last digit of sin/cos, which breaks hydration.
                const cx = +(80 + Math.cos(a) * 9).toFixed(2), cy = +(stemTop - 4 + Math.sin(a) * 9).toFixed(2), deg = +((a * 180) / Math.PI).toFixed(2);
                return <ellipse key={i} cx={cx} cy={cy} rx="7" ry="5" transform={`rotate(${deg} ${cx} ${cy})`} fill="var(--marigold)" {...L} />;
              })}
              <circle cx="80" cy={stemTop - 4} r="6" fill="var(--tomato)" {...L} />
            </g>
          )}
        </g>
      )}
      </g>
    </svg>
  );
}
