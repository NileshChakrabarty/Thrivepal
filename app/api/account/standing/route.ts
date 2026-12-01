// How he compares, from Thrivepal's own members only (never a claim about all Man Matters customers):
// the share of members who have stuck with a treatment for fewer weeks than he has.
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';

/** Below this many members a percentage would mean little, so none is given. */
const MIN_MEMBERS = 20;

export async function GET(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  // Longest treatment per member, in whole weeks since it started.
  const rows = await getDb().execute(sql`
    select user_id, max(greatest(0, floor((current_date - start_date::date) / 7.0)))::int as weeks
    from journeys group by user_id`);
  const all = (rows.rows as { user_id: string; weeks: number }[]);
  const mine = all.find((r) => r.user_id === user.id)?.weeks ?? 0;
  const members = all.length;
  const behind = all.filter((r) => r.user_id !== user.id && r.weeks < mine).length;
  const percentile = members >= MIN_MEMBERS && members > 1 ? Math.round((behind / (members - 1)) * 100) : null;
  return Response.json({ members, weeks: mine, percentile, top: percentile === null ? null : Math.max(1, 100 - percentile) }, { headers: { 'cache-control': 'no-store' } });
}
