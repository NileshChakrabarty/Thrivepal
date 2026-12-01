'use client';
// Header (title + menu) and the example banner. Loaded lazily because they read IndexedDB.
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Info, Menu, MessageCircle, Package, Plus, Settings2, UserRound, X, CircleStop } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { exitSample, startSample, switchTreatment, useActiveJourney, useMyJourneys } from '@/lib/journey';
import { treatmentShort } from '@/content/catalog';
import { weekOf } from '@/lib/time';
import { appNow } from '@/lib/settings';
import { getPersona, PERSONAS } from '@/content/personas';
import { Wordmark } from './primitives/mark';
import { replaySplash } from './Splash';
import { CATEGORY } from './illustrations/brand';

type Item = { href: string; label: string; testId: string; Icon: typeof Menu };
const THIS: Item[] = [
  { href: '/answers', label: 'Past answers', testId: 'menu-answers', Icon: MessageCircle },
  { href: '/photos', label: 'My photos', testId: 'menu-photos', Icon: Camera },
  { href: '/decide?mode=refill', label: 'Refill', testId: 'menu-refill', Icon: Package },
  { href: '/decide?mode=stop', label: 'I want to stop', testId: 'menu-stop', Icon: CircleStop },
];
const YOU: Item[] = [
  { href: '/account', label: 'Your account', testId: 'menu-account', Icon: UserRound },
  { href: '/privacy', label: 'Settings & privacy', testId: 'menu-privacy', Icon: Settings2 },
  { href: '/about', label: 'About', testId: 'menu-about', Icon: Info },
];
const rowCls = 'flex min-h-11 items-center gap-3 rounded-[14px] px-3 text-[15px] font-semibold text-ink hover:bg-cream';
const head = 'px-3 pb-1 pt-3 text-[12px] font-bold uppercase tracking-wide text-ink-soft';

export function TopBar() {
  const path = usePathname();
  const router = useRouter();
  const { journey, card, week, loading } = useActiveJourney();
  const { data: session, isPending } = useSession();
  const mine = useMyJourneys();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  const hasJourney = !!journey;
  // Menu pages load before he taps: their links only exist while the menu is open, which is too late to prefetch.
  useEffect(() => {
    if (!hasJourney) return;
    const id = setTimeout(() => ['/decide', '/answers', '/photos', '/add', '/account', '/privacy'].forEach((r) => router.prefetch(r)), 1500);
    return () => clearTimeout(id);
  }, [hasJourney, router]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onClick); };
  }, [open]);

  const cat = card ? CATEGORY[card.category] : undefined;
  return (
    <header className="no-print mx-auto flex h-[72px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 md:px-8">
      <Link href="/" onClick={() => replaySplash()} className="-ml-1 flex min-h-11 items-center px-1" aria-label="thrivepal, home" data-testid="back-home">
        <Wordmark />
      </Link>
      {!isPending && !session && !journey?.isSample && !['/sign-in', '/sign-up'].includes(path) && (
        <Link href="/sign-in" className="tp-press inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-card px-5 text-[15px] font-bold text-ink" data-testid="top-sign-in">Sign in</Link>
      )}
      {!isPending && session && !loading && !journey && (
        <Link href="/account" className="tp-press grid size-11 place-items-center rounded-full border-2 border-ink bg-card text-ink" aria-label="Your account" data-testid="top-account">
          <UserRound size={22} strokeWidth={2} />
        </Link>
      )}
      {!loading && journey && card && cat && !path.startsWith('/story') && (
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className={`tp-press inline-flex min-h-10 min-w-0 items-center gap-1.5 truncate rounded-full border-2 border-ink px-4 text-[15px] font-bold ${cat.cls} ${cat.onStrong}`}
            data-testid="home-title"
          >
            <span className="discreet-hide hidden max-w-[260px] truncate sm:inline">{treatmentShort(journey, card)}</span>
            <span className="discreet-only hidden sm:inline">Your treatment</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="shrink-0" data-testid="week-label">Week {week}</span>
          </Link>
          <div ref={panel} className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="tp-press grid size-11 place-items-center rounded-full border-2 border-ink bg-card text-ink"
              aria-label={open ? 'Close menu' : 'Menu'}
              aria-expanded={open}
              data-testid="menu-button"
            >
              {open ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
            </button>
            {open && (
              <nav className="tp-pop absolute right-0 top-14 z-40 max-h-[calc(100dvh-90px)] w-[290px] overflow-y-auto rounded-[24px] border-2 border-ink bg-card p-2 shadow-[var(--shadow-sticker)]" aria-label="Menu" data-testid="menu">
                <p className={head}><span className="discreet-hide">{treatmentShort(journey, card)}</span><span className="discreet-only">This treatment</span></p>
                {THIS.map((m) => <Link key={m.href} href={m.href} onClick={() => setOpen(false)} className={rowCls} data-testid={m.testId}><m.Icon size={18} strokeWidth={2.25} aria-hidden="true" className="text-ink-soft" />{m.label}</Link>)}
                {session && !journey.isSample && (
                  <>
                    <div className="my-2 border-t-2 border-line" />
                    <p className={head}>Your treatments</p>
                    {(mine ?? []).map((j) => (
                      <button key={j.id} type="button" onClick={() => { switchTreatment(j.id); setOpen(false); router.push('/'); }} className={`${rowCls} w-full text-left`} aria-current={j.id === journey.id ? 'true' : undefined} data-testid={`menu-treatment-${j.id}`}>
                        <span className="grid size-[18px] place-items-center">{j.id === journey.id ? <Check size={18} strokeWidth={2.75} aria-hidden="true" /> : null}</span>
                        <span className="min-w-0 flex-1 truncate"><span className="discreet-hide">{treatmentShort(j)}</span><span className="discreet-only">Treatment</span></span>
                        <span className="shrink-0 text-[13px] text-ink-soft">Wk {weekOf(j.startDate, appNow())}</span>
                      </button>
                    ))}
                    <Link href="/add" onClick={() => setOpen(false)} className={rowCls} data-testid="menu-add"><Plus size={18} strokeWidth={2.5} aria-hidden="true" className="text-ink-soft" />Add a treatment</Link>
                  </>
                )}
                <div className="my-2 border-t-2 border-line" />
                <p className={head}>You</p>
                {YOU.filter((m) => m.testId !== 'menu-account' || !!session).map((m) => <Link key={m.href} href={m.href} onClick={() => setOpen(false)} className={rowCls} data-testid={m.testId}><m.Icon size={18} strokeWidth={2.25} aria-hidden="true" className="text-ink-soft" />{m.label}</Link>)}
              </nav>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/** Slim marigold bar across the very top while an example is open (DESIGN §6.1). */
export function ExampleBanner() {
  const { journey } = useActiveJourney();
  const router = useRouter();
  const path = usePathname();
  const persona = journey?.isSample && journey.personaId ? getPersona(journey.personaId) : undefined;
  if (!persona || path.startsWith('/insights') || path.startsWith('/story')) return null;
  const next = PERSONAS[(PERSONAS.findIndex((p) => p.id === persona.id) + 1) % PERSONAS.length];
  return (
    <div className="no-print w-full border-b-2 border-ink bg-marigold text-on-color" data-testid="example-banner">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-2 gap-y-0 px-5 py-1.5 text-[14px] md:px-8">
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
