'use client';
// Header (title + menu) and the example banner. Loaded lazily because they read IndexedDB.
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, UserRound, X } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { exitSample, startSample, useActiveJourney } from '@/lib/journey';
import { getPersona, PERSONAS } from '@/content/personas';
import { Wordmark } from './primitives/mark';
import { CATEGORY } from './illustrations/brand';

const MENU: { href: string; label: string; testId: string }[] = [
  { href: '/photos', label: 'My photos', testId: 'menu-photos' },
  { href: '/answers', label: 'Past answers', testId: 'menu-answers' },
  { href: '/decide?mode=refill', label: 'Refill', testId: 'menu-refill' },
  { href: '/decide?mode=stop', label: 'I want to stop', testId: 'menu-stop' },
  { href: '/account', label: 'Your account', testId: 'menu-account' },
  { href: '/privacy', label: 'Settings & privacy', testId: 'menu-privacy' },
  { href: '/about', label: 'About', testId: 'menu-about' },
];

export function TopBar() {
  const path = usePathname();
  const { journey, card, week, loading } = useActiveJourney();
  const { data: session, isPending } = useSession();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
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
      <Link href="/" className="-ml-1 flex min-h-11 items-center px-1" aria-label="thrivepal, home" data-testid="back-home">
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
            <span className="discreet-hide hidden truncate sm:inline">{card.shortName}</span>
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
              <nav className="tp-pop absolute right-0 top-14 z-40 w-[240px] overflow-hidden rounded-[24px] border-2 border-ink bg-card py-2 shadow-[var(--shadow-sticker)]" aria-label="Menu" data-testid="menu">
                {MENU.filter((m) => m.testId !== 'menu-account' || !!session).map((m) => (
                  <Link key={m.href} href={m.href} className="flex min-h-12 items-center px-5 text-[16px] font-semibold text-ink hover:bg-cream" data-testid={m.testId}>
                    {m.label}
                  </Link>
                ))}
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
