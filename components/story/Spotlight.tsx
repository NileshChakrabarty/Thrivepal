'use client';
// Guides inside the real app: a cream scrim with a cut-out around one element, and a label.
// Both follow the live element as the page lays out, scrolls or resizes. They never block clicks.
import { useEffect, useState } from 'react';

type Rect = { x: number; y: number; w: number; h: number };

function useRect(testId: string | null) {
  const [rect, setRect] = useState<Rect | null>(null);
  useEffect(() => {
    if (!testId) { setRect(null); return; }
    let raf = 0;
    let last = '';
    const tick = () => {
      const el = [...document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)].find((e) => e.offsetParent !== null);
      const r = el?.getBoundingClientRect();
      const next = r && r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
      const key = next ? `${Math.round(next.x)},${Math.round(next.y)},${Math.round(next.w)},${Math.round(next.h)}` : '';
      if (key !== last) { last = key; setRect(next); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [testId]);
  return rect;
}

/** Scrim + cut-out + label pointing at the element to tap. */
/** `avoidTop`: the bottom edge of anything pinned above (the story's guide card); the label never goes under it. */
export function Spotlight({ target, label, avoidTop }: { target: string; label: string; avoidTop?: () => number }) {
  const r = useRect(target);
  if (!r) return null;
  const pad = 10;
  const x = r.x - pad, y = r.y - pad, w = r.w + pad * 2, h = r.h + pad * 2, rad = Math.min(36, h / 2);
  const vw = typeof window === 'undefined' ? 0 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 0 : window.innerHeight;
  // Wide screens: below, at the right end. Phones: above, unless that would sit under the pinned guide card.
  const topLimit = Math.max(0, avoidTop?.() ?? 0) + 8;
  const roomAbove = y - 52 >= topLimit;
  const below = vw >= 768 ? y + h + 64 < vh || !roomAbove : !roomAbove;
  return (
    <div className="pointer-events-none fixed inset-0 z-30" data-testid="spotlight" aria-hidden="true">
      <svg width={vw} height={vh} className="absolute inset-0">
        <path
          fillRule="evenodd"
          fill="color-mix(in srgb, var(--cream) 72%, transparent)"
          d={`M0 0H${vw}V${vh}H0Z M${x + rad} ${y}H${x + w - rad}A${rad} ${rad} 0 0 1 ${x + w} ${y + rad}V${y + h - rad}A${rad} ${rad} 0 0 1 ${x + w - rad} ${y + h}H${x + rad}A${rad} ${rad} 0 0 1 ${x} ${y + h - rad}V${y + rad}A${rad} ${rad} 0 0 1 ${x + rad} ${y}Z`}
        />
        <rect x={x} y={y} width={w} height={h} rx={rad} fill="none" stroke="var(--cobalt)" strokeWidth="4" className="tp-spot" />
      </svg>
      <div
        className="tp-pop absolute flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-ink bg-cobalt px-4 py-2 text-[15px] font-bold text-white"
        style={{ right: Math.max(12, vw - (x + w)), top: below ? y + h + 12 : Math.max(12, y - 52) }}
      >
        <span aria-hidden="true">{below ? '↑' : '↓'}</span> {label}
      </div>
    </div>
  );
}
