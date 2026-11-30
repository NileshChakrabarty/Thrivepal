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
  const db = getDb();
  const records = {} as PullResult['records'];
  await Promise.all(SYNCED.map(async (name) => {
    const t = T[name];
    const rows = await db.select({ data: t.data }).from(t).where(eq(t.userId, user.id));
    records[name] = rows.map((r) => r.data as Record<string, unknown>);
  }));
  const [settings] = await db.select({ data: schema.userSettings.data }).from(schema.userSettings).where(eq(schema.userSettings.userId, user.id));
  const media = await db.select({ id: schema.media.id }).from(schema.media).where(eq(schema.media.userId, user.id));
  const body: PullResult = {
    user: { id: user.id, name: user.name, email: user.email, createdAt: new Date(user.createdAt).toISOString() },
    settings: (settings?.data as Record<string, unknown>) ?? null,
    records,
    media: media.map((m) => m.id),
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
      const values = { id: c.id, userId: user.id, data: c.data, updatedAt: new Date(), ...columns(c.table, c.data) };
      // Same id under another user is a different row: the key is (user_id, id).
      await tx.insert(t).values(values as never).onConflictDoUpdate({ target: [t.userId, t.id], set: { ...values, updatedAt: sql`now()` } as never });
      applied++;
    }
    if (settings) {
      const picked = Object.fromEntries(Object.entries(settings).filter(([k]) => (SETTINGS_SYNCED as readonly string[]).includes(k)));
      await tx.insert(schema.userSettings).values({ userId: user.id, data: picked })
        .onConflictDoUpdate({ target: schema.userSettings.userId, set: { data: picked, updatedAt: sql`now()` } });
    }
  });
  return Response.json({ applied }, { headers: { 'cache-control': 'no-store' } });
}

