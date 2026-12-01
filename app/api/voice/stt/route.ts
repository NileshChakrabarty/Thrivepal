import { sarvamKey, sarvamSTT } from '@/lib/server/sarvam';
import { groqSTT, groqSttKey } from '@/lib/server/whisper';
import { rateLimit, tooLarge, tooMany, unavailable } from '@/lib/server/ratelimit';
import { currentUser, unauthorized } from '@/lib/server/session';
import { toSpeechLanguage } from '@/lib/voice/whisperParams';
import { toHinglish } from '@/lib/server/romanize';

// Stateless proxy: audio is forwarded for transcription and never stored or logged.
// Groq Whisper (free) first, then Sarvam when it has credits.
const MAX_BYTES = 1_200_000; // ≈ 30 s of 16 kHz mono WAV

export async function POST(req: Request) {
  if (!groqSttKey() && !sarvamKey()) return unavailable();
  if (!(await currentUser(req))) return unauthorized();
  if (!rateLimit(req)) return tooMany();
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES + 10_000) return tooLarge();
  const fd = await req.formData().catch(() => null);
  const file = fd?.get('file');
  if (!(file instanceof Blob) || file.size === 0) return Response.json({ error: 'no_file' }, { status: 400 });
  if (file.size > MAX_BYTES) return tooLarge();
  const lang = toSpeechLanguage(fd?.get('language'));
  const hindi = lang !== 'en';

  const attempts: [string, () => Promise<string>][] = [];
  if (groqSttKey()) attempts.push(['groq', () => groqSTT(file, lang)]);
  if (sarvamKey()) attempts.push(['sarvam', () => sarvamSTT(file, hindi ? 'hi-IN' : 'en-IN')]);
  for (const [name, run] of attempts) {
    try {
      // He reads Hinglish, not Hindi script: whatever the model heard comes back in English letters.
      const transcript = await toHinglish((await run()).trim());
      return Response.json({ transcript }, { headers: { 'cache-control': 'no-store' } });
    } catch (e) {
      console.warn(`stt ${name} failed:`, (e as Error).message);
    }
  }
  return Response.json({ error: 'stt_failed' }, { status: 502 });
}
