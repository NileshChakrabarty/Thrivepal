import 'server-only';
// Is each API key working? One tiny call per key (a few tokens; one short word of speech for Sarvam).
// Reports a state per key — never the key itself.
import { keysOf, type KeyName } from './keys';

export type KeyState = 'working' | 'rate_limited' | 'out_of_credit' | 'invalid' | 'unreachable' | `error_${number}`;
export interface KeyReport { key: number; state: KeyState; detail?: string }

const stateOf = (status: number): KeyState =>
  status < 300 ? 'working' : status === 429 ? 'rate_limited' : status === 402 ? 'out_of_credit' : status === 401 || status === 403 ? 'invalid' : `error_${status}`;

const T = () => AbortSignal.timeout(12_000);
const chat = (url: string, key: string, model: string, extra: object = {}) =>
  fetch(url, { method: 'POST', signal: T(), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with: ok' }], max_tokens: 16, ...extra }) });

const CHECKS: Record<KeyName, (key: string) => Promise<{ status: number; detail?: string }>> = {
  GROQ_API_KEY: async (key) => {
    const r = await chat('https://api.groq.com/openai/v1/chat/completions', key, 'openai/gpt-oss-20b', { reasoning_effort: 'low', max_tokens: 64 });
    const left = r.headers.get('x-ratelimit-remaining-requests');
    return { status: r.status, detail: left ? `${left} requests left today` : undefined };
  },
  GOOGLE_AI_API_KEY: async (key) => {
    const r = await chat('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key, 'gemini-3.5-flash-lite', { max_tokens: 64 });
    return { status: r.status === 400 ? 401 : r.status }; // Gemini answers 400 to a bad key
  },
  OPENROUTER_API_KEY: async (key) => {
    const r = await fetch('https://openrouter.ai/api/v1/key', { signal: T(), headers: { authorization: `Bearer ${key}` } });
    const j = (await r.json().catch(() => ({}))) as { data?: { is_free_tier?: boolean; limit_remaining?: number | null; usage?: number } };
    const d = j.data;
    return { status: r.status, detail: d ? (d.is_free_tier ? 'free tier (no credits bought)' : `credits bought${d.limit_remaining != null ? `, ${d.limit_remaining} left` : ''}`) : undefined };
  },
  SARVAM_API_KEY: async (key) => {
    const r = await fetch('https://api.sarvam.ai/text-to-speech', { method: 'POST', signal: T(), headers: { 'api-subscription-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'ok', language_code: 'en-IN', model: process.env.SARVAM_TTS_MODEL || 'bulbul:v3', speaker: process.env.SARVAM_TTS_SPEAKER || 'rahul' }) });
    return { status: r.status };
  },
};

export async function checkKeys(): Promise<Record<string, KeyReport[]>> {
  const out: Record<string, KeyReport[]> = {};
  await Promise.all((Object.keys(CHECKS) as KeyName[]).map(async (name) => {
    out[name.replace('_API_KEY', '').toLowerCase()] = await Promise.all(keysOf(name).map(async (k, i) => {
      try {
        const { status, detail } = await CHECKS[name](k);
        return { key: i + 1, state: stateOf(status), ...(detail ? { detail } : {}) };
      } catch {
        return { key: i + 1, state: 'unreachable' as const };
      }
    }));
  }));
  return out;
}
