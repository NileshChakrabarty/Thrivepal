import 'server-only';
// Who is calling, on the server. Clerk owns the account and the session; our own Postgres keeps everything else,
// keyed by the Clerk user id. The first time we see a Clerk user, we add their row to our `user` table (every
// treatment, answer and photo row hangs off it), so nothing else in the data layer had to change.
import { auth, clerkClient } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { getDb, schema } from './db';

/** A request that changes data but comes from another website (CSRF): its Origin isn't this site. Browsers always
 *  send Origin on cross-site POST/DELETE; same-site requests and non-browser clients without Origin pass. */
export function crossSite(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try { return new URL(origin).host !== host; } catch { return true; }
}

export interface ServerUser { id: string; name: string; email: string; createdAt: Date }

// Rows we know exist in this function instance (saves a query per request).
const known = new Map<string, ServerUser>();

/** Make sure this Clerk user has a row in our `user` table; return it. */
async function ensureUserRow(userId: string): Promise<ServerUser> {
  const hit = known.get(userId);
  if (hit) return hit;
  const db = getDb();
  const [row] = await db.select().from(schema.user).where(eq(schema.user.id, userId)).limit(1);
  if (row) {
    const u = { id: row.id, name: row.name, email: row.email, createdAt: row.createdAt };
    known.set(userId, u);
    return u;
  }
  const c = await (await clerkClient()).users.getUser(userId);
  const email = (c.primaryEmailAddress?.emailAddress ?? c.emailAddresses[0]?.emailAddress ?? `${userId}@users.invalid`).toLowerCase();
  const meta = (c.unsafeMetadata ?? {}) as { name?: string };
  const name = (meta.name || c.fullName || c.firstName || email.split('@')[0]).trim();
  // An account from before Clerk with the same email can't be signed into any more: free its email so this one fits.
  await db.update(schema.user).set({ email: `retired-${Date.now()}-${email}` }).where(eq(schema.user.email, email));
  await db.insert(schema.user).values({ id: userId, name, email, emailVerified: true, createdAt: new Date(c.createdAt) }).onConflictDoNothing();
  const u = { id: userId, name, email, createdAt: new Date(c.createdAt) };
  known.set(userId, u);
  return u;
}

/** Forget a user this instance has cached (after deleting the account). */
export const forgetUser = (userId: string) => known.delete(userId);

/** The signed-in user for this request, or null. Every data route calls this — never trust a user id from the
 *  client — so it's also where cross-site writes are refused. */
export async function currentUser(req: Request): Promise<ServerUser | null> {
  if (crossSite(req)) return null;
  const { userId } = await auth().catch(() => ({ userId: null }));
  if (!userId) return null;
  return ensureUserRow(userId).catch((e) => { console.error('user row', e); return null; });
}

export const unauthorized = () => Response.json({ error: 'sign_in_required' }, { status: 401 });
