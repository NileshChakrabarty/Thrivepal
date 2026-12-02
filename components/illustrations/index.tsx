// Example drawings (stand-ins for photos in the examples). No real faces, no photos.
import { mulberry32 } from '@/lib/utils/wave';
import type { Illustration } from '@/lib/types';

const STROKE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** Abstract density: dots = hair. Same seed+view always draws the same pattern. */
export function Stipple({ view, density, seed, className }: { view: string; density: number; seed: number; className?: string }) {
  const rnd = mulberry32(seed * 7919 + Math.round(density * 1000));
  const dots: [number, number, number][] = [];
  const isCrown = view === 'crown';
  const isBeard = view.startsWith('beard') || view === 'chin';
  const N = 1400;
  for (let i = 0; i < N; i++) {
    const x = rnd() * 120;
    const y = rnd() * 120;
    let p = 0;
    if (isCrown) {
      const d = Math.hypot(x - 60, y - 62);
      if (d > 46) continue;
      // thinning increases toward the crown centre; density sets how much hair survives
      const centre = Math.max(0, 1 - d / 30);
      p = 0.9 - centre * (1 - density) * 1.6;
    } else if (isBeard) {
      const inFace = ((x - 60) / 38) ** 2 + ((y - 58) / 46) ** 2 < 1;
      if (!inFace || y < 66) continue;
      const mouth = Math.abs(x - 60) < 12 && y > 76 && y < 84;
      if (mouth) continue;
      p = density * (0.6 + 0.4 * Math.sin(x / 9 + seed));
    } else {
      const inHead = ((x - 60) / 38) ** 2 + ((y - 62) / 48) ** 2 < 1;
      if (!inHead || y > 48) continue;
      const temple = view === 'left_temple' ? x < 48 : Math.abs(x - 60) > 20;
      const edge = Math.max(0, (y - 26) / 22);
      p = 0.95 - (temple ? (1 - density) * 1.2 * edge + 0.1 : (1 - density) * 0.5 * edge);
    }
    if (rnd() < p) dots.push([x, y, 0.55 + rnd() * 0.5]);
  }
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`Illustrated density pattern, ${view.replace('_', ' ')}`}>
      {isCrown ? (
        <circle cx="60" cy="62" r="47" {...STROKE} strokeWidth={1.2} />
      ) : (
        <>
          <ellipse cx="60" cy="62" rx="38" ry="48" {...STROKE} strokeWidth={1.2} />
          {!isBeard && <path d="M44 78 q16 6 32 0" {...STROKE} strokeWidth={1} opacity={0.35} />}
        </>
      )}
      <g fill="currentColor">
        {dots.map(([x, y, r], i) => (
          <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(2)} />
        ))}
      </g>
    </svg>
  );
}

