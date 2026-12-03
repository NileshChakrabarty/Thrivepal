import 'server-only';
// Who is calling, on the server. Clerk owns the account and the session; our own Postgres keeps everything else,
// keyed by the Clerk user id. The first time we see a Clerk user, we add their row to our `user` table (every
// treatment, answer and photo row hangs off it), so nothing else in the data layer had to change.
import { auth, clerkClient } from '@clerk/nextjs/server';
import { and, eq, ne } from 'drizzle-orm';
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
  const primary = c.primaryEmailAddress ?? c.emailAddresses[0];
  const email = (primary?.emailAddress ?? `${userId}@users.invalid`).toLowerCase();
  const verified = primary?.verification?.status === 'verified';
  const meta = (c.unsafeMetadata ?? {}) as { name?: string };
  const name = (meta.name || c.fullName || c.firstName || email.split('@')[0]).trim();
  const createdAt = new Date(c.createdAt);
  await db.transaction(async (tx) => {
    // Someone else's row may hold this email: an account from before Clerk (its ids don't start with "user_"),
    // or a Clerk account since deleted. Never this user's own row (two first requests can arrive together).
    const [earlier] = await tx.select({ id: schema.user.id }).from(schema.user).where(and(eq(schema.user.email, email), ne(schema.user.id, userId))).limit(1);
    if (earlier) await tx.update(schema.user).set({ email: `retired-${Date.now()}-${email}` }).where(eq(schema.user.id, earlier.id));
    await tx.insert(schema.user).values({ id: userId, name, email, emailVerified: verified, createdAt }).onConflictDoNothing();
    // He had an account here before Clerk, under the same (verified) email: his treatments, answers, photos and
    // settings move to this one, and the old row (with its old password and sessions) is removed.
    if (earlier && verified && !earlier.id.startsWith('user_')) {
      for (const t of [...Object.values(schema.SYNC_TABLES), schema.media]) await tx.update(t).set({ userId }).where(eq(t.userId, earlier.id));
      await tx.delete(schema.userSettings).where(eq(schema.userSettings.userId, userId));
      await tx.update(schema.userSettings).set({ userId }).where(eq(schema.userSettings.userId, earlier.id));
      await tx.delete(schema.user).where(eq(schema.user.id, earlier.id));
    }
  });
  const u = { id: userId, name, email, createdAt };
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
  return ensureUserRow(userId).catch((e) => {
    // A just-deleted account's session token stays valid for up to a minute; Clerk then has no such user.
    if ((e as { status?: number })?.status !== 404) console.error('user row', e);
    return null;
  });
}

export const unauthorized = () => Response.json({ error: 'sign_in_required' }, { status: 401 });
