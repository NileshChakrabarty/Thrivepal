'use client';
// First-time tour: on the real Home, one thing at a time — a spotlight, a sentence, Next. Only what he needs.
// Starts once after his first setup (or from the menu: "Show me around"); Esc or "Skip" ends it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type TourStep = { target: string; title: string; body: string };
const DONE = 'tp-tour-done';

export const tourDone = () => { try { return localStorage.getItem(DONE) === '1'; } catch { return true; } };
export const markTourDone = () => { try { localStorage.setItem(DONE, '1'); } catch {} };

/** First visible element for a test id (pages keep hidden copies around). */
function find(id: string): HTMLElement | null {
  const els = [...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];
  return els.find((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed') ?? null;
}

export function Tour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const live = steps.filter((s) => find(s.target)); // skip anything not on this screen
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = live[i];

  const measure = useCallback(() => {
    const el = step && find(step.target);
    setBox(el ? el.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    const el = step && find(step.target);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const t = setTimeout(measure, 350);
    measure();
    return () => clearTimeout(t);
  }, [step, measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [measure]);

  const finish = useCallback(() => { markTourDone(); onClose(); }, [onClose]);
  useEffect(() => {
    card.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, live.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish, live.length, i]);

  if (!step) return null;
  const last = i === live.length - 1;
  const pad = 8;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const phone = vw < 640;
  // Laptop: the card sits beside the spotlight (below if there's room, else above). Phone: a bottom sheet.
  const below = box ? box.bottom + 220 < vh : true;
  const cardStyle: React.CSSProperties = phone || !box
    ? { left: 12, right: 12, bottom: 12 }
    : { left: Math.min(Math.max(16, box.left), vw - 400), top: below ? box.bottom + pad + 12 : undefined, bottom: below ? undefined : vh - box.top + pad + 12, width: 380 };

  // Portalled to <body>: inside the page, its fade-in would trap the overlay beneath the sticky top bar.
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title" data-testid="tour">
      {/* Spotlight: everything else dims; the spotlit thing stays visible (taps go to the tour, not the page) */}
      {box ? (
        <div className="pointer-events-none absolute rounded-[20px] transition-all duration-300 ease-out" style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2, boxShadow: '0 0 0 9999px rgb(28 26 38 / 0.62), 0 0 0 3px var(--marigold)' }} />
      ) : <div className="absolute inset-0 bg-ink/60" />}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      <div ref={card} tabIndex={-1} className="tp-pop absolute rounded-[20px] bg-card p-5 text-ink shadow-[var(--shadow-sticker)] outline-none" style={cardStyle} data-testid="tour-card">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Quick tour · {i + 1} of {live.length}</span>
          <button type="button" onClick={finish} className="min-h-10 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid="tour-skip">Skip</button>
        </div>
        <h2 id="tour-title" className="mt-1 font-display text-[20px] font-bold leading-7">{step.title}</h2>
        <p className="mt-1 text-[15px] leading-6 text-ink-soft">{step.body}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {live.map((_, n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? 'w-5 bg-ink' : 'w-1.5 bg-line-strong'}`} />)}
          </div>
          <div className="flex gap-2">
            {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="tp-press min-h-11 rounded-full border border-line-strong px-4 text-[15px] font-bold" data-testid="tour-back">Back</button>}
            <button type="button" onClick={() => (last ? finish() : setI(i + 1))} className="tp-press min-h-11 rounded-full bg-ink px-5 text-[15px] font-bold text-cream" data-testid="tour-next">{last ? 'Got it' : 'Next'}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The steps on Home — the necessary features only, in the order he'll use them. */
export const HOME_TOUR: TourStep[] = [
  { target: 'home', title: 'Worried? Ask here.', body: 'More hair fall, no change, the price — say it, type it, or tap a worry. I’ll tell you if it’s normal for your week.' },
  { target: 'home-chips', title: 'Or just tap a worry', body: 'The common ones are one tap. You’ll get one straight answer: on track, too early, or talk to a doctor.' },
  { target: 'journey-card', title: 'Your week, at a glance', body: 'How far you are, and the mark for when it can fairly be judged. Tap it for every stage and your full timeline.' },
  { target: 'open-progress', title: 'What’s normal right now', body: 'This changes as you move through the stages, so a normal week never looks like failure.' },
  { target: 'starting-point', title: 'Your starting point', body: 'How it was, in your words. Every answer sets “Today” against this — your proof, not your memory.' },
  { target: 'today', title: 'Coming up', body: 'Your next check-in, and when to reorder — with time for delivery.' },
  { target: 'bell', title: 'Things that need you', body: 'A check-in that’s due or a pack running low shows up here. Nothing else.' },
  { target: 'menu-button', title: 'Everything else', body: 'Refill, stopping, your history, your account — and discreet mode, which hides product names in one tap.' },
];
