'use client';
// Website frame. Visitors: header, page, footer. In his space: a sidebar with everything (laptops) beside
// the page. The bars read IndexedDB, so they load lazily and Dexie stays out of the first paint.
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { applyDocumentSettings, getSettings } from '@/lib/data/settings';
import { useAIStatus } from '@/lib/ai/status';

const TopBar = dynamic(() => import('@/components/layout/TopBar').then((m) => m.TopBar), { ssr: false, loading: () => <div className="h-[72px]" /> });
const ExampleBanner = dynamic(() => import('@/components/layout/TopBar').then((m) => m.ExampleBanner), { ssr: false });
const SyncBoot = dynamic(() => import('@/components/layout/SyncBoot').then((m) => m.SyncBoot), { ssr: false });
const SessionGuard = dynamic(() => import('@/components/layout/SessionGuard').then((m) => m.SessionGuard), { ssr: false });

export function AppFrame({ children }: { children: ReactNode }) {
  // Settings first, then mark the page interactive (tests wait for this instead of guessing with timeouts).
  useEffect(() => { applyDocumentSettings(getSettings()); document.documentElement.dataset.ready = '1'; }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <SyncBoot />
      <SessionGuard />
      <ExampleBanner />
      <div className="flex flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main id="main" className="tp-page print-plain mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-5 pb-12 md:px-8 ">
            {children}
          </main>
          <footer className="no-print mx-auto w-full max-w-[1200px] px-5 pb-8 md:px-8 ">
            <div className="flex flex-col gap-1 border-t border-line pt-5 text-[13px] text-ink-soft sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
              <span>Not medical advice</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>Concept built for the Mosaic Fellowship, not an official Man Matters product</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <Link href="/about" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="footer-about">About</Link>
              <LimitedNote />
              <span className="sm:ml-auto" data-testid="made-by">Made with <span className="text-tomato" role="img" aria-label="love">♥</span> by Nilesh</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

function LimitedNote() {
  const st = useAIStatus();
  if (!st.loaded) return null;
  const llm = !st.llm || st.degraded.llm;
  const voice = !st.stt || st.degraded.stt;
  if (!llm && !voice) return null;
  const parts: string[] = [];
  if (llm) parts.push('answers use simpler wording');
  if (voice) parts.push('voice uses your browser');
  return (
    <>
      <span aria-hidden="true" className="hidden sm:inline">·</span>
      <details className="inline" data-testid="ai-limited">
        <summary className="inline cursor-pointer list-none underline underline-offset-4 [&::-webkit-details-marker]:hidden">Some features are limited</summary>
        <span className="ml-1">— right now {parts.join(' and ')}. Your answers stay the same.</span>
      </details>
    </>
  );
}
