// How he compares, from Thrivepal's own members who agreed to be compared only (never a claim about all Man Matters customers):
// the share of members who have stuck with a treatment for fewer weeks than he has.
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';

/** Below this many members a percentage would mean little, so none is given. */
const MIN_MEMBERS = 20;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
let cache: { at: number; rows: { user_id: string; weeks: number }[] } | null = null;

/** Longest treatment per member, in whole weeks since it started. Dates are checked here, not cast in SQL, so one
 *  malformed row can't break the page for everyone; the aggregate is cached for a minute (it's the same for all). */
async function memberWeeks() {
  if (cache && Date.now() - cache.at < 60_000) return cache.rows;
  // Only members who said yes to being compared (Settings & privacy → "Compare with other members") are counted.
  const res = await getDb().execute(sql`select j.user_id, j.start_date from journeys j join user_settings s on s.user_id = j.user_id where s.data->'consent'->>'compare' = 'true'`);
  const today = Date.now();
  const best = new Map<string, number>();
  for (const r of res.rows as { user_id: string; start_date: string }[]) {
    if (!ISO.test(r.start_date ?? '')) continue;
    const t = Date.parse(`${r.start_date}T00:00:00Z`);
    if (Number.isNaN(t)) continue;
    const w = Math.max(0, Math.floor((today - t) / (7 * 86_400_000)));
    best.set(r.user_id, Math.max(best.get(r.user_id) ?? 0, w));
  }
  const rows = [...best].map(([user_id, weeks]) => ({ user_id, weeks }));
  cache = { at: Date.now(), rows };
  return rows;
}

export async function GET(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  // He's shown where he stands only if he's counted too: comparing is a two-way choice.
  const own = await getDb().execute(sql`select data->'consent'->>'compare' as c from user_settings where user_id = ${user.id}`);
  if ((own.rows[0] as { c?: string } | undefined)?.c !== 'true') {
    return Response.json({ members: null, weeks: null, percentile: null, top: null, optedOut: true }, { headers: { 'cache-control': 'no-store' } });
  }
  const all = await memberWeeks();
  const mine = all.find((r) => r.user_id === user.id)?.weeks ?? 0;
  const members = all.length;
  const behind = all.filter((r) => r.user_id !== user.id && r.weeks < mine).length;
  const percentile = members >= MIN_MEMBERS && members > 1 ? Math.round((behind / (members - 1)) * 100) : null;
  return Response.json({ members, weeks: mine, percentile, top: percentile === null ? null : Math.max(1, 100 - percentile) }, { headers: { 'cache-control': 'no-store' } });
}
