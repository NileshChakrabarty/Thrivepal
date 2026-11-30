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

/** A phone at night: a friend's message and a worried search (beat "noise"). */
export function PhoneArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="62" y="14" width="116" height="212" rx="24" fill="var(--ink)" stroke={INK} strokeWidth={sw} />
      <rect x="72" y="30" width="96" height="184" rx="14" fill="var(--card)" />
      <rect x="80" y="44" width="80" height="34" rx="10" fill="var(--sky)" stroke={INK} strokeWidth="2" />
      <rect x="88" y="52" width="40" height="6" rx="3" fill={INK} />
      <rect x="88" y="64" width="62" height="6" rx="3" fill="var(--line-strong)" />
      <rect x="80" y="88" width="80" height="34" rx="10" fill="var(--blush)" stroke={INK} strokeWidth="2" />
      <rect x="88" y="96" width="34" height="6" rx="3" fill={INK} />
      <rect x="88" y="108" width="56" height="6" rx="3" fill="var(--line-strong)" />
      <rect x="80" y="140" width="80" height="22" rx="11" fill="var(--card)" stroke={INK} strokeWidth="2" />
      <circle cx="92" cy="151" r="5" fill="none" stroke={INK} strokeWidth="2" />
      <line x1="96" y1="155" x2="100" y2="159" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <rect x="106" y="148" width="44" height="6" rx="3" fill="var(--line-strong)" />
      <text x="120" y="200" textAnchor="middle" fontSize="20" fontWeight="800" fill={INK}>11:42</text>
    </svg>
  );
}

/** A clipboard summary and a stethoscope (beat "honest-no"). */
export function DoctorArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="46" y="34" width="120" height="164" rx="16" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="82" y="24" width="48" height="22" rx="8" fill="var(--doctor)" stroke={INK} strokeWidth={sw} />
      <rect x="62" y="64" width="88" height="10" rx="5" fill={INK} />
      {[86, 104, 122, 140].map((y, i) => <rect key={y} x="62" y={y} width={[78, 64, 84, 52][i]} height="8" rx="4" fill="var(--line-strong)" />)}
      <path d="M150 120v28a26 26 0 0 0 52 0v-12" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="202" cy="128" r="12" fill="var(--blush)" stroke={INK} strokeWidth={sw} />
      <path d="M140 120h20" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function StoryArt({ art, className }: { art: 'phone' | 'doctor' | 'why' | 'yours'; className?: string }) {
  if (art === 'phone') return <PhoneArt className={className} />;
  if (art === 'doctor') return <DoctorArt className={className} />;
  if (art === 'why') return <WhyArt className={className} />;
  return <YoursArt className={className} />;
}
