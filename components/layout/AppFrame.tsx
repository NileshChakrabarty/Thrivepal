'use client';
// Website frame. Visitors: header, page, footer. In his space: a sidebar with everything (laptops) beside
// the page. The bars read IndexedDB, so they load lazily and Dexie stays out of the first paint.
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { applyDocumentSettings, getSettings } from '@/lib/data/settings';
import { useAIStatus } from '@/lib/ai/status';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { Wordmark } from '@/components/ui/mark';
import { MM_HOME } from '@/content/catalog';

const TopBar = dynamic(() => import('@/components/layout/TopBar').then((m) => m.TopBar), { ssr: false, loading: () => <div className="h-[72px]" /> });
const ExampleBanner = dynamic(() => import('@/components/layout/TopBar').then((m) => m.ExampleBanner), { ssr: false });
const SyncBoot = dynamic(() => import('@/components/layout/SyncBoot').then((m) => m.SyncBoot), { ssr: false });
const ConsentGate = dynamic(() => import('@/components/account/ConsentGate').then((m) => m.ConsentGate), { ssr: false });
const SessionGuard = dynamic(() => import('@/components/layout/SessionGuard').then((m) => m.SessionGuard), { ssr: false });

export function AppFrame({ children }: { children: ReactNode }) {
  // Settings first, then mark the page interactive (tests wait for this instead of guessing with timeouts).
  useEffect(() => { applyDocumentSettings(getSettings()); document.documentElement.dataset.ready = '1'; }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <SyncBoot />
      <SessionGuard />
      <ConsentGate />
      <ExampleBanner />
      <div className="flex flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main id="main" className="tp-page print-plain mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-[1200px] flex-1 flex-col px-5 pb-12 md:px-8 ">
            {children}
          </main>
          <SiteFooter />
        </div>
      </div>
    </div>
  );
}

const FOOTER_LINKS: { href: string; label: string; testId?: string; external?: boolean }[] = [
  { href: '/about', label: 'About', testId: 'footer-about' },
  { href: '/privacy', label: 'Settings & privacy', testId: 'footer-privacy' },
  { href: '/privacy-policy', label: 'Privacy policy', testId: 'footer-policy' },
  { href: '/insights', label: 'For Mosaic', testId: 'footer-mosaic' },
  { href: `${MM_HOME}?utm_source=thrivepal&utm_medium=footer`, label: 'Man Matters', external: true },
];

/** Three parts, each with one job: who we are and where to go; the medical line, said seriously; then the
 *  concept note and the signature. */
function SiteFooter() {
  return (
    <footer className="no-print mt-6 border-t border-line bg-card/60" data-testid="site-footer">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-8 md:grid-cols-[1fr_auto_1.2fr] md:gap-12 md:px-8 md:py-10">
        <div className="flex flex-col gap-2">
          <Wordmark className="!text-[22px]" />
          <p className="max-w-[300px] text-[14px] leading-5 text-ink-soft">Is this normal for my week? Ask before you quit or switch — answered against your own first day.</p>
        </div>

        <nav aria-label="Footer">
          <h2 className="eyebrow mb-2">Thrivepal</h2>
          <ul className="flex flex-col">
            {FOOTER_LINKS.map((l) => (
              <li key={l.label}>
                {l.external ? (
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 text-[15px] font-semibold text-ink hover:underline hover:decoration-marigold hover:decoration-2 hover:underline-offset-4">
                    {l.label} <ExternalLink size={13} strokeWidth={2.25} aria-hidden="true" />
                  </a>
                ) : (
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-[15px] font-semibold text-ink hover:underline hover:decoration-marigold hover:decoration-2 hover:underline-offset-4" data-testid={l.testId}>{l.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <section className="rounded-[16px] border-l-4 border-alert bg-alert-soft p-4 text-on-color" aria-labelledby="medical-note" data-testid="medical-note">
          <h2 id="medical-note" className="flex items-center gap-2 text-[15px] font-extrabold uppercase tracking-[0.04em]">
            <ShieldAlert size={18} strokeWidth={2.5} aria-hidden="true" /> Not medical advice
          </h2>
          <p className="mt-1.5 text-[14px] leading-5">
            Thrivepal explains what’s usual for your week of treatment. It doesn’t diagnose or prescribe. If something worries you, talk to a doctor. In an emergency, call <a href="tel:112" className="font-bold underline underline-offset-2">112</a>.
          </p>
        </section>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-5 py-5 text-[13px] text-ink-soft sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1" data-testid="concept-note">
            <span className="rounded-full border border-line-strong px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-ink">Concept</span>
            <span>Built for the Mosaic Fellowship. Not an official Man Matters product.</span>
            <LimitedNote />
          </p>
          <p className="group inline-flex items-center gap-1.5 self-start font-display text-[15px] font-bold text-ink sm:self-auto" data-testid="made-by">
            Made with
            <span className="inline-block text-tomato transition-transform duration-300 group-hover:scale-125 motion-reduce:transition-none" role="img" aria-label="love">♥</span>
            by <span className="bg-[linear-gradient(transparent_62%,var(--marigold)_62%)] px-0.5">Nilesh</span>
          </p>
        </div>
      </div>
    </footer>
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
