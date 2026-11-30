'use client';
// Chrome pieces that need IndexedDB — loaded lazily so Dexie stays out of the first paint.
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { setSettings, useSettings } from '@/lib/settings';
import { exitSample, useActiveJourney } from '@/lib/journey';
import { MonoLabel } from './primitives/note';

/** Milestone nudges (simulated, in-app). Max 3 per course, neutral copy, no condition words. */
export function NudgeBell() {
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

export function SampleBanner() {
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

