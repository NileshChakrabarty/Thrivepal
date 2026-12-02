import { connection } from 'next/server';
import { googleConfigured } from '@/lib/server/auth';

// Are the Google sign-in keys accepted by Google? Exchanges a deliberately fake code: Google answers
// "invalid_grant" when the client ID and secret are right, "invalid_client" when they aren't. Returns only that
// result — never the keys. Cached for 10 minutes per instance.
let cache: { at: number; body: Record<string, unknown> } | null = null;

export async function GET() {
  await connection();
  if (!googleConfigured()) return Response.json({ configured: false }, { headers: { 'cache-control': 'no-store' } });
  if (cache && Date.now() - cache.at < 600_000) return Response.json(cache.body, { headers: { 'cache-control': 'no-store' } });
  const id = process.env.GOOGLE_CLIENT_ID!.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET!.trim();
  const base = process.env.BETTER_AUTH_URL?.replace(/\/$/, '') ?? '';
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: 'thrivepal-key-check', client_id: id, client_secret: secret, redirect_uri: `${base}/api/auth/callback/google` }),
  }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { error?: string; error_description?: string } | null;
  const body = {
    configured: true,
    keysAccepted: j?.error === 'invalid_grant',
    googleSaid: j?.error ?? 'no answer',
    detail: j?.error_description ?? null,
    idLooksRight: /\.apps\.googleusercontent\.com$/.test(id),
    hadSpaces: id !== process.env.GOOGLE_CLIENT_ID || secret !== process.env.GOOGLE_CLIENT_SECRET,
    authUrl: base || null,
  };
  cache = { at: Date.now(), body };
  return Response.json(body, { headers: { 'cache-control': 'no-store' } });
}
