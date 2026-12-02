'use client';
// "Remind me": the reminder lives in his own calendar, under a title that never names the product.
// No calendar permission is ever asked for: Google Calendar opens with the event filled in and he taps Save;
// for Apple or Outlook, a calendar file. Thrivepal never reads or writes his calendar itself.
import { BellOff, CalendarPlus, Check, Download } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useAllowed } from '@/lib/data/consent';
import { downloadIcs, googleCalendarUrl, icsEvent } from '@/lib/calendar/ics';
import { formatDate, toISODate } from '@/lib/utils/time';
import { cx } from '@/components/ui/base';

export function AddToCalendar({ id, date, title, body, path = '/', label, className, testId = 'add-to-calendar' }: { id: string; date: Date; title: string; body: string; path?: string; label?: string; className?: string; testId?: string }) {
  const [added, setAdded] = useState(false);
  const remindersOk = useAllowed('reminders');
  const day = formatDate(toISODate(date));
  const url = () => `${window.location.origin}${path}`;

  // Reminders off: he chose that. Say where to turn them on instead of adding to his calendar.
  if (!remindersOk) {
    return (
      <Link href="/privacy" className={cx('inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink', className)} data-testid={`${testId}-off`}>
        <BellOff size={16} strokeWidth={2.25} aria-hidden="true" /> Reminders are off · turn on in Settings
      </Link>
    );
  }

  const btn = 'tp-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-[14px] font-bold text-ink hover:border-ink';
  return (
    <div className={cx('flex flex-col items-start gap-1', className)}>
      {added ? (
        <p className="inline-flex min-h-11 items-center gap-2 text-[14px] font-bold" role="status" data-testid={testId}>
          <Check size={16} strokeWidth={2.75} aria-hidden="true" className="text-normal" /> Added for {day}
        </p>
      ) : (
        <button type="button" className={btn} data-testid={testId}
          onClick={() => { window.open(googleCalendarUrl({ date, title, body, url: url() }), '_blank', 'noopener,noreferrer'); setAdded(true); }}>
          <CalendarPlus size={16} strokeWidth={2.25} aria-hidden="true" /> {label ?? `Add ${day} to my calendar`}
        </button>
      )}
      <button type="button" className="inline-flex min-h-9 items-center gap-1.5 px-1 text-[13px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" data-testid={`${testId}-file`}
        onClick={() => { downloadIcs(`thrivepal-${id}.ics`, icsEvent({ uid: id, date, title, body, url: url() })); setAdded(true); }}>
        <Download size={13} strokeWidth={2.25} aria-hidden="true" /> {added ? 'Or as a calendar file' : 'Apple or Outlook? Download a calendar file'}
      </button>
    </div>
  );
}
