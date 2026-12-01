'use client';
// Website frame — DESIGN §6.1: full width, content max 1200px. Example bar on top, top bar, page, footer.
// The bars read IndexedDB, so they load lazily and Dexie stays out of the first paint.
import { Suspense, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { applyDocumentSettings, getSettings } from '@/lib/settings';
import { useAIStatus } from '@/lib/ai/status';

const TopBar = dynamic(() => import('./ChromeLive').then((m) => m.TopBar), { ssr: false, loading: () => <div className="h-[72px]" /> });
const ExampleBanner = dynamic(() => import('./ChromeLive').then((m) => m.ExampleBanner), { ssr: false });
const SyncBoot = dynamic(() => import('./SyncBoot').then((m) => m.SyncBoot), { ssr: false });

export function AppFrame({ children }: { children: ReactNode }) {
  useEffect(() => applyDocumentSettings(getSettings()), []);
  return (
    <div className="flex min-h-dvh flex-col">
      <Suspense fallback={null}><RouteTitleFocus /></Suspense>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-full focus:border-2 focus:border-ink focus:bg-card focus:px-5 focus:py-3 focus:font-bold focus:text-ink" data-testid="skip-to-content">Skip to content</a>
      <SyncBoot />
      <ExampleBanner />
      <TopBar />
      <main id="main" tabIndex={-1} className="print-plain mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-5 pb-12 md:px-8">
        {children}
      </main>
      <footer className="no-print mx-auto w-full max-w-[1200px] px-5 pb-8 md:px-8">
        <div className="flex flex-col gap-1 border-t-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 border-line pt-5 text-[13px] text-ink-soft">
          <span>Not medical advice</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>Concept built for the Mosaic Fellowship, not an official Man Matters product</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <Link href="/about" className="font-semibold text-teal-ink underline underline-offset-4" data-testid="footer-about">About</Link>
          <LimitedNote />
        </div>
      </footer>
    </div>
  );
}

function RouteTitleFocus() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    const main = document.querySelector<HTMLElement>('#main');
    if (!main) return;

    let lastFocusedHeading: HTMLElement | null = null;
    const focusVisibleHeading = () => {
      const heading = Array.from(main.querySelectorAll<HTMLElement>('h1')).find(
        (candidate) => candidate.getClientRects().length > 0,
      );
      if (!heading || heading === lastFocusedHeading) return;
      lastFocusedHeading = heading;
      heading.tabIndex = -1;
      heading.focus();
    };

    const observer = new MutationObserver(focusVisibleHeading);
    observer.observe(main, {
      attributes: true,
      attributeFilter: ['class', 'hidden', 'style'],
      childList: true,
      subtree: true,
    });
    focusVisibleHeading();

    const timeoutId = window.setTimeout(() => observer.disconnect(), 1500);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeoutId);
    };
  }, [routeKey]);

  return null;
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
