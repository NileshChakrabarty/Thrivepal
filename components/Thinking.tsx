'use client';
// Loading — DESIGN §7: a short plain line ("Checking…") with a moving marigold bar. No bouncing dots.
import { useEffect, useState } from 'react';

export function Thinking({ line }: { line: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col justify-center gap-5 py-16" role="status" aria-live="polite" data-testid="thinking">
      <p key={slow ? 'slow' : line} className="tp-fade font-display text-[28px] font-extrabold leading-[34px] text-ink md:text-[34px] md:leading-[40px]">
        {slow ? 'Still checking…' : line}
      </p>
      <div className="tp-progress h-3 w-full max-w-[360px] rounded-full border border-ink/10 bg-card" aria-hidden="true" />
    </div>
  );
}
