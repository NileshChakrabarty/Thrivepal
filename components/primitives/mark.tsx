// The thrivepal mark — DESIGN §4. Static SVG (no JS animation lib), so it can live in the global chrome.
// `drawing` uses a CSS stroke-dashoffset loop as the loading glyph (reduced-motion safe via globals.css).
export function ThenNowMark({ size = 28, drawing = false, className, title }: { size?: number; drawing?: boolean; className?: string; title?: string }) {
  return (
    <svg width={size * 2} height={size} viewBox="0 0 56 28" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle cx="8" cy="14" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="14" y1="14" x2="42" y2="14" stroke="currentColor" strokeWidth="1.2" pathLength={1} className={drawing ? 'tp-draw' : undefined} />
      <circle cx="48" cy="14" r="5.5" fill="var(--kohl)" stroke="var(--kohl)" strokeWidth="1.5" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={['inline-flex items-center gap-2 text-ink', className].filter(Boolean).join(' ')}>
      <ThenNowMark size={11} />
      <span className="font-serif text-[22px] leading-none tracking-[-0.01em]">thrivepal</span>
    </span>
  );
}
