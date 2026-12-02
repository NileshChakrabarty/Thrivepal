// Key health for the person running Thrivepal: each service's keys and whether they work. Signed-in only
// (each check spends a few tokens), cached for 10 minutes, and it never returns a key.
import { connection } from 'next/server';
import { checkKeys } from '@/lib/server/keycheck';
import { currentUser, unauthorized } from '@/lib/server/session';

let cache: { at: number; body: unknown } | null = null;

export async function GET(req: Request) {
  await connection();
  if (!(await currentUser(req))) return unauthorized();
  const fresh = new URL(req.url).searchParams.has('fresh');
  if (!cache || fresh || Date.now() - cache.at > 600_000) cache = { at: Date.now(), body: await checkKeys() };
  return Response.json({ checkedAt: new Date(cache.at).toISOString(), services: cache.body }, { headers: { 'cache-control': 'no-store' } });
}
