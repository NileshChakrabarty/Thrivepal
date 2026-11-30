import 'server-only';
// Removes everything a user has stored: rows in every app table and their private files in Blob storage.
import { del } from '@vercel/blob';
import { eq } from 'drizzle-orm';
import { getDb, schema } from './db';

export async function deleteUserData(userId: string, opts: { includeSettings?: boolean } = {}) {
  const db = getDb();
  const files = await db.select({ pathname: schema.media.pathname }).from(schema.media).where(eq(schema.media.userId, userId));
  for (let i = 0; i < files.length; i += 100) await del(files.slice(i, i + 100).map((f) => f.pathname));
  await db.transaction(async (tx) => {
    for (const t of Object.values(schema.SYNC_TABLES)) await tx.delete(t).where(eq(t.userId, userId));
    await tx.delete(schema.media).where(eq(schema.media.userId, userId));
    if (opts.includeSettings) await tx.delete(schema.userSettings).where(eq(schema.userSettings.userId, userId));
  });
  return { files: files.length };
}
