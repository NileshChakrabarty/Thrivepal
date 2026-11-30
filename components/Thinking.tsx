'use client';
// Thinking — DESIGN §6.9. The then→now line draws; one honest line of serif text changes in place.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ThenNowMark } from './primitives/base';

export function Thinking({ line }: { line: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col justify-center gap-6 py-16" role="status" aria-live="polite" data-testid="thinking">
      <span className="text-ink"><ThenNowMark size={20} drawing /></span>
      <div className="relative min-h-[64px]">
        <AnimatePresence mode="wait">
          <motion.p
            key={slow ? 'slow' : line}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="font-serif text-[26px] leading-[32px] text-ink"
          >
            {slow ? 'Taking a little longer — still here.' : line}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
