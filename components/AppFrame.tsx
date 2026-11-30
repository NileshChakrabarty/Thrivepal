'use client';
// Global chrome: header, sample banner, AI-limited note, desktop "sheet on a desk" presentation (DESIGN §8).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Settings2 } from 'lucide-react';
import { applyDocumentSettings, getSettings, setSettings, useSettings } from '@/lib/settings';
import { useAIStatus } from '@/lib/ai/status';
import { PERSONAS } from '@/content/personas';
import { noteFor } from '@/lib/notes';
import dynamic from 'next/dynamic';
import { Wordmark } from './primitives/mark';
import { MarginNote, MonoLabel } from './primitives/note';
import { LinePortrait } from './illustrations';

const NudgeBell = dynamic(() => import('./ChromeLive').then((m) => m.NudgeBell), { ssr: false, loading: () => <span className="size-11" /> });
const SampleBanner = dynamic(() => import('./ChromeLive').then((m) => m.SampleBanner), { ssr: false });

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
          <SampleBanner />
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