/** Hairs on a plain surface around a drain — count is drawn literally. */
export function Drain({ count = 40, seed = 1, className }: { count?: number; seed?: number; className?: string }) {
  const rnd = mulberry32(seed * 131);
  const hairs = Array.from({ length: count }, () => {
    const a = rnd() * Math.PI * 2;
    const r = 18 + rnd() * 36;
    const x = 60 + Math.cos(a) * r;
    const y = 60 + Math.sin(a) * r;
    const len = 8 + rnd() * 14;
    const b = a + (rnd() - 0.5) * 2.4;
    const x2 = x + Math.cos(b) * len;
    const y2 = y + Math.sin(b) * len;
    const cx = (x + x2) / 2 + (rnd() - 0.5) * 10;
    const cy = (y + y2) / 2 + (rnd() - 0.5) * 10;
    return `M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  });
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`Illustration: about ${count} hairs on a plain surface`}>
      <circle cx="60" cy="60" r="13" {...STROKE} strokeWidth={1.2} />
      <path d="M50 56h20M48 60h24M50 64h20" {...STROKE} strokeWidth={1} opacity={0.6} />
      <g {...STROKE} strokeWidth={0.7}>
        {hairs.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}

const TINTS = { clear: 'transparent', light_yellow: '#E8D49A', yellow: '#D9B655', dark: '#8A5B2B' };

export function Bottle({ tint = 'clear', className, batch }: { tint?: keyof typeof TINTS; className?: string; batch?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`Illustration: bottle with ${tint.replace('_', ' ')} liquid`}>
      <path d="M50 14h20v10H50z" {...STROKE} />
      <path d="M52 24v8c-10 4-14 10-14 18v52a6 6 0 0 0 6 6h32a6 6 0 0 0 6-6V50c0-8-4-14-14-18v-8" {...STROKE} />
      <path d="M39 56h42v50a4 4 0 0 1-4 4H43a4 4 0 0 1-4-4z" fill={TINTS[tint]} opacity={0.55} />
      <rect x="44" y="64" width="32" height="24" rx="1" {...STROKE} strokeWidth={1} />
      <path d="M44 68h3M44 68v3M76 68h-3M76 68v3M44 84v3h3M76 84v3h-3" {...STROKE} strokeWidth={0.8} />
      <text x="60" y="79" textAnchor="middle" fontSize="6.5" fontFamily="var(--font-mono)" fill="currentColor">
        {batch ?? 'BATCH'}
      </text>
    </svg>
  );
}

export function IllustrationView({ ill, className, batch }: { ill: Illustration; className?: string; batch?: string }) {
  if (ill.kind === 'drain') return <Drain count={ill.count} seed={ill.seed} className={className} />;
  if (ill.kind === 'bottle') return <Bottle tint={ill.tint} className={className} batch={batch} />;
  return <Stipple view={ill.view} density={ill.density} seed={ill.seed} className={className} />;
}

/** Simple line portraits — a few strokes, no facial detail. */
export function LinePortrait({ variant, className }: { variant: string; className?: string }) {
  const hair: Record<string, string> = {
    a: 'M30 44c2-16 14-26 30-26s28 9 30 24c-6-6-12-8-18-8-6 4-16 6-26 4-6 0-12 2-16 6z', // receding temples
    b: 'M30 40c4-14 16-22 30-22 16 0 26 8 30 22-8-4-18-6-30-6s-22 2-30 6z', // short crop
    c: 'M30 46c0-18 12-28 30-28s30 10 30 28c-4-8-10-12-16-12-4 2-10 3-14 3s-10-1-14-3c-6 0-12 4-16 12z', // thinner crown
    d: 'M28 46c0-20 14-30 32-30s32 10 32 30c-2-4-6-8-10-9-2 4-8 6-12 4-4 3-10 3-14 0-4 2-10 0-12-4-6 1-12 4-16 9z', // wavy
  };
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <g {...STROKE}>
        <path d="M32 50c0 26 12 44 28 44s28-18 28-44" />
        <path d={hair[variant] ?? hair.b} />
        <path d="M30 56c-4 0-5 8 0 10M90 56c4 0 5 8 0 10" strokeWidth={1.2} />
        <path d="M60 60v10l-3 2" strokeWidth={1.1} opacity={0.7} />
        <path d="M48 94c-2 8-12 12-24 16M72 94c2 8 12 12 24 16" />
      </g>
    </svg>
  );
}

export function Comb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <g {...STROKE}>
        <path d="M6 10h52v8H6z" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${9 + i * 4.3} 18v14`} strokeWidth={1.2} />
        ))}
      </g>
    </svg>
  );
}

/** "Glad it helped." — a small line drawing for the need-is-over ending. */
export function DoorAjar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <g {...STROKE}>
        <path d="M30 84V12h44v72" />
        <path d="M30 12l28 8v70l-28-6" />
        <circle cx="52" cy="52" r="1.6" fill="currentColor" />
        <path d="M80 70c6-10 16-12 26-8" strokeDasharray="2 4" />
        <path d="M10 84h100" />
      </g>
    </svg>
  );
}
