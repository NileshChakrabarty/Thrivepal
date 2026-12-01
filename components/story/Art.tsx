// Flat illustrations for the story (DESIGN §5: bold shapes, 2.5px ink outlines, no realistic faces).
const INK = 'var(--ink)';
const sw = 2.5;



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

/** Thrivepal on a phone: the week, a question box, one big button (step "opens"). */
export function AppArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="62" y="14" width="116" height="212" rx="24" fill="var(--ink)" stroke={INK} strokeWidth={sw} />
      <rect x="72" y="30" width="96" height="184" rx="14" fill="var(--cream)" />
      <rect x="80" y="42" width="80" height="44" rx="12" fill="var(--marigold)" stroke={INK} strokeWidth="2" />
      <text x="90" y="72" fontSize="18" fontWeight="800" fill={INK}>Week 5</text>
      <rect x="80" y="96" width="80" height="40" rx="10" fill="var(--card)" stroke={INK} strokeWidth="2" />
      <rect x="88" y="106" width="56" height="6" rx="3" fill="var(--line-strong)" />
      <rect x="88" y="118" width="40" height="6" rx="3" fill="var(--line-strong)" />
      <rect x="80" y="146" width="80" height="24" rx="12" fill="var(--marigold)" stroke={INK} strokeWidth="2" />
      <circle cx="120" cy="194" r="12" fill="var(--marigold)" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A bathroom mirror and a bottle on the shelf (Rohan's every morning). */
export function MirrorArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="50" y="26" width="140" height="150" rx="70" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <path d="M92 70l24-24M104 96l40-40" stroke="var(--sky)" strokeWidth="8" strokeLinecap="round" />
      <rect x="40" y="186" width="160" height="14" rx="7" fill="var(--line-strong)" stroke={INK} strokeWidth={sw} />
      <rect x="140" y="146" width="24" height="40" rx="7" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
      <rect x="146" y="136" width="12" height="12" rx="3" fill="var(--card)" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A wallet with a bill (Arjun's refill day). */
export function WalletArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="60" y="50" width="110" height="64" rx="8" fill="var(--normal-soft)" stroke={INK} strokeWidth={sw} transform="rotate(-8 115 82)" />
      <text x="88" y="92" fontSize="26" fontWeight="800" fill={INK} transform="rotate(-8 115 82)">₹1,000</text>
      <rect x="38" y="98" width="164" height="104" rx="18" fill="#8a5a3c" stroke={INK} strokeWidth={sw} />
      <rect x="148" y="132" width="62" height="36" rx="12" fill="#6e452c" stroke={INK} strokeWidth={sw} />
      <circle cx="170" cy="150" r="6" fill="var(--marigold)" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** A month grid with week 10 circled (check again when it's fair to judge). */
export function CalendarArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="36" y="40" width="168" height="160" rx="18" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="36" y="40" width="168" height="38" rx="18" fill="var(--tomato)" stroke={INK} strokeWidth={sw} />
      <text x="120" y="66" textAnchor="middle" fontSize="17" fontWeight="800" fill="white">WEEK 10</text>
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}-${c}`} x={52 + c * 30} y={92 + r * 26} width="18" height="14" rx="4" fill="var(--line)" />))}
      <circle cx="151" cy="125" r="17" fill="none" stroke="var(--normal)" strokeWidth="5" />
    </svg>
  );
}

/** A nearly empty battery (how tired he used to be). */
export function BatteryArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="40" y="80" width="150" height="80" rx="16" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="190" y="104" width="14" height="32" rx="5" fill={INK} />
      <rect x="52" y="92" width="30" height="56" rx="8" fill="var(--tomato)" stroke={INK} strokeWidth="2" />
      <text x="120" y="200" textAnchor="middle" fontSize="20" fontWeight="800" fill={INK}>4:00 pm</text>
    </svg>
  );
}

/** A bottle with a tick (he refills, knowingly). */
export function BottleArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <rect x="78" y="70" width="70" height="130" rx="18" fill="var(--marigold)" stroke={INK} strokeWidth={sw} />
      <rect x="94" y="44" width="38" height="28" rx="6" fill="var(--card)" stroke={INK} strokeWidth={sw} />
      <rect x="90" y="110" width="46" height="40" rx="8" fill="var(--card)" stroke={INK} strokeWidth="2" />
      <circle cx="168" cy="80" r="30" fill="var(--normal)" stroke={INK} strokeWidth={sw} />
      <path d="M154 80l10 10 18-20" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StoryArt({ art, className }: { art: import('@/content/story').ArtId; className?: string }) {
  switch (art) {
    case 'phone': return <PhoneArt className={className} />;
    case 'app': return <AppArt className={className} />;
    case 'doctor': return <DoctorArt className={className} />;
    case 'why': return <WhyArt className={className} />;
    case 'mirror': return <MirrorArt className={className} />;
    case 'wallet': return <WalletArt className={className} />;
    case 'calendar': return <CalendarArt className={className} />;
    case 'battery': return <BatteryArt className={className} />;
    case 'bottle': return <BottleArt className={className} />;
    default: return <YoursArt className={className} />;
  }
}
