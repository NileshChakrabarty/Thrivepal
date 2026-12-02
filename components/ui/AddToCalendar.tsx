'use client';
// "Remind me": the reminder lives in his own calendar, under a title that never names the product.
// With Google set up and him signed in: straight into Google Calendar (Google asks his permission the first time,
// then he lands back here and it's added). Otherwise, or if he prefers: a calendar file for any calendar app.
import { BellOff, CalendarPlus, Check, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useAllowed } from '@/lib/data/consent';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/lib/auth/client';
import { useAIStatus } from '@/lib/ai/status';
import { addToGoogleCalendar, takePendingEvent, type CalendarEvent } from '@/lib/calendar/google';
import { downloadIcs, icsEvent } from '@/lib/calendar/ics';
import { formatDate, toISODate } from '@/lib/utils/time';
import { cx } from '@/components/ui/base';

type State = 'idle' | 'adding' | 'added' | 'leaving' | 'failed';

export function AddToCalendar({ id, date, title, body, path = '/', label, className, testId = 'add-to-calendar' }: { id: string; date: Date; title: string; body: string; path?: string; label?: string; className?: string; testId?: string }) {
  const { google } = useAIStatus();
  const { data: session } = useSession();
  const useGoogle = google && !!session;
  const [state, setState] = useState<State>('idle');
  const [link, setLink] = useState<string | undefined>();
  const day = formatDate(toISODate(date));
  const ev: CalendarEvent = { id, title, description: `${body}\n${typeof window !== 'undefined' ? window.location.origin : ''}${path}`, date: toISODate(date) };
  const resumed = useRef(false);
  const remindersOk = useAllowed('reminders');

  const add = async (e: CalendarEvent = ev) => {
    setState('adding');
    const r = await addToGoogleCalendar(e);
    if (r.state === 'added') { setLink(r.link); setState('added'); }
    else if (r.state === 'consent') setState('leaving'); // off to Google's permission screen
    else setState('failed');
  };
  // Back from Google's permission screen: finish what he asked for.
  useEffect(() => {
    if (!useGoogle || resumed.current) return;
    const pending = takePendingEvent(id);
    if (pending) { resumed.current = true; void add(pending); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useGoogle, id]);

  const ics = () => { downloadIcs(`thrivepal-${id}.ics`, icsEvent({ uid: id, date, title, body, url: `${window.location.origin}${path}` })); setState('added'); };
  const btn = 'tp-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-[14px] font-bold text-ink hover:border-ink disabled:opacity-60';

  // Reminders off: he chose that. Say where to turn them on instead of quietly adding to his calendar.
  if (!remindersOk) {
    return (
      <Link href="/privacy" className={cx('inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink', className)} data-testid={`${testId}-off`}>
        <BellOff size={16} strokeWidth={2.25} aria-hidden="true" /> Reminders are off · turn on in Settings
      </Link>
    );
  }
  if (!useGoogle) {
    return (
      <button type="button" onClick={ics} className={cx(btn, className)} data-testid={testId}>
        {state === 'added' ? <Check size={16} strokeWidth={2.75} aria-hidden="true" className="text-normal" /> : <CalendarPlus size={16} strokeWidth={2.25} aria-hidden="true" />}
        {state === 'added' ? `Added for ${day}` : label ?? `Add ${day} to my calendar`}
      </button>
    );
  }
  return (
    <div className={cx('flex flex-col items-start gap-1', className)}>
      {state === 'added' ? (
        <p className="inline-flex min-h-11 items-center gap-2 text-[14px] font-bold" role="status" data-testid={testId}>
          <Check size={16} strokeWidth={2.75} aria-hidden="true" className="text-normal" /> In your Google Calendar for {day}
          {link && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline decoration-marigold decoration-2 underline-offset-4">Open <ExternalLink size={13} aria-hidden="true" /></a>}
        </p>
      ) : (
        <button type="button" onClick={() => void add()} disabled={state === 'adding' || state === 'leaving'} className={btn} data-testid={testId}>
          <CalendarPlus size={16} strokeWidth={2.25} aria-hidden="true" />
          {state === 'adding' ? 'Adding…' : state === 'leaving' ? 'Opening Google…' : label ? `${label} — Google Calendar` : `Add ${day} to Google Calendar`}
        </button>
      )}
      {state === 'failed' && <p className="text-[13px] text-ink-soft" role="status">Couldn’t reach Google Calendar.</p>}
      {state !== 'added' && <button type="button" onClick={ics} className="min-h-9 px-1 text-[13px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid={`${testId}-file`}>Or download a calendar file</button>}
    </div>
  );
}
