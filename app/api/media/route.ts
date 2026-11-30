// Upload a photo or voice note to the private Blob store. The file is stored under the user's own prefix and
// indexed in the media table; it is only ever served back through /api/media/[id] after the owner check.
import { put } from '@vercel/blob';
import { getDb, schema } from '@/lib/server/db';
import { currentUser, unauthorized } from '@/lib/server/session';
import { isSyncedBlobId } from '@/lib/sync/protocol';

const MAX = 4_000_000; // under the 4.5 MB function body limit; photos are ≤ 1024 px JPEG, voice ≤ 30 s

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  if (Number(req.headers.get('content-length') ?? 0) > MAX + 50_000) return Response.json({ error: 'too_large' }, { status: 413 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get('file');
  const id = String(fd?.get('id') ?? '');
  if (!(file instanceof Blob) || !isSyncedBlobId(id)) return Response.json({ error: 'bad_request' }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: 'too_large' }, { status: 413 });
  const type = file.type || 'application/octet-stream';
  if (!/^(image|audio)\//.test(type)) return Response.json({ error: 'unsupported_type' }, { status: 415 });
  const pathname = `users/${user.id}/${id}`;
  await put(pathname, file, { access: 'private', contentType: type, addRandomSuffix: false, allowOverwrite: true });
  await getDb().insert(schema.media).values({ id, userId: user.id, pathname, contentType: type, size: file.size })
    .onConflictDoUpdate({ target: [schema.media.userId, schema.media.id], set: { pathname, contentType: type, size: file.size } });
  return Response.json({ id }, { status: 201 });
}
