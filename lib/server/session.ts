import 'server-only';
import { auth } from './auth';

/** A request that changes data but comes from another website (CSRF): its Origin isn't this site. Browsers always
 *  send Origin on cross-site POST/DELETE; same-site requests and non-browser clients without Origin pass. */
export function crossSite(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try { return new URL(origin).host !== host; } catch { return true; }
}

/** The signed-in user for this request, or null. Every data route calls this — never trust a user id from the
 *  client — so it's also where cross-site writes are refused. */
export async function currentUser(req: Request) {
  if (crossSite(req)) return null;
  const s = await auth.api.getSession({ headers: req.headers }).catch(() => null);
  return s?.user ?? null;
}

export const unauthorized = () => Response.json({ error: 'sign_in_required' }, { status: 401 });
