import 'server-only';
// Groq Whisper speech-to-text (free tier). Verified Nov 2026: POST /openai/v1/audio/transcriptions,
// multipart { file, model, language, prompt, response_format } → { text }. Language/prompt per setting: lib/voice/whisperParams.ts.
import { KeyError, keysOf, withKeys } from './keys';
import { whisperParams, type SpeechLanguage } from '@/lib/voice/whisperParams';

export const groqSttKey = () => keysOf('GROQ_API_KEY')[0];

export function groqSTT(file: Blob, lang: SpeechLanguage): Promise<string> {
  return withKeys('GROQ_API_KEY', (key) => groqSTTWith(key, file, lang));
}

async function groqSTTWith(key: string, file: Blob, lang: SpeechLanguage): Promise<string> {
  const { language, prompt } = whisperParams(lang);
  const fd = new FormData();
  fd.append('file', file, 'note.wav');
  fd.append('model', process.env.GROQ_STT_MODEL || 'whisper-large-v3');
  fd.append('language', language);
  if (prompt) fd.append('prompt', prompt);
  fd.append('response_format', 'verbose_json'); // per-segment "was this speech?" so silence isn't turned into words
  fd.append('temperature', '0');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}` },
    body: fd,
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new KeyError(r.status, 'groq_stt');
  const j = (await r.json()) as { text?: string; segments?: { text: string; no_speech_prob?: number; avg_logprob?: number }[] };
  return cleanTranscript(j);
}

/** Whisper invents stock phrases on silence or noise ("Thank you.", "Thanks for watching"). Drop segments it
 *  thinks aren't speech, and a transcript that is nothing but such a phrase. */
const FILLER = /^(thank you|thanks|thanks for watching|thank you for watching|you|bye|okay|ok|so|um|uh|hmm|music|applause|subtitles by.*)[.!?]*$/i;
export function cleanTranscript(j: { text?: string; segments?: { text: string; no_speech_prob?: number; avg_logprob?: number }[] }) {
  const text = j.segments?.length
    ? j.segments.filter((s) => !((s.no_speech_prob ?? 0) > 0.6 && (s.avg_logprob ?? 0) < -0.5) && !((s.no_speech_prob ?? 0) > 0.85)).map((s) => s.text).join(' ')
    : j.text ?? '';
  const t = text.replace(/\s+/g, ' ').trim();
  return FILLER.test(t.replace(/[\[\]()*♪]/g, '').trim()) ? '' : t;
}
