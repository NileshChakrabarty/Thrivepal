// "Delete my account": every record, photo and voice note, his row in our database, and his Clerk login — in that
// order, so nothing of his is left behind if a later step fails and he tries again.
import { clerkClient } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/lib/server/db';
import { currentUser, forgetUser, unauthorized } from '@/lib/server/session';
import { deleteUserData } from '@/lib/server/userData';

export async function DELETE(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  const r = await deleteUserData(user.id, { includeSettings: true });
  await getDb().delete(schema.user).where(eq(schema.user.id, user.id));
  forgetUser(user.id);
  await (await clerkClient()).users.deleteUser(user.id);
  return Response.json({ deleted: true, files: r.files }, { headers: { 'cache-control': 'no-store' } });
}
