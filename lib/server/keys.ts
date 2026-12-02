import 'server-only';
// API keys, several per service if you like: GROQ_API_KEY="key1,key2". Each call uses the first key that isn't
// resting; a key that is rate-limited, out of credit or rejected rests for a while and the next key is used.
// Keys never leave the server and are never logged — only a short label ("groq #2") is.
import { aiDisabled } from './env';

export type KeyName = 'GROQ_API_KEY' | 'GOOGLE_AI_API_KEY' | 'OPENROUTER_API_KEY' | 'SARVAM_API_KEY';

export function keysOf(name: KeyName): string[] {
  if (aiDisabled()) return [];
  return [...new Set((process.env[name] ?? '').split(/[\s,]+/).map((k) => k.trim()).filter(Boolean))];
}

const restingUntil = new Map<string, number>();
const id = (name: KeyName, i: number) => `${name}#${i + 1}`;

/** How long a key rests after a failure: rejected or out of credit for an hour, rate-limited for a minute. */
export function restKey(name: KeyName, index: number, status: number | 'timeout') {
  const ms = status === 401 || status === 402 || status === 403 ? 3_600_000 : status === 429 ? 60_000 : 0;
  if (ms) restingUntil.set(id(name, index), Date.now() + ms);
}

/** Keys in the order to try them: rested ones first, resting ones last (still tried if nothing else is left). */
export function keyOrder(name: KeyName): { key: string; index: number }[] {
  const all = keysOf(name).map((key, index) => ({ key, index }));
  const resting = (k: { index: number }) => (restingUntil.get(id(name, k.index)) ?? 0) > Date.now();
  return [...all.filter((k) => !resting(k)), ...all.filter(resting)];
}

/** Statuses that mean "this key, not this request": try the next key. */
export const isKeyProblem = (status: number | 'timeout') => status === 401 || status === 402 || status === 403 || status === 429;

/** Run a call with each key in turn until one works. `run` throws `KeyError` with the HTTP status on failure. */
export async function withKeys<T>(name: KeyName, run: (key: string) => Promise<T>): Promise<T> {
  const order = keyOrder(name);
  if (!order.length) throw new Error('no_key');
  let last: unknown;
  for (const { key, index } of order) {
    try {
      return await run(key);
    } catch (e) {
      last = e;
      const status = e instanceof KeyError ? e.status : undefined;
      if (status === undefined || !isKeyProblem(status)) throw e; // a problem with the request, not the key
      restKey(name, index, status);
      console.warn(`key ${name.replace('_API_KEY', '').toLowerCase()} #${index + 1} resting (${status})`);
    }
  }
  throw last;
}

export class KeyError extends Error {
  constructor(public status: number | 'timeout', label: string) { super(`${label}_${status}`); }
}
