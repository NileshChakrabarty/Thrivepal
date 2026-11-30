// "Delete everything": removes this user's records and files from the server. The account itself stays
// (deleting the account is Better Auth's /api/auth/delete-user, which also calls deleteUserData).
import { currentUser, unauthorized } from '@/lib/server/session';
import { deleteUserData } from '@/lib/server/userData';

export async function DELETE(req: Request) {
  const user = await currentUser(req);
  if (!user) return unauthorized();
  const r = await deleteUserData(user.id, { includeSettings: true });
  return Response.json({ deleted: true, files: r.files }, { headers: { 'cache-control': 'no-store' } });
}
