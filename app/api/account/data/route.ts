// "Delete everything": removes this user's records, files and settings from the server. The account itself
// stays, and so does his record of what he agreed to (so he isn't asked again); deleting the account
// (Better Auth's /api/auth/delete-user, which also calls deleteUserData) removes that too.
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';
import { deleteUserData } from '@/lib/server/userData';

export async function DELETE(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  const db = getDb();
  const before = await db.select({ data: schema.userSettings.data }).from(schema.userSettings).where(eq(schema.userSettings.userId, user.id));
  const consent = (before[0]?.data as Record<string, unknown> | undefined)?.consent;
  const r = await deleteUserData(user.id, { includeSettings: true });
  if (consent) await db.insert(schema.userSettings).values({ userId: user.id, data: { consent } }).onConflictDoNothing();
  return Response.json({ deleted: true, files: r.files }, { headers: { 'cache-control': 'no-store' } });
}
