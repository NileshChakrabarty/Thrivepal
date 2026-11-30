// Flat illustrations for the story (DESIGN §5: bold shapes, 2.5px ink outlines, no realistic faces).
const INK = 'var(--ink)';
const sw = 2.5;

/** Kabir: a simple friendly figure holding a bottle. */
export function KabirArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <circle cx="120" cy="120" r="104" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      {/* body */}
      <path d="M62 222c4-44 26-66 58-66s54 22 58 66" fill="var(--cobalt)" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M104 158l16 18 16-18" fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      {/* head */}
      <circle cx="120" cy="100" r="38" fill="#c98b62" stroke={INK} strokeWidth={sw} />
      <path d="M84 96c0-26 16-40 36-40s36 12 36 34c-8-10-20-14-30-14-14 0-28 6-42 20z" fill={INK} />
      <circle cx="107" cy="104" r="3.2" fill={INK} />
      <circle cx="133" cy="104" r="3.2" fill={INK} />
      <path d="M110 120c6 5 14 5 20 0" fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" />
      {/* bottle in hand */}
      <rect x="160" y="150" width="30" height="50" rx="8" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
      <rect x="168" y="138" width="14" height="14" rx="3" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="166" y="166" width="18" height="14" rx="3" fill="var(--card)" stroke={INK} strokeWidth={2} />
      <path d="M150 196c6-6 12-6 16-4" fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" />
    </svg>
  );
}

/** Three small answer cards stacked — the other examples. */
export function OthersArt({ className }: { className?: string }) {
  const card = (x: number, y: number, fill: string, r: number) => (
    <g transform={`rotate(${r} ${x + 60} ${y + 40})`}>
      <rect x={x} y={y} width="120" height="80" rx="16" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x={x} y={y} width="120" height="26" rx="16" fill={fill} stroke={INK} strokeWidth={sw} />
      <rect x={x + 14} y={y + 40} width="80" height="8" rx="4" fill="var(--line-strong)" />
      <rect x={x + 14} y={y + 56} width="56" height="8" rx="4" fill="var(--line-strong)" />
    </g>
  );
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      {card(30, 30, 'var(--normal)', -6)}
      {card(90, 80, 'var(--doctor)', 5)}
      {card(40, 140, 'var(--marigold)', -3)}
    </svg>
  );
}

/** Three plain marks for "why this matters": keep going, see a doctor, see the pattern. */
export function WhyArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <circle cx="70" cy="70" r="44" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
      <path d="M52 78l14 12 24-30" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="170" cy="96" r="44" fill="var(--blush)" stroke={INK} strokeWidth={sw} />
      <path d="M154 78v16a16 16 0 0 0 32 0V78M170 110v12a14 14 0 0 0 28 0v-6" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="198" cy="112" r="6" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="40" y="150" width="160" height="66" rx="16" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={58 + i * 28} y={204 - [18, 30, 42, 26, 36][i]} width="16" height={[18, 30, 42, 26, 36][i]} rx="4" fill={['var(--teal)', 'var(--cobalt)', 'var(--tomato)', 'var(--lime)', 'var(--marigold)'][i]} stroke={INK} strokeWidth="2" />
      ))}
    </svg>
  );
}

/** A phone with a smiling sun — "your turn". */
export function YoursArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="70" y="20" width="100" height="200" rx="22" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="104" y="30" width="32" height="8" rx="4" fill={INK} />
      <circle cx="120" cy="104" r="34" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1={120 + Math.cos((a * Math.PI) / 180) * 42} y1={104 + Math.sin((a * Math.PI) / 180) * 42} x2={120 + Math.cos((a * Math.PI) / 180) * 52} y2={104 + Math.sin((a * Math.PI) / 180) * 52} stroke={INK} strokeWidth={sw} strokeLinecap="round" />
      ))}
      <circle cx="110" cy="98" r="3.5" fill={INK} />
      <circle cx="130" cy="98" r="3.5" fill={INK} />
      <path d="M108 112c7 6 17 6 24 0" fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" />
      <rect x="88" y="166" width="64" height="24" rx="12" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
    </svg>
  );
}

/** A calm night: moon, closed phone — "the app stays quiet". */
export function QuietArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <path d="M150 40a56 56 0 1 0 50 82 46 46 0 1 1-50-82z" fill="var(--marigold)" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <rect x="40" y="150" width="160" height="50" rx="14" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="64" y="164" width="72" height="22" rx="8" fill={INK} />
    </svg>
  );
}

export function StoryArt({ art, className }: { art: 'kabir' | 'quiet' | 'others' | 'why' | 'yours'; className?: string }) {
  if (art === 'kabir') return <KabirArt className={className} />;
  if (art === 'others') return <OthersArt className={className} />;
  if (art === 'why') return <WhyArt className={className} />;
  if (art === 'quiet') return <QuietArt className={className} />;
  return <YoursArt className={className} />;
}
