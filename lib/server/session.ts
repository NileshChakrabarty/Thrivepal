import 'server-only';
import { auth } from './auth';

/** The signed-in user for this request, or null. Every data route calls this — never trust a user id from the client. */
export async function currentUser(req: Request) {
  const s = await auth.api.getSession({ headers: req.headers }).catch(() => null);
  return s?.user ?? null;
}

export const unauthorized = () => Response.json({ error: 'sign_in_required' }, { status: 401 });
