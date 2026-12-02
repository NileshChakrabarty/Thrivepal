// Adds a reminder (a check-in, a reorder) to his Google Calendar — only after he has granted Calendar access.
// Returns 409 {need: 'consent'} when Google isn't linked with the Calendar scope yet; the page then asks.
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth, googleConfigured } from '@/lib/server/auth';
import { getDb, schema } from '@/lib/server/db';
import { rateLimit, tooMany } from '@/lib/server/ratelimit';
import { currentUser, unauthorized } from '@/lib/server/session';
import { CALENDAR_SCOPE } from '@/lib/calendar/scope';


const Body = z.object({
  id: z.string().min(1).max(200),
  title: z.string().min(1).max(120),
  description: z.string().max(600),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeZone: z.string().max(60).default('Asia/Kolkata'),
});

// Google event ids: lowercase base32hex (a–v, 0–9), 5–1024 chars. Derived from our id, so the same reminder
// added twice is one event.
const eventId = (id: string) => ('tp' + Buffer.from(id).toString('hex')).toLowerCase().replace(/[^a-v0-9]/g, '').slice(0, 1000);

export async function POST(req: Request) {
  if (!googleConfigured()) return Response.json({ error: 'not_configured' }, { status: 503 });
  const user = await currentUser(req);
  if (!user) return unauthorized();
  if (!rateLimit(req)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'bad_request' }, { status: 400 });
  const { id, title, description, date, timeZone } = parsed.data;

  const [acct] = await getDb().select({ id: schema.account.id, scope: schema.account.scope }).from(schema.account)
    .where(and(eq(schema.account.userId, user.id), eq(schema.account.providerId, 'google'))).limit(1);
  if (!acct || !(acct.scope ?? '').includes(CALENDAR_SCOPE)) return Response.json({ need: 'consent' }, { status: 409 });

  // A valid access token for that Google account (Better Auth refreshes it when expired).
  const token = (await auth.api.getAccessToken({ body: { accountId: acct.id, userId: user.id }, headers: req.headers }).catch(() => null)) as { accessToken?: string } | null;
  if (!token?.accessToken) return Response.json({ need: 'consent' }, { status: 409 });

  const r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: { authorization: `Bearer ${token.accessToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      id: eventId(id),
      summary: title,
      description,
      start: { dateTime: `${date}T09:00:00`, timeZone },
      end: { dateTime: `${date}T09:15:00`, timeZone },
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
      transparency: 'transparent', // shows as free time
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!r) return Response.json({ error: 'calendar_unreachable' }, { status: 502 });
  if (r.status === 409) return Response.json({ added: true, already: true }); // added before
  if (r.status === 401 || r.status === 403) return Response.json({ need: 'consent' }, { status: 409 });
  if (!r.ok) return Response.json({ error: 'calendar_failed' }, { status: 502 });
  const ev = (await r.json()) as { htmlLink?: string };
  return Response.json({ added: true, link: ev.htmlLink });
}
