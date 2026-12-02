// The thrivepal wordmark — DESIGN §6.1: heading font, lowercase, a small marigold dot over the "i".
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={['inline-flex items-baseline font-display text-[26px] font-extrabold leading-none tracking-[-0.02em] text-ink', className].filter(Boolean).join(' ')} role="img" aria-label="thrivepal">
      <span aria-hidden="true">thr</span>
      <span aria-hidden="true" className="relative">
        ı
        <span className="absolute left-1/2 top-[-1px] size-[7px] -translate-x-1/2 rounded-full bg-marigold" />
      </span>
      <span aria-hidden="true">vepal</span>
    </span>
  );
}
