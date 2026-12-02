// Google Calendar reminders, from the browser. The first time, Google asks him to allow Calendar access (we link
// his Google account with just that permission); then the event is created. Nothing is added without his tap.
import { authClient } from '@/lib/auth/client';
import { CALENDAR_SCOPE } from './scope';

export type CalendarEvent = { id: string; title: string; description: string; date: string /* yyyy-mm-dd */ };
const PENDING = 'tp-calendar-pending';

export type AddResult = { state: 'added'; link?: string } | { state: 'consent' } | { state: 'failed' };

async function post(ev: CalendarEvent): Promise<Response> {
  return fetch('/api/calendar/event', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...ev, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' }),
  });
}

/** Add the event; if Calendar access isn't granted yet, remember it and send him to Google to allow it. */
export async function addToGoogleCalendar(ev: CalendarEvent): Promise<AddResult> {
  const r = await post(ev).catch(() => null);
  if (r?.ok) { const j = await r.json(); return { state: 'added', link: j.link }; }
  if (r?.status === 409) {
    try { sessionStorage.setItem(PENDING, JSON.stringify(ev)); } catch {}
    const here = new URL(window.location.href);
    here.searchParams.set('calendar', 'resume');
    await authClient.linkSocial({ provider: 'google', scopes: [CALENDAR_SCOPE], callbackURL: here.pathname + here.search, errorCallbackURL: here.pathname });
    return { state: 'consent' };
  }
  return { state: 'failed' };
}

/** Back from Google's permission screen: the reminder he asked for, if this page is where he asked. */
export function takePendingEvent(id: string): CalendarEvent | null {
  try {
    if (new URLSearchParams(window.location.search).get('calendar') !== 'resume') return null;
    const ev = JSON.parse(sessionStorage.getItem(PENDING) || 'null') as CalendarEvent | null;
    if (!ev || ev.id !== id) return null;
    sessionStorage.removeItem(PENDING);
    const u = new URL(window.location.href); u.searchParams.delete('calendar'); window.history.replaceState(null, '', u.pathname + u.search);
    return ev;
  } catch { return null; }
}
