// Stream a private photo or voice note — only to the user who owns it.
import { del, get } from '@vercel/blob';
import { and, eq } from 'drizzle-orm';
import { getDb, schema } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';

async function owned(req: Request, id: string) {
  const user = await currentUser(req);
  if (!user) return { user: null, row: null };
  const [row] = await getDb().select().from(schema.media).where(and(eq(schema.media.userId, user.id), eq(schema.media.id, id)));
  return { user, row: row ?? null };
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { user, row } = await owned(req, id);
  if (!user) return unauthorized();
  if (!row) return new Response('Not found', { status: 404 });
  const file = await get(row.pathname, { access: 'private' });
  if (!file || file.statusCode !== 200 || !file.stream) return new Response('Not found', { status: 404 });
  return new Response(file.stream, { headers: { 'content-type': row.contentType, 'cache-control': 'private, max-age=86400' } });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { user, row } = await owned(req, id);
  if (!user) return unauthorized();
  if (row) {
    await del(row.pathname);
    await getDb().delete(schema.media).where(and(eq(schema.media.userId, user.id), eq(schema.media.id, id)));
  }
  return new Response(null, { status: 204 });
}
