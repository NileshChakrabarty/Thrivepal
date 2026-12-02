'use client';
// Inactivity timeout with a warning, and sign-out that follows him across tabs. See lib/auth/session.ts.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/auth/client';
import { BROADCAST_KEY, endSession, IDLE_MS, lastActive, markActive, WARN_MS } from '@/lib/auth/session';

export function SessionGuard() {
  const { data: session } = useSession();
  const path = usePathname();
  const signedIn = !!session;
  const [warnFor, setWarnFor] = useState<number | null>(null); // seconds left, while the warning shows
  const ending = useRef(false);

  // Activity keeps the session alive.
  useEffect(() => {
    if (!signedIn) return;
    const seen = () => { markActive(); setWarnFor(null); };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, seen, { passive: true }));
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    // Coming back after a long time (closed laptop, closed tab): sign out straight away.
    const prev = lastActive();
    if (prev && Date.now() - prev > IDLE_MS) { end('idle'); return; }
    markActive(true);
    const id = setInterval(check, 5_000);
    return () => { events.forEach((e) => window.removeEventListener(e, seen)); document.removeEventListener('visibilitychange', onVisible); clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  // Signed out in another tab → this tab follows.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === BROADCAST_KEY && e.newValue && signedIn) end('other-tab'); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  function end(reason: 'idle' | 'other-tab') {
    if (ending.current) return;
    ending.current = true;
    void endSession(reason, { next: path });
  }
  function check() {
    const prev = lastActive();
    if (!prev) return;
    const idle = Date.now() - prev;
    if (idle > IDLE_MS) end('idle');
    else if (idle > IDLE_MS - WARN_MS) setWarnFor(Math.max(1, Math.round((IDLE_MS - idle) / 1000)));
    else setWarnFor(null);
  }

  if (!signedIn || warnFor === null) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-[460px] rounded-[20px] bg-ink p-5 text-cream shadow-[var(--shadow-sticker)]" role="alertdialog" aria-labelledby="idle-title" data-testid="idle-warning">
      <p id="idle-title" className="font-display text-[18px] font-bold">Still there?</p>
      <p className="mt-1 text-[15px] text-cream/80">For your privacy, you’ll be signed out in about {warnFor} seconds.</p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => { markActive(true); setWarnFor(null); }} className="tp-press min-h-11 rounded-full bg-marigold px-5 font-bold text-on-color" data-testid="stay-signed-in">Stay signed in</button>
        <button type="button" onClick={() => void endSession('signed-out')} className="min-h-11 px-2 font-semibold text-cream underline underline-offset-4">Sign out</button>
      </div>
    </div>
  );
}
