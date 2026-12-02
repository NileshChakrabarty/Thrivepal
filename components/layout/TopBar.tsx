'use client';
// The site's navigation. Two shapes, one source:
//  • Visitors (no treatment yet): a plain website header — how it works, about, sign in.
//  • His space (a treatment, or an example): a calm top bar — his week, a bell for what needs him, and one menu
//    (top right, every screen size) that lists everything, grouped, so he never has to guess where something lives.
// Loaded lazily because it reads IndexedDB.
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell as BellIcon, Compass, LogOut, CalendarCheck, CalendarRange, Camera, Check, CircleStop, EyeOff, House, Info, Menu, MessageCircle, Package, Plus, Settings2, Sprout, UserRound, X } from 'lucide-react';
import { markSeen, useNotifications } from '@/lib/data/notifications';
import { Spot } from '@/components/illustrations/Spots';
import { useSession } from '@/lib/auth/client';
import { exitSample, startSample, switchTreatment, useActiveJourney, useMyJourneys } from '@/lib/data/journey';
import { skuOf, treatmentShort } from '@/content/catalog';
import { weekOf } from '@/lib/utils/time';
import { appNow, setSettings, useSettings } from '@/lib/data/settings';
import { getPersona, PERSONAS } from '@/content/personas';
import { Wordmark } from '@/components/ui/mark';
import { cx } from '@/components/ui/base';
import { replaySplash } from '@/components/layout/Splash';
import type { Journey, ProductCard } from '@/lib/types';
import { Avatar } from '@/components/account/Avatar';
import { endSession } from '@/lib/auth/session';

type Item = { href: string; label: string; testId: string; Icon: typeof Menu; match: (path: string, mode: string | null) => boolean };
const THIS: Item[] = [
  { href: '/', label: 'Home', testId: 'menu-home', Icon: House, match: (p) => p === '/' || p.startsWith('/answer/') },
  { href: '/decide?mode=refill', label: 'Refill', testId: 'menu-refill', Icon: Package, match: (p, m) => p === '/decide' && m !== 'stop' },
  { href: '/decide?mode=stop', label: 'I want to stop', testId: 'menu-stop', Icon: CircleStop, match: (p, m) => p === '/decide' && m === 'stop' },
];
const HISTORY: Item[] = [
  { href: '/progress', label: 'Progress', testId: 'menu-progress', Icon: CalendarRange, match: (p) => p === '/progress' },
  { href: '/answers', label: 'Past answers', testId: 'menu-answers', Icon: MessageCircle, match: (p) => p === '/answers' },
  { href: '/photos', label: 'My photos', testId: 'menu-photos', Icon: Camera, match: (p) => p === '/photos' },
];
const YOU: Item[] = [
  { href: '/account', label: 'Your account', testId: 'menu-account', Icon: UserRound, match: (p) => p === '/account' },
  { href: '/privacy', label: 'Settings & privacy', testId: 'menu-privacy', Icon: Settings2, match: (p) => p === '/privacy' },
  { href: '/about', label: 'About', testId: 'menu-about', Icon: Info, match: (p) => p === '/about' || p === '/insights' },
  { href: '/?tour=1', label: 'Show me around', testId: 'menu-tour', Icon: Compass, match: () => false },
];

/** In his space: he has a treatment (or is looking at an example) and isn't inside the guided story. */
function useSpace() {
  const path = usePathname();
  const a = useActiveJourney();
  const inSpace = !a.loading && !!a.journey && !!a.card && !path.startsWith('/story') && !['/sign-in', '/sign-up'].includes(path);
  return { ...a, path, inSpace };
}

