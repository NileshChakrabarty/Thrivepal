import { z } from 'zod';
import { sarvamKey, sarvamTTS } from '@/lib/server/sarvam';
import { rateLimit, tooLarge, tooMany, unavailable } from '@/lib/server/ratelimit';
import { currentUser, unauthorized } from '@/lib/server/session';

const Body = z.object({ text: z.string().min(1).max(1200), language_code: z.enum(['hi-IN', 'en-IN']).default('en-IN') });

export async function POST(req: Request) {
  if (!sarvamKey()) return unavailable();
  if (!(await currentUser(req))) return unauthorized();
  if (!rateLimit(req)) return tooMany();
  if (Number(req.headers.get('content-length') ?? 0) > 8_000) return tooLarge();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'bad_request' }, { status: 400 });
  try {
    const audio = await sarvamTTS(parsed.data.text, parsed.data.language_code);
    return new Response(audio as BodyInit, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
  } catch (e) {
    console.warn('tts failed:', (e as Error).message);
    return Response.json({ error: 'tts_failed' }, { status: 502 });
  }
}
