import 'server-only';
// Groq Whisper speech-to-text (free tier). Verified Nov 2026: POST /openai/v1/audio/transcriptions,
// multipart { file, model, language, prompt, response_format } → { text }. Language/prompt per setting: lib/voice/whisperParams.ts.
import { aiDisabled } from './env';
import { whisperParams, type SpeechLanguage } from '@/lib/voice/whisperParams';

export const groqSttKey = () => (aiDisabled() ? undefined : process.env.GROQ_API_KEY || undefined);

export async function groqSTT(file: Blob, lang: SpeechLanguage): Promise<string> {
  const { language, prompt } = whisperParams(lang);
  const fd = new FormData();
  fd.append('file', file, 'note.wav');
  fd.append('model', process.env.GROQ_STT_MODEL || 'whisper-large-v3');
  fd.append('language', language);
  if (prompt) fd.append('prompt', prompt);
  fd.append('response_format', 'json');
  fd.append('temperature', '0');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { authorization: `Bearer ${groqSttKey()}` },
    body: fd,
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`groq_stt_${r.status}`);
  return ((await r.json()) as { text?: string }).text ?? '';
}