/** The menu's contents. */
function NavBody({ journey, card, week, onNavigate }: { journey: Journey; card: ProductCard; week: number; onNavigate?: () => void }) {
  const path = usePathname();
  const mode = useSearchParams().get('mode');
  const router = useRouter();
  const { data: session } = useSession();
  const mine = useMyJourneys();
  const { discreet } = useSettings();
  const sku = skuOf(journey);
  const pct = Math.min(100, Math.round((week / card.courseWeeks) * 100));
  const row = (on: boolean) => cx('tp-press flex min-h-10 items-center gap-3 rounded-[12px] px-3 text-[15px] font-semibold', on ? 'bg-card text-ink shadow-[var(--shadow-card)]' : 'text-ink/80 hover:bg-card/70 hover:text-ink');
  const link = (m: Item) => {
    const on = m.match(path, mode);
    return (
      <Link key={m.href} href={m.href} onClick={() => { onNavigate?.(); if (m.testId === 'menu-tour' && path === '/') window.dispatchEvent(new Event('tp-tour')); }} className={row(on)} aria-current={on ? 'page' : undefined} data-testid={m.testId}>
        <m.Icon size={18} strokeWidth={2.25} aria-hidden="true" className={on ? 'text-ink' : 'text-ink-soft'} />
        {m.label}
      </Link>
    );
  };
  return (
    <nav className="flex flex-1 flex-col gap-1 px-4 pb-5" aria-label="Your space">
      {/* The treatment everything below is about */}
      <Link href="/" onClick={onNavigate} className="tp-press mb-3 mt-2 flex items-center gap-3 rounded-[16px] border border-line bg-card p-3 shadow-[var(--shadow-card)]" data-testid="nav-treatment">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-[#eef3fb]">
          {sku && !discreet && <Image src={sku.img} alt="" fill sizes="48px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="discreet-hide block truncate text-[14px] font-bold leading-5">{treatmentShort(journey, card)}</span>
          <span className="discreet-only block text-[14px] font-bold leading-5">Your treatment</span>
          <span className="block text-[13px] font-semibold text-ink-soft">Week {week} of {card.courseWeeks}</span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true"><span className="block h-full rounded-full bg-marigold" style={{ width: `${pct}%` }} /></span>
        </span>
      </Link>

      <p className="eyebrow px-3 pb-1 pt-2">This treatment</p>
      {THIS.map(link)}

      <p className="eyebrow px-3 pb-1 pt-4">Your history</p>
      {HISTORY.map(link)}

      {session && !journey.isSample && (
        <>
          <p className="eyebrow px-3 pb-1 pt-4">Your treatments</p>
          {(mine ?? []).map((j) => {
            const on = j.id === journey.id;
            return (
              <button key={j.id} type="button" onClick={() => { switchTreatment(j.id); onNavigate?.(); router.push('/'); }} className={cx(row(false), 'w-full text-left')} aria-current={on ? 'true' : undefined} data-testid={`menu-treatment-${j.id}`}>
                <span className="grid size-[18px] shrink-0 place-items-center">{on ? <Check size={18} strokeWidth={2.75} aria-hidden="true" /> : <span className="size-2 rounded-full bg-line-strong" />}</span>
                <span className="min-w-0 flex-1 truncate"><span className="discreet-hide">{treatmentShort(j)}</span><span className="discreet-only">Treatment</span></span>
                <span className="shrink-0 text-[12px] font-semibold text-ink-soft">Wk {weekOf(j.startDate, appNow())}</span>
              </button>
            );
          })}
          <Link href="/add" onClick={onNavigate} className={row(path === '/add')} data-testid="menu-add"><Plus size={18} strokeWidth={2.5} aria-hidden="true" className="text-ink-soft" />Add a treatment</Link>
        </>
      )}

      <p className="eyebrow px-3 pb-1 pt-4">You</p>
      {session && (
        <Link href="/account" onClick={onNavigate} className="mb-1 flex items-center gap-3 rounded-[12px] px-3 py-2 hover:bg-card/70" data-testid="menu-me">
          <Avatar image={session.user.image} name={session.user.name} size={36} />
          <span className="min-w-0"><span className="block truncate text-[15px] font-bold">{session.user.name}</span><span className="block text-[12px] text-ink-soft">Change avatar, name or password</span></span>
        </Link>
      )}
      {YOU.filter((m) => m.testId !== 'menu-account' || !!session).map(link)}
      {session && (
        <button type="button" onClick={() => { onNavigate?.(); void endSession('signed-out'); }} className={cx(row(false), 'w-full text-left')} data-testid="menu-sign-out">
          <LogOut size={18} strokeWidth={2.25} aria-hidden="true" className="text-ink-soft" />Sign out
        </button>
      )}

      {/* Privacy, one tap away, wherever he is */}
      <div className="mt-auto pt-5">
        <button type="button" role="switch" aria-checked={discreet} onClick={() => setSettings({ discreet: !discreet })} className="tp-press flex w-full items-center gap-3 rounded-[16px] border border-line bg-card p-3 text-left" data-testid="nav-discreet">
          <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px]', discreet ? 'bg-ink text-cream' : 'bg-wash text-ink')}><EyeOff size={17} strokeWidth={2.25} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-bold leading-5">Discreet mode</span>
            <span className="block text-[12px] leading-4 text-ink-soft">{discreet ? 'On: names hidden, photos covered' : 'Hide product names and photos'}</span>
          </span>
          <span className={cx('relative h-6 w-10 shrink-0 rounded-full transition-colors', discreet ? 'bg-ink' : 'bg-line-strong')} aria-hidden="true">
            <span className={cx('absolute top-1 size-4 rounded-full bg-card transition-transform', discreet ? 'translate-x-5' : 'translate-x-1')} />
          </span>
        </button>
      </div>
    </nav>
  );
}

/* ───────── Top bar ───────── */

export function TopBar() {
  const { journey, card, week, inSpace, path, loading } = useSpace();
  const { data: session, isPending } = useSession();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => setOpen(false), [path]);
  // Keyboard and screen readers: focus moves into the menu when it opens, and back to the button when it closes.
  useEffect(() => {
    if (open) closeBtn.current?.focus();
    else if (wasOpen.current) menuBtn.current?.focus();
    wasOpen.current = open;
  }, [open]);
  // Pages load before he taps.
  useEffect(() => {
    if (!inSpace) return;
    // As soon as the browser is idle (not after a fixed delay), so even a quick first tap finds the page ready.
    const go = () => ['/decide', '/progress', '/answers', '/photos', '/add', '/account', '/privacy'].forEach((r) => router.prefetch(r));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(go, { timeout: 800 }); return () => w.cancelIdleCallback?.(id); }
    const id = setTimeout(go, 300);
    return () => clearTimeout(id);
  }, [inSpace, router]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setOpen(false);
      if (e.key !== 'Tab') return;
      // Keep Tab inside the open menu.
      const items = [...document.querySelectorAll<HTMLElement>('[data-testid="menu"] a, [data-testid="menu"] button')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Visitors: a website header.
  if (!inSpace || !journey || !card) {
    const auth = ['/sign-in', '/sign-up'].includes(path);
    return (
      <header className="no-print mx-auto flex h-[72px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 md:px-8">
        <Link href="/" onClick={() => replaySplash()} className="-ml-1 flex min-h-11 items-center px-1" aria-label="thrivepal, home" data-testid="back-home">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Site">
          {!path.startsWith('/story') && <Link href="/story" className="hidden min-h-11 items-center rounded-full px-4 text-[15px] font-semibold text-ink/80 hover:bg-wash hover:text-ink md:inline-flex">How it works</Link>}
          <Link href="/about" className="hidden min-h-11 items-center rounded-full px-4 text-[15px] font-semibold text-ink/80 hover:bg-wash hover:text-ink md:inline-flex">About</Link>
          {!isPending && !session && !journey?.isSample && !auth && (
            <Link href="/sign-in" className="tp-press inline-flex min-h-11 items-center rounded-full border border-line-strong bg-card px-5 text-[15px] font-bold text-ink hover:border-ink" data-testid="top-sign-in">Sign in</Link>
          )}
          {!isPending && session && !loading && !journey && (
            <Link href="/account" className="tp-press rounded-full" aria-label="Your account" data-testid="top-account">
              <Avatar image={session.user.image} name={session.user.name} size={44} />
            </Link>
          )}
        </nav>
      </header>
    );
  }

  // His space: logo, his week, the bell, the menu.
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur-sm">
      <div className="mx-auto flex h-[64px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 md:h-[72px] md:px-8">
        <Link href="/" onClick={() => replaySplash()} className="-ml-1 flex min-h-11 items-center px-1" aria-label="thrivepal, home" data-testid="back-home">
          <Wordmark className="max-sm:!text-[23px]" />
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/progress" className="tp-press inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-[14px] font-bold hover:border-ink/30" data-testid="home-title">
            <span className="discreet-hide hidden max-w-[220px] truncate sm:inline">{treatmentShort(journey, card)}</span>
            <span className="discreet-only hidden sm:inline">Your treatment</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="shrink-0" data-testid="week-label">Week {week}</span>
          </Link>
          {session && !journey.isSample && (
            <Link href="/account" className="tp-press rounded-full" aria-label="Your account" data-testid="top-avatar">
              <Avatar image={session.user.image} name={session.user.name} size={40} />
            </Link>
          )}
          <Bell journey={journey} />
          <button ref={menuBtn} type="button" onClick={() => setOpen((o) => !o)} className="tp-press grid size-11 place-items-center rounded-full border border-line bg-card text-ink hover:border-ink/30" aria-label={open ? 'Close menu' : 'Menu'} aria-expanded={open} data-testid="menu-button">
            {open ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
          </button>
        </div>
      </div>
      {/* Portalled to <body>: the header's backdrop blur would otherwise make it the drawer's containing block
          and clip the drawer to the header's height. */}
      {open && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="tp-fade absolute inset-0 bg-ink/30" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="tp-slide absolute inset-y-0 right-0 flex w-[min(340px,88vw)] flex-col overflow-y-auto bg-wash pt-3 shadow-[var(--shadow-sticker)]" data-testid="menu">
            <div className="flex items-center justify-between pb-1 pl-7 pr-4">
              <span className="eyebrow">Menu</span>
              <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full text-ink hover:bg-card" aria-label="Close menu"><X size={22} strokeWidth={2} /></button>
            </div>
            <Suspense fallback={null}>
              <NavBody journey={journey} card={card} week={week} onNavigate={() => setOpen(false)} />
            </Suspense>
          </div>
        </div>
      , document.body)}
    </header>
  );
}

