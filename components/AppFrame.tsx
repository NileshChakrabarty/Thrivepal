'use client';
// Global chrome: header, sample banner, AI-limited note, desktop "sheet on a desk" presentation (DESIGN §8).
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Bell, Eye, EyeOff, Settings2 } from 'lucide-react';
import { applyDocumentSettings, getSettings, setSettings, useSettings } from '@/lib/settings';
import { useAIStatus } from '@/lib/ai/status';
import { exitSample, useActiveJourney } from '@/lib/journey';
import { PERSONAS } from '@/content/personas';
import { noteFor } from '@/lib/notes';
import { MarginNote, MonoLabel, Wordmark } from './primitives/base';
import { LinePortrait } from './illustrations';

export function AppFrame({ children }: { children: ReactNode }) {
  useEffect(() => applyDocumentSettings(getSettings()), []);
  return (
    <div className="min-h-dvh lg:bg-desk">
      <div className="mx-auto flex min-h-dvh max-w-[1180px] justify-center lg:gap-10 lg:px-8 lg:py-8">
        <aside className="no-print hidden w-[220px] shrink-0 pt-24 lg:block" aria-label="Sample journeys">
          <div className="sticky top-8">
            <DeskPersonaList />
          </div>
        </aside>
        <div className="print-plain relative flex w-full flex-col bg-paper lg:min-h-[calc(100dvh-4rem)] lg:max-w-[400px] lg:rounded-[14px] lg:border lg:border-rule lg:shadow-[0_1px_0_rgba(27,26,23,0.05)]">
          <Header />
          <Suspense fallback={null}>
            <SampleBanner />
          </Suspense>
          <main id="main" className="flex flex-1 flex-col px-5 pb-10">
            {children}
          </main>
          <Suspense fallback={null}>
            <FooterSwitch />
          </Suspense>
          <LimitedNote />
        </div>
        <aside className="no-print hidden w-[300px] shrink-0 pt-24 lg:block" aria-label="Margin notes">
          <div className="sticky top-8">
            <Suspense fallback={null}>
              <MarginColumn />
            </Suspense>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Header() {
  const s = useSettings();
  return (
    <header className="no-print flex h-14 items-center justify-between px-5 pt-1">
      <Link href="/" className="-ml-1 flex min-h-11 items-center px-1" aria-label="thrivepal, home">
        <Wordmark />
      </Link>
      <nav className="-mr-2 flex items-center" aria-label="Quick controls">
        <NudgeBell />
        <button
          type="button"
          onClick={() => setSettings({ discreet: !s.discreet })}
          className="grid size-11 place-items-center rounded-full text-ink hover:text-kohl"
          aria-pressed={s.discreet}
          aria-label={s.discreet ? 'Discreet mode on. Turn off' : 'Turn on discreet mode'}
          data-testid="discreet-toggle"
        >
          {s.discreet ? <EyeOff size={20} strokeWidth={1.5} /> : <Eye size={20} strokeWidth={1.5} />}
        </button>
        <Link href="/privacy" className="grid size-11 place-items-center rounded-full text-ink hover:text-kohl" aria-label="Settings and privacy">
          <Settings2 size={20} strokeWidth={1.5} />
        </Link>
      </nav>
    </header>
  );
}

/** Milestone nudges (simulated, in-app). Max 3 per course, neutral copy, no condition words. */
function NudgeBell() {
  const { journey, card, week } = useActiveJourney();
  const s = useSettings();
  const [open, setOpen] = useState(false);
  const due = journey?.nudgesOn && card ? card.nudges.filter((n) => n.week <= week).slice(0, 3) : [];
  const keyOf = (w: number) => `${journey?.id}:${w}`;
  const unread = due.filter((n) => !s.dismissedNudges.includes(keyOf(n.week)));
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread.length) setSettings({ dismissedNudges: [...s.dismissedNudges, ...unread.map((n) => keyOf(n.week))] });
        }}
        className="relative grid size-11 place-items-center rounded-full text-ink hover:text-kohl"
        aria-label={unread.length ? `${unread.length} new note${unread.length > 1 ? 's' : ''}` : 'Notes'}
        aria-expanded={open}
        data-testid="nudge-bell"
      >
        <Bell size={20} strokeWidth={1.5} />
        {unread.length > 0 && <span className="absolute right-[11px] top-[11px] size-[7px] rounded-full bg-saffron" aria-hidden="true" />}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-[280px] rounded-[14px] border border-rule bg-sheet p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)]" role="dialog" aria-label="Notes" data-testid="nudge-panel">
          <MonoLabel as="p" className="mb-2">Notes · max 3 per course</MonoLabel>
          {due.length === 0 ? (
            <p className="font-serif text-[17px] italic text-ink-soft">Nothing yet. I’ll stay quiet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-rule">
              {due.map((n) => (
                <li key={n.week} className="py-2 text-[15px] leading-[21px]">
                  <Link href="/journey" onClick={() => setOpen(false)} className="hover:text-kohl">
                    {n.text}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function SampleBanner() {
  const { activeJourneyId } = useSettings();
  const router = useRouter();
  const path = usePathname();
  if (!activeJourneyId?.startsWith('sample-') || path === '/' || path.startsWith('/insights') || path.startsWith('/about')) return null;
  return (
    <div className="no-print mx-5 mb-2 flex items-center justify-between border-y border-rule py-1.5" data-testid="sample-banner">
      <span className="label-mono text-ink-soft">You’re viewing a sample journey</span>
      <button
        type="button"
        className="label-mono min-h-9 px-1 text-kohl underline underline-offset-4"
        onClick={async () => {
          const own = await exitSample();
          router.push(own ? '/journey' : '/');
        }}
      >
        Exit sample
      </button>
    </div>
  );
}

function FooterSwitch() {
  const path = usePathname();
  if (path !== '/' && path !== '/about') return null;
  return (
    <footer className="no-print border-t border-rule px-5 py-5">
      <p className="text-small text-ink-soft">Concept built for the Mosaic Fellowship. Not an official Man Matters product. Not medical advice.</p>
      <nav className="mt-3 flex gap-5" aria-label="Footer">
        <Link href="/about" className="label-mono min-h-11 py-3 text-ink-soft hover:text-kohl">About</Link>
        <Link href="/privacy" className="label-mono min-h-11 py-3 text-ink-soft hover:text-kohl">Privacy</Link>
        <Link href="/insights" className="label-mono min-h-11 py-3 text-ink-soft hover:text-kohl" data-testid="for-mosaic">For Mosaic</Link>
      </nav>
    </footer>
  );
}

function LimitedNote() {
  const st = useAIStatus();
  if (!st.loaded) return null;
  const limited = !st.gemini || !st.sarvam || st.degraded.gemini || st.degraded.sarvam;
  if (!limited) return null;
  const parts: string[] = [];
  if (!st.gemini || st.degraded.gemini) parts.push('answers use reviewed templates and keyword matching');
  if (!st.sarvam || st.degraded.sarvam) parts.push('voice uses your browser’s speech features');
  return (
    <details className="no-print group px-5 pb-4" data-testid="ai-limited">
      <summary className="label-mono flex min-h-11 cursor-pointer list-none items-center text-[10px] text-ink-soft [&::-webkit-details-marker]:hidden">
        Some AI features are limited
      </summary>
      <p className="text-small text-ink-soft">Right now {parts.join('; ')}. Verdicts don’t change — they always come from fixed rules.</p>
    </details>
  );
}

function MarginColumn() {
  const path = usePathname();
  const n = noteFor(path);
  return <MarginNote label={n.label}>{n.note}</MarginNote>;
}

function DeskPersonaList() {
  return (
    <div>
      <MonoLabel as="p" className="mb-3">Sample journeys</MonoLabel>
      <ul className="flex flex-col gap-1">
        {PERSONAS.map((p) => (
          <li key={p.id}>
            <Link href={`/doubt?sample=${p.id}`} className="group flex min-h-12 items-center gap-3 rounded-[10px] px-2 py-1.5 text-ink hover:bg-paper/60" data-testid={`desk-persona-${p.id}`}>
              <LinePortrait variant={p.portrait.variant} className="size-9 shrink-0 text-ink" />
              <span>
                <span className="block font-serif text-[18px] leading-5">{p.name}, {p.age}</span>
                <span className="label-mono text-[10px] text-ink-soft">{p.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-[200px] font-serif text-[15px] italic leading-5 text-ink-soft">Fictional people. Illustrations, never photos.</p>
    </div>
  );
}
