'use client';
// "Add to my calendar": the reminder lives in his own calendar, under a title that never names the product.
import { CalendarPlus, Check } from 'lucide-react';
import { useState } from 'react';
import { downloadIcs, icsEvent } from '@/lib/utils/ics';
import { formatDate, toISODate } from '@/lib/utils/time';
import { cx } from '@/components/ui/base';

export function AddToCalendar({ id, date, title, body, path = '/', label, className, testId = 'add-to-calendar' }: { id: string; date: Date; title: string; body: string; path?: string; label?: string; className?: string; testId?: string }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        downloadIcs(`thrivepal-${id}.ics`, icsEvent({ uid: id, date, title, body, url: `${window.location.origin}${path}` }));
        setAdded(true);
      }}
      className={cx('tp-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-[14px] font-bold text-ink hover:border-ink', className)}
      data-testid={testId}
    >
      {added ? <Check size={16} strokeWidth={2.75} aria-hidden="true" className="text-normal" /> : <CalendarPlus size={16} strokeWidth={2.25} aria-hidden="true" />}
      {added ? `Added for ${formatDate(toISODate(date))}` : label ?? `Add ${formatDate(toISODate(date))} to my calendar`}
    </button>
  );
}
