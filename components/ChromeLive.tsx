'use client';
// The site's navigation. Two shapes, one source:
//  • Visitors (no treatment yet): a plain website header — how it works, about, sign in.
//  • His space (a treatment, or an example): everything that exists, always in view. A sidebar on laptops,
//    the same list in a drawer on phones. He never has to guess where something lives.
// Loaded lazily because it reads IndexedDB.
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { CalendarRange, Camera, Check, CircleStop, EyeOff, House, Info, Menu, MessageCircle, Package, Plus, Settings2, UserRound, X } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { exitSample, startSample, switchTreatment, useActiveJourney, useMyJourneys } from '@/lib/journey';
import { skuOf, treatmentShort } from '@/content/catalog';
import { weekOf } from '@/lib/time';
import { appNow, setSettings, useSettings } from '@/lib/settings';
import { getPersona, PERSONAS } from '@/content/personas';
import { Wordmark } from './primitives/mark';
import { cx } from './primitives/base';
import { replaySplash } from './Splash';
import type { Journey, ProductCard } from '@/lib/types';

type Item = { href: string; label: string; testId: string; Icon: typeof Menu; match: (path: string, mode: string | null) => boolean };
const THIS: Item[] = [
  { href: '/', label: 'Home', testId: 'menu-home', Icon: House, match: (p) => p === '/' || p.startsWith('/answer/') },
  { href: '/progress', label: 'Progress', testId: 'menu-progress', Icon: CalendarRange, match: (p) => p === '/progress' },
  { href: '/answers', label: 'Past answers', testId: 'menu-answers', Icon: MessageCircle, match: (p) => p === '/answers' },
  { href: '/photos', label: 'My photos', testId: 'menu-photos', Icon: Camera, match: (p) => p === '/photos' },
  { href: '/decide?mode=refill', label: 'Refill', testId: 'menu-refill', Icon: Package, match: (p, m) => p === '/decide' && m !== 'stop' },
  { href: '/decide?mode=stop', label: 'I want to stop', testId: 'menu-stop', Icon: CircleStop, match: (p, m) => p === '/decide' && m === 'stop' },
];
const YOU: Item[] = [
  { href: '/account', label: 'Your account', testId: 'menu-account', Icon: UserRound, match: (p) => p === '/account' },
  { href: '/privacy', label: 'Settings & privacy', testId: 'menu-privacy', Icon: Settings2, match: (p) => p === '/privacy' },
  { href: '/about', label: 'About', testId: 'menu-about', Icon: Info, match: (p) => p === '/about' || p === '/insights' },
];
const PAGE_NAME: Record<string, string> = { '/': 'Home', '/progress': 'Progress', '/answers': 'Past answers', '/photos': 'My photos', '/account': 'Your account', '/privacy': 'Settings & privacy', '/about': 'About', '/add': 'Add a treatment', '/insights': 'For Mosaic' };

/** In his space: he has a treatment (or is looking at an example) and isn't inside the guided story. */
function useSpace() {
  const path = usePathname();
  const a = useActiveJourney();
  const inSpace = !a.loading && !!a.journey && !!a.card && !path.startsWith('/story') && !['/sign-in', '/sign-up'].includes(path);
  return { ...a, path, inSpace };
}

/* ───────── Sidebar (laptops) ───────── */

export function SideNav() {
  const { journey, card, week, inSpace } = useSpace();
  const router = useRouter();
  // Pages load before he taps.
  useEffect(() => {
    if (!inSpace) return;
    const id = setTimeout(() => ['/progress', '/decide', '/answers', '/photos', '/add', '/account', '/privacy'].forEach((r) => router.prefetch(r)), 1500);
    return () => clearTimeout(id);
  }, [inSpace, router]);
  if (!inSpace || !journey || !card) return null;
  return (
    <div className="no-print sticky top-0 hidden h-dvh w-[272px] shrink-0 flex-col overflow-y-auto border-r border-line bg-wash lg:flex" data-testid="sidenav">
      <div className="px-6 pb-2 pt-6">
        <Link href="/" onClick={() => replaySplash()} className="-ml-1 inline-flex min-h-11 items-center px-1" aria-label="thrivepal, home" data-testid="back-home">
          <Wordmark />
        </Link>
      </div>
      <Suspense fallback={null}>
        <NavBody journey={journey} card={card} week={week} />
      </Suspense>
    </div>
  );
}

/** The list itself — shared by the sidebar and the phone drawer. */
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
      <Link key={m.href} href={m.href} onClick={onNavigate} className={row(on)} aria-current={on ? 'page' : undefined} data-testid={m.testId}>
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
      {YOU.filter((m) => m.testId !== 'menu-account' || !!session).map(link)}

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
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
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
            <Link href="/account" className="tp-press grid size-11 place-items-center rounded-full border border-line-strong bg-card text-ink" aria-label="Your account" data-testid="top-account">
              <UserRound size={20} strokeWidth={2} />
            </Link>
          )}
        </nav>
      </header>
    );
  }

  // His space. Laptops: where he is + today's date (the sidebar has the rest). Phones: logo, treatment, menu.
  const page = path.startsWith('/answer/') ? 'Answer' : path === '/decide' ? 'Refill or stop' : path.startsWith('/doctor-summary') ? 'Notes for your doctor' : PAGE_NAME[path] ?? '';
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur-sm">
      <div className="mx-auto flex h-[64px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 md:px-8 lg:h-[68px] lg:px-10">
        <Link href="/" onClick={() => replaySplash()} className="-ml-1 flex min-h-11 items-center px-1 lg:hidden" aria-label="thrivepal, home" data-testid="back-home">
          <Wordmark className="!text-[23px]" />
        </Link>
        <p className="hidden min-w-0 items-center gap-2 text-[14px] font-semibold text-ink-soft lg:flex">
          <span className="discreet-hide truncate">{treatmentShort(journey, card)}</span>
          <span className="discreet-only">Your treatment</span>
          <span aria-hidden="true">›</span>
          <span className="text-ink">{page}</span>
        </p>
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden text-[12px] font-bold uppercase tracking-[0.08em] text-ink-soft lg:inline">{appNow().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          <Link href="/" className="tp-press inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-[14px] font-bold lg:hidden" data-testid="home-title">
            <span className="discreet-hide hidden max-w-[220px] truncate sm:inline">{treatmentShort(journey, card)}</span>
            <span className="discreet-only hidden sm:inline">Your treatment</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="shrink-0" data-testid="week-label">Week {week}</span>
          </Link>
          <button type="button" onClick={() => setOpen((o) => !o)} className="tp-press grid size-11 place-items-center rounded-full border border-line bg-card text-ink lg:hidden" aria-label={open ? 'Close menu' : 'Menu'} aria-expanded={open} data-testid="menu-button">
            {open ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="tp-fade absolute inset-0 bg-ink/30" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="tp-slide absolute inset-y-0 right-0 flex w-[min(320px,88vw)] flex-col overflow-y-auto bg-wash pt-3 shadow-[var(--shadow-sticker)]" data-testid="menu">
            <div className="flex items-center justify-between pb-1 pl-7 pr-4">
              <span className="eyebrow">Menu</span>
              <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full text-ink hover:bg-card" aria-label="Close menu"><X size={22} strokeWidth={2} /></button>
            </div>
            <Suspense fallback={null}>
              <NavBody journey={journey} card={card} week={week} onNavigate={() => setOpen(false)} />
            </Suspense>
          </div>
        </div>
      )}
    </header>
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
