import 'server-only';
// Sarvam AI — verified against https://docs.sarvam.ai/api-reference (Nov 2026):
//   POST https://api.sarvam.ai/speech-to-text  (multipart: file, model, mode, language_code)
//   POST https://api.sarvam.ai/text-to-speech  (JSON: text, language_code, model, speaker, pace, enable_preprocessing, output_audio_codec) → { audios: [base64] }
//   Auth header: api-subscription-key
import { KeyError, keysOf, withKeys } from './keys';

const BASE = 'https://api.sarvam.ai';
export const sarvamKey = () => keysOf('SARVAM_API_KEY')[0];

export function sarvamSTT(file: Blob, languageCode: 'hi-IN' | 'en-IN'): Promise<string> {
  return withKeys('SARVAM_API_KEY', (key) => sarvamSTTWith(key, file, languageCode));
}
async function sarvamSTTWith(key: string, file: Blob, languageCode: 'hi-IN' | 'en-IN'): Promise<string> {
  const fd = new FormData();
  fd.append('file', file, 'note.wav');
  fd.append('model', process.env.SARVAM_STT_MODEL || 'saaras:v3');
  fd.append('mode', 'codemix'); // English words stay English inside Hindi speech
  fd.append('language_code', languageCode);
  const r = await fetch(`${BASE}/speech-to-text`, { method: 'POST', headers: { 'api-subscription-key': key }, body: fd, signal: AbortSignal.timeout(14_000) });
  if (!r.ok) throw new KeyError(r.status, 'sarvam_stt');
  const j = (await r.json()) as { transcript?: string };
  return j.transcript ?? '';
}

export function sarvamTTS(text: string, languageCode: 'hi-IN' | 'en-IN'): Promise<Uint8Array> {
  return withKeys('SARVAM_API_KEY', (key) => sarvamTTSWith(key, text, languageCode));
}
async function sarvamTTSWith(key: string, text: string, languageCode: 'hi-IN' | 'en-IN'): Promise<Uint8Array> {
  const model = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
  const body: Record<string, unknown> = {
    text,
    language_code: languageCode,
    model,
    pace: 0.95,
    enable_preprocessing: true, // numbers, ₹, weeks
    output_audio_codec: 'mp3',
  };
  const speaker = process.env.SARVAM_TTS_SPEAKER || (model === 'bulbul:v3' ? 'rahul' : undefined);
  if (speaker) body.speaker = speaker;
  const r = await fetch(`${BASE}/text-to-speech`, {
    method: 'POST',
    headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
  if (!r.ok) throw new KeyError(r.status, 'sarvam_tts');
  const j = (await r.json()) as { audios?: string[] };
  if (!j.audios?.length) throw new Error('sarvam_tts_empty');
  return Uint8Array.from(Buffer.from(j.audios.join(''), 'base64'));
}
