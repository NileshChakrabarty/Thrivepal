import { sarvamKey, sarvamSTT } from '@/lib/server/sarvam';
import { rateLimit, tooLarge, tooMany, unavailable } from '@/lib/server/ratelimit';

// Stateless proxy: audio is forwarded to Sarvam and never stored or logged.
const MAX_BYTES = 1_200_000; // ≈ 30 s of 16 kHz mono WAV

export async function POST(req: Request) {
  if (!sarvamKey()) return unavailable();
  if (!rateLimit(req)) return tooMany();
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES + 10_000) return tooLarge();
  try {
    const fd = await req.formData();
    const file = fd.get('file');
    if (!(file instanceof Blob) || file.size === 0) return Response.json({ error: 'no_file' }, { status: 400 });
    if (file.size > MAX_BYTES) return tooLarge();
    const lang = fd.get('language') === 'en' ? 'en-IN' : 'hi-IN';
    const transcript = await sarvamSTT(file, lang);
    return Response.json({ transcript }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.warn('stt failed:', (e as Error).message);
    return Response.json({ error: 'stt_failed' }, { status: 502 });
  }
}
