// Sync between the device cache (IndexedDB) and Postgres.
//   GET  → everything this user has stored (small per user: a few journeys, tens of answers).
//   POST → apply a batch of changes from the device (upsert / delete), plus synced settings.
import { and, eq, sql } from 'drizzle-orm';
import { getDb, schema } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';
import { PushBody, SYNCED, SETTINGS_SYNCED, isExampleRecord, type PullResult, type SyncedTable } from '@/lib/sync/protocol';

const T = schema.SYNC_TABLES;
const MAX_BODY = 2_000_000;

export async function GET(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  // One round trip for everything (tables, settings, file ids): the pull gates the first screen after sign-in.
  const parts = [
    ...SYNCED.map((name) => sql`select ${name}::text as t, data from ${T[name]} where user_id = ${user.id}`),
    sql`select 'settings'::text as t, data from ${schema.userSettings} where user_id = ${user.id}`,
    sql`select 'media'::text as t, to_jsonb(id) as data from ${schema.media} where user_id = ${user.id}`,
  ];
  const { rows } = await getDb().execute(sql.join(parts, sql` union all `));
  const records = Object.fromEntries(SYNCED.map((n) => [n, []])) as unknown as PullResult['records'];
  let settings: Record<string, unknown> | null = null;
  const media: string[] = [];
  for (const r of rows as { t: string; data: unknown }[]) {
    if (r.t === 'settings') settings = r.data as Record<string, unknown>;
    else if (r.t === 'media') media.push(r.data as string);
    else (records[r.t as SyncedTable] as Record<string, unknown>[]).push(r.data as Record<string, unknown>);
  }
  const body: PullResult = {
    user: { id: user.id, name: user.name, email: user.email, createdAt: new Date(user.createdAt).toISOString() },
    settings,
    records,
    media,
  };
  return Response.json(body, { headers: { 'cache-control': 'no-store' } });
}

/** Columns kept next to the jsonb record, for querying. */
function columns(table: SyncedTable, d: Record<string, unknown>) {
  const s = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : null);
  const n = (k: string) => (typeof d[k] === 'number' ? Math.trunc(d[k] as number) : null);
  switch (table) {
    case 'journeys': return { productId: s('productId') ?? 'unknown', startDate: s('startDate') ?? '' };
    case 'doubts': case 'shedCounts': return { journeyId: s('journeyId'), week: n('week') };
    case 'answers': return { journeyId: s('journeyId'), week: n('week'), verdict: s('verdict'), ruleId: s('ruleId') };
    case 'photos': return { journeyId: s('journeyId'), week: n('week'), view: s('view'), blobId: s('blobId') };
    case 'quitEvents': return { journeyId: s('journeyId'), reason: s('reason') };
    case 'qualityReports': return { journeyId: s('journeyId'), productId: s('productId'), batch: s('batch') };
  }
}

const validDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return Response.json({ error: 'too_large' }, { status: 413 });
  const parsed = PushBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'bad_request' }, { status: 400 });
  const { changes, settings } = parsed.data;
  const db = getDb();
  let applied = 0;
  await db.transaction(async (tx) => {
    for (const c of changes) {
      const t = T[c.table];
      if (c.op === 'delete') {
        await tx.delete(t).where(and(eq(t.userId, user.id), eq(t.id, c.id)));
        applied++;
        continue;
      }
      if (c.data.id !== c.id || isExampleRecord(c.data as { id?: string; journeyId?: string })) continue;
      // A treatment without a real start date would poison every week calculation: refuse it.
      if (c.table === 'journeys' && !validDate(c.data.startDate)) continue;
      const values = { id: c.id, userId: user.id, data: c.data, updatedAt: new Date(), ...columns(c.table, c.data) };
      // Same id under another user is a different row: the key is (user_id, id).
      await tx.insert(t).values(values as never).onConflictDoUpdate({ target: [t.userId, t.id], set: { ...values, updatedAt: sql`now()` } as never });
      applied++;
    }
    if (settings) {
      const picked = Object.fromEntries(Object.entries(settings).filter(([k]) => (SETTINGS_SYNCED as readonly string[]).includes(k)));
      // His consent is kept exactly as booleans plus when he chose; anything else is dropped.
      if ('consent' in picked) {
        const c = picked.consent as Record<string, unknown> | null;
        picked.consent = c && typeof c === 'object' && typeof c.at === 'string' && typeof c.v === 'number'
          ? { v: c.v, at: c.at.slice(0, 40), photos: c.photos === true, voice: c.voice === true, reminders: c.reminders === true, compare: c.compare === true }
          : null;
      }
      await tx.insert(schema.userSettings).values({ userId: user.id, data: picked })
        .onConflictDoUpdate({ target: schema.userSettings.userId, set: { data: picked, updatedAt: sql`now()` } });
    }
  });
  return Response.json({ applied }, { headers: { 'cache-control': 'no-store' } });
}