/** The bell: what needs him, worked out from his own data. A dot only for something new. */
function Bell({ journey }: { journey: Journey }) {
  const { notes, unread } = useNotifications(journey);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    markSeen(notes.map((n) => n.id));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onClick); };
  }, [open, notes]);
  const ICON = { checkin: CalendarCheck, refill: Package, judge: Sprout } as const;
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="tp-press relative grid size-11 place-items-center rounded-full border border-line bg-card text-ink hover:border-ink/30" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={open} data-testid="bell">
        <BellIcon size={20} strokeWidth={2} aria-hidden="true" />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-tomato px-1 text-[11px] font-bold leading-[18px] text-white ring-2 ring-cream" data-testid="bell-count">{unread}</span>}
      </button>
      {open && (
        <div className="tp-pop absolute right-0 top-14 z-40 w-[min(360px,calc(100vw-40px))] overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-sticker)] max-sm:-right-14" role="dialog" aria-label="Notifications" data-testid="notifications">
          <p className="eyebrow border-b border-line px-5 py-3">For you</p>
          {notes.length === 0 ? (
            <div className="flex flex-col items-center px-6 pb-6 pt-4 text-center">
              <Spot kind="bell" className="size-24" />
              <p className="mt-2 font-display text-[18px] font-bold">You’re all caught up.</p>
              <p className="mt-1 text-[14px] text-ink-soft">I’ll let you know when a check-in is due or a pack runs low.</p>
            </div>
          ) : (
            <ul className="max-h-[60dvh] divide-y divide-line overflow-y-auto">
              {notes.map((n) => {
                const I = ICON[n.kind];
                return (
                  <li key={n.id}>
                    <Link href={n.href} onClick={() => { if (n.journeyId !== journey.id && !journey.isSample) switchTreatment(n.journeyId); setOpen(false); }} className="flex gap-3 px-5 py-4 hover:bg-wash" data-testid={`note-${n.kind}`}>
                      <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px] text-on-color', n.urgent ? 'bg-marigold' : n.kind === 'judge' ? 'bg-[#d4f5e4]' : 'bg-[#cdebff]')} aria-hidden="true"><I size={17} strokeWidth={2.25} /></span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold leading-5">{n.title}</span>
                        <span className="mt-0.5 block text-[13px] leading-5 text-ink-soft"><span className="discreet-hide">{n.body}</span><span className="discreet-only">Open to see.</span></span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Slim marigold bar across the very top while an example is open. */
export function ExampleBanner() {
  const { journey } = useActiveJourney();
  const router = useRouter();
  const path = usePathname();
  const persona = journey?.isSample && journey.personaId ? getPersona(journey.personaId) : undefined;
  if (!persona || path.startsWith('/insights') || path.startsWith('/story')) return null;
  const next = PERSONAS[(PERSONAS.findIndex((p) => p.id === persona.id) + 1) % PERSONAS.length];
  return (
    <div className="no-print w-full bg-marigold text-on-color" data-testid="example-banner">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-2 gap-y-0 px-5 py-1.5 text-[14px] md:px-8">
        <span className="font-bold">Example: {persona.name}, {persona.age}</span>
        <span aria-hidden="true">·</span>
        <span>{persona.banner}</span>
        <span aria-hidden="true">·</span>
        <button type="button" className="min-h-9 font-bold underline decoration-2 underline-offset-4" data-testid="try-another" onClick={async () => { await startSample(next.id); router.push('/'); }}>
          Try another
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className="min-h-9 font-bold underline decoration-2 underline-offset-4" data-testid="exit-example" onClick={async () => { await exitSample(); router.push('/'); }}>
          Exit
        </button>
      </div>
    </div>
  );
}
