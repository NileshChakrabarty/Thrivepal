'use client';
// Loading — DESIGN §7: a short plain line ("Checking…") with a moving marigold bar. No bouncing dots.
// It appears only if the work takes longer than a moment: fast answers never flash it (the space is kept, so
// nothing jumps either way).
import { useEffect, useState } from 'react';

const SHOW_AFTER_MS = 400; // most answers arrive before this; a slow one shows the line for long enough to read

export function Thinking({ line }: { line: string }) {
  const [shown, setShown] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setShown(true), SHOW_AFTER_MS);
    const b = setTimeout(() => setSlow(true), 6000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (!shown) return <div className="flex flex-1 flex-col py-16" aria-busy="true" />;
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 py-16" role="status" aria-live="polite" data-testid="thinking">
      <p key={slow ? 'slow' : line} className="tp-fade font-display text-[28px] font-extrabold leading-[34px] text-ink md:text-[34px] md:leading-[40px]">
        {slow ? 'Still checking…' : line}
      </p>
      <div className="tp-progress h-3 w-full max-w-[360px] rounded-full border border-ink/10 bg-card" aria-hidden="true" />
    </div>
  );
}
