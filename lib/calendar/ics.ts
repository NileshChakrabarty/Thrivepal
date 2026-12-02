// A calendar reminder he adds himself (an .ics file works with Google, Apple and Outlook calendars).
// Titles never name the product or the condition: a lock-screen alert shouldn't tell anyone what he's treating.
import { toISODate } from '@/lib/utils/time';

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
const day = (d: Date) => toISODate(d).replace(/-/g, '');

export function icsEvent({ uid, date, title, body, url }: { uid: string; date: Date; title: string; body: string; url: string }) {
  const next = new Date(date.getTime() + 86_400_000);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//thrivepal//reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@thrivepal`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day(date)}`,
    `DTEND;VALUE=DATE:${day(next)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(`${body}\n${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT9H', 'END:VALARM', // 9 am that day
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

/** Hand the file to the browser: phones open it straight into the calendar. */
export function downloadIcs(name: string, ics: string) {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/** Google Calendar with the event filled in (all-day, that date); he taps Save. Needs no permission from him. */
export function googleCalendarUrl({ date, title, body, url }: { date: Date; title: string; body: string; url: string }) {
  const next = new Date(date.getTime() + 86_400_000);
  const u = new URL('https://calendar.google.com/calendar/render');
  u.searchParams.set('action', 'TEMPLATE');
  u.searchParams.set('text', title);
  u.searchParams.set('dates', `${day(date)}/${day(next)}`);
  u.searchParams.set('details', `${body}\n${url}`);
  return u.toString();
}
