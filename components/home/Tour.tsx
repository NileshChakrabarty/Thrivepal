'use client';
// First-time tour, built to be understood at a glance, not read:
//   · five steps, each a bold few-word headline and at most one short line;
//   · every step says what it wants: "Do this" (something to tap) or "Look here" (something to notice);
//   · it points — a bouncing arrow aimed at the exact spot, a breathing ring around it, a numbered badge on it,
//     and the card's tail aimed at it.
// Starts once after his first setup (or from the menu: "Show me around"); Esc or "Skip tour" ends it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, Pointer } from 'lucide-react';
import { cx } from '@/components/ui/base';

export type TourStep = { target: string; kind: 'do' | 'see'; title: string; body: string };
const DONE = 'tp-tour-done';

export const tourDone = () => { try { return localStorage.getItem(DONE) === '1'; } catch { return true; } };
export const markTourDone = () => { try { localStorage.setItem(DONE, '1'); } catch {} };

/** First visible element for a test id (pages keep hidden copies around). */
function find(id: string): HTMLElement | null {
  const els = [...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];
  return els.find((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed') ?? null;
}

const CARD_W = 340;
const ARROW = 52; // room for the arrow between card and spotlight

export function Tour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const live = steps.filter((s) => find(s.target)); // skip anything not on this screen
  const [i, setI] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [cardH, setCardH] = useState(190);
  const card = useRef<HTMLDivElement>(null);
  const step = live[i];

  const measure = useCallback(() => {
    const el = step && find(step.target);
    setBox(el ? el.getBoundingClientRect() : null);
    if (card.current) setCardH(card.current.offsetHeight);
  }, [step]);

  useLayoutEffect(() => {
    const el = step && find(step.target);
    if (!el) return;
    const phone = window.innerWidth < 640;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // Keep the spotlit thing fully in view, clear of the sticky top bar (and of the card, which on a phone is a
    // bottom sheet): near the top on a phone or when it's tall, centred otherwise.
    const r = el.getBoundingClientRect();
    const tall = r.height > window.innerHeight - 320;
    const top = phone || tall ? window.scrollY + r.top - 100 : window.scrollY + r.top - (window.innerHeight - r.height) / 2;
    window.scrollTo({ top: Math.max(0, top), behavior });
    const t = setTimeout(measure, 380);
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
  const pad = 10;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const phone = vw < 640;

  // Where the card goes: below the spotlight if it fits, else above; a tall target gets the card beside it.
  // On a phone the card is a bottom sheet and the arrow points up from it.
  let place: 'below' | 'above' | 'side' | 'sheet' = 'sheet';
  if (!phone && box) {
    if (box.bottom + pad + ARROW + cardH + 12 < vh) place = 'below';
    else if (box.top - pad - ARROW - cardH - 12 > 64) place = 'above';
    else place = 'side';
  }
  const cx0 = box ? box.left + box.width / 2 : vw / 2;
  const cardLeft = place === 'side'
    ? (box && vw - box.right > CARD_W + 40 ? box.right + pad + 24 : Math.max(16, (box?.left ?? 0) - CARD_W - pad - 24))
    : Math.min(Math.max(16, cx0 - CARD_W / 2), vw - CARD_W - 16);
  const cardStyle: React.CSSProperties = place === 'sheet' || !box
    ? { left: 12, right: 12, bottom: 12 }
    : place === 'below' ? { left: cardLeft, top: box.bottom + pad + ARROW, width: CARD_W }
    : place === 'above' ? { left: cardLeft, bottom: vh - box.top + pad + ARROW, width: CARD_W }
    : { left: cardLeft, top: Math.min(Math.max(80, box.top + 24), vh - cardH - 16), width: CARD_W };
  // the arrow sits between card and spotlight, over the spotlight's centre (clamped into view)
  const arrowX = Math.min(Math.max(28, cx0), vw - 28);
  const sideTop = typeof cardStyle.top === 'number' ? cardStyle.top + 30 : 120;
  const toRight = !!box && cardLeft > box.right; // card to the right of the spotlight: the arrow points left
  const arrow: { dir: 'up' | 'down' | 'left' | 'right'; left: number; top: number } | null = !box ? null
    : place === 'below' ? { dir: 'up', left: arrowX, top: box.bottom + pad + 4 }
    : place === 'above' ? { dir: 'down', left: arrowX, top: box.top - pad - ARROW + 4 }
    : place === 'sheet' ? (box.bottom + pad + ARROW < vh - cardH - 16 ? { dir: 'up', left: arrowX, top: box.bottom + pad + 4 } : null) // a tall spotlight already fills the view: no arrow needed
    : { dir: toRight ? 'left' : 'right', left: toRight ? cardLeft - 30 : cardLeft + CARD_W + 30, top: sideTop };
  const tailLeft = Math.min(Math.max(24, arrowX - cardLeft), CARD_W - 24);

  // Portalled to <body>: inside the page, its fade-in would trap the overlay beneath the sticky top bar.
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" data-testid="tour" data-step={step.target}>
      {/* Spotlight: everything else dims; the spotlit thing stays bright with a breathing marigold ring. */}
      {box ? (
        <div className="pointer-events-none absolute rounded-[22px] transition-all duration-300 ease-out" style={{ left: box.left - pad, top: box.top - pad, width: box.width + pad * 2, height: box.height + pad * 2, boxShadow: '0 0 0 9999px rgb(20 18 28 / 0.72)' }}>
          <div className="tp-ring absolute inset-0 rounded-[22px] border-[4px] border-marigold" />
          <span className="absolute -left-3 -top-3 grid size-9 place-items-center rounded-full border-[3px] border-card bg-marigold font-display text-[17px] font-extrabold text-on-color shadow-[var(--shadow-card)]" aria-hidden="true" data-testid="tour-badge">{i + 1}</span>
        </div>
      ) : <div className="absolute inset-0 bg-ink/70" />}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

      {/* The arrow: points at exactly what this step is about */}
      {arrow && (
        <div className="pointer-events-none absolute -translate-x-1/2" style={{ left: arrow.left, top: arrow.top, height: ARROW - 8 }} aria-hidden="true" data-testid="tour-arrow">
          <span className={cx('grid size-11 place-items-center rounded-full bg-marigold text-on-color shadow-[var(--shadow-sticker)]', { up: 'tp-nudge-up', down: 'tp-nudge-down', left: 'tp-nudge-left', right: 'tp-nudge-right' }[arrow.dir])}>
            {{ up: <ArrowUp size={24} strokeWidth={3} />, down: <ArrowDown size={24} strokeWidth={3} />, left: <ArrowLeft size={24} strokeWidth={3} />, right: <ArrowRight size={24} strokeWidth={3} /> }[arrow.dir]}
          </span>
        </div>
      )}

      <div ref={card} tabIndex={-1} className="tp-pop absolute rounded-[20px] border-2 border-marigold bg-ink p-5 text-cream shadow-[0_18px_48px_rgb(0_0_0/0.35)] outline-none" style={cardStyle} data-testid="tour-card" data-kind={step.kind}>
        {/* the card's tail, aimed at the spotlight */}
        {(place === 'below' || place === 'above') && (
          <span className={cx('absolute size-4 rotate-45 bg-ink border-marigold', place === 'below' ? 'border-l-2 border-t-2' : 'border-b-2 border-r-2')} style={{ left: tailLeft - 8, ...(place === 'below' ? { top: -9 } : { bottom: -9 }) }} aria-hidden="true" />
        )}
        <div className="flex items-center justify-between gap-3">
          <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold uppercase tracking-[0.05em]', step.kind === 'do' ? 'bg-marigold text-[#1c1a26]' : 'bg-[#bfe3ff] text-[#1c1a26]')} data-testid="tour-kind">
            {step.kind === 'do' ? <Pointer size={15} strokeWidth={2.75} aria-hidden="true" /> : <Eye size={15} strokeWidth={2.75} aria-hidden="true" />}
            {step.kind === 'do' ? 'Do this' : 'Look here'}
          </span>
          <span className="font-display text-[15px] font-extrabold text-marigold">{i + 1}<span className="text-cream/60"> / {live.length}</span></span>
        </div>
        <h2 id="tour-title" className="mt-3 font-display text-[26px] font-extrabold leading-[30px] tracking-[-0.01em] text-cream">{step.title}</h2>
        <span className="mt-2 block h-1 w-10 rounded-full bg-marigold" aria-hidden="true" />
        <p id="tour-body" className="mt-2 text-[16px] font-medium leading-6 text-cream/85">{step.body}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={finish} className="min-h-10 px-1 text-[14px] font-semibold text-cream/70 underline underline-offset-4 hover:text-cream" data-testid="tour-skip">Skip tour</button>
          <div className="flex gap-2">
            {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="tp-press min-h-11 rounded-full border border-cream/35 px-4 text-[15px] font-bold text-cream hover:border-cream" data-testid="tour-back">Back</button>}
            <button type="button" onClick={() => (last ? finish() : setI(i + 1))} className="tp-press min-h-11 rounded-full bg-marigold px-6 text-[15px] font-extrabold text-[#1c1a26] hover:brightness-105" data-testid="tour-next">{last ? 'Done' : 'Next'}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The essentials on Home, in the order he'll use them. Headline says it; the line adds one useful fact. */
export const HOME_TOUR: TourStep[] = [
  { target: 'home', kind: 'do', title: 'Ask about any worry here', body: 'Talk, type, or tap one. You’ll hear if it’s normal for your week.' },
  { target: 'journey-card', kind: 'see', title: 'This is your week', body: 'How far you are. Tap it to see every stage.' },
  { target: 'starting-point', kind: 'see', title: 'This is where you started', body: 'Every answer compares today with this.' },
  { target: 'today', kind: 'see', title: 'This is what’s next', body: 'Your next check-in, and when to reorder.' },
  { target: 'menu-button', kind: 'do', title: 'Everything else is in here', body: 'Refill, stopping, your history and settings.' },
];
