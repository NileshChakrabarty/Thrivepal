import 'server-only';
// One JSON-generation call, many free providers. Each job has an ordered chain of provider/model routes;
// a route that is rate-limited, overloaded or broken is skipped ("cooled down") for a while so the next
// request goes straight to one that works. Every provider speaks the OpenAI chat-completions format, every
// answer is re-validated with Zod, and the rules — not the model — decide what the user is told.
// Models confirmed against each provider's live model list and a vision+JSON probe (Nov 2026).
import { z } from 'zod';
import { aiDisabled } from './env';
import { KeyError, keysOf, withKeys, type KeyName } from './keys';

type ProviderId = 'gemini' | 'groq' | 'openrouter';

const PROVIDERS: Record<ProviderId, { url: string; keyName: KeyName; extra: (model: string) => object }> = {
  gemini: {
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    keyName: 'GOOGLE_AI_API_KEY',
    extra: () => ({ reasoning_effort: 'low' }),
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keyName: 'GROQ_API_KEY',
    extra: (m) => (m.startsWith('qwen/') ? { reasoning_format: 'hidden', reasoning_effort: 'none' } : { reasoning_effort: 'low' }),
  },
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keyName: 'OPENROUTER_API_KEY',
    extra: () => ({}),
  },
};

type Route = { provider: ProviderId; model: string };
const r = (provider: ProviderId, model: string): Route => ({ provider, model });

/** Photos: Gemini's lite models are fast and generous on the free tier; Groq and OpenRouter catch the overflow. */
const VISION: Route[] = [
  r('gemini', 'gemini-3.5-flash-lite'),
  r('gemini', 'gemini-3.1-flash-lite'),
  r('groq', 'qwen/qwen3.8-27b'),
  r('openrouter', 'nvidia/nemotron-3.5-super-vl:free'),
  r('openrouter', 'particle-ai/particle-1:free'),
];
/** Wording only: Groq is fastest; Gemini and OpenRouter take over when it is busy. */
const TEXT: Route[] = [
  r('groq', 'qwen/qwen3.8-27b'),
  r('gemini', 'gemini-3.5-flash-lite'),
  r('groq', 'openai/gpt-oss-20b'),
  r('gemini', 'gemini-3.1-flash-lite'),
  r('openrouter', 'nvidia/nemotron-3.5-super-vl:free'),
];

const available = (route: Route) => keysOf(PROVIDERS[route.provider].keyName).length > 0;
export const llmKey = () => (aiDisabled() ? undefined : [...VISION, ...TEXT].some(available) ? 'configured' : undefined);

// Skip a route after it fails, for longer when the failure is unlikely to clear soon.
const cooldownUntil = new Map<string, number>();
const routeId = (x: Route) => `${x.provider}:${x.model}`;
function coolDown(x: Route, status: number | 'timeout') {
  const ms = status === 401 || status === 403 ? 3_600_000 : status === 400 || status === 404 ? 600_000 : status === 429 ? 60_000 : 30_000;
  cooldownUntil.set(routeId(x), Date.now() + ms);
}
const cooling = (x: Route) => (cooldownUntil.get(routeId(x)) ?? 0) > Date.now();

export type Part = { text: string } | { image: string };
export const img = (data: string): Part => ({ image: data });

const SYSTEM_BASE =
  'You are part of Thrivepal, a calm companion for men on Man Matters treatments (hair, beard, energy, dandruff). ' +
  'Never diagnose. Never promise results. Never output hair counts or Norwood stages for scalp photos. ' +
  'If unsure, say so through the confidence field. Answer only with JSON matching the schema.';

type Content = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };

function toContent(parts: Part[]): string | Content[] {
  if (parts.every((p) => 'text' in p)) return parts.map((p) => (p as { text: string }).text).join('\n');
  return parts.map((p) =>
    'image' in p ? { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${p.image}` } } : { type: 'text', text: p.text },
  );
}

class RouteError extends Error {
  constructor(public status: number | 'timeout') { super(`llm_${status}`); }
}

async function complete(route: Route, system: string, parts: Part[], schema: object, temperature: number, ms: number) {
  const p = PROVIDERS[route.provider];
  const until = Date.now() + ms;
  // Every key of this provider in turn: a rate-limited or out-of-credit key hands over to the next one.
  try {
    return await withKeys(p.keyName, (key) => completeWith(key, route, system, parts, schema, temperature, Math.max(1500, until - Date.now())));
  } catch (e) {
    throw e instanceof KeyError ? new RouteError(e.status) : e;
  }
}

async function completeWith(key: string, route: Route, system: string, parts: Part[], schema: object, temperature: number, ms: number) {
  const p = PROVIDERS[route.provider];
  let res: Response;
  try {
    res = await fetch(p.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(ms),
      body: JSON.stringify({
        model: route.model,
        temperature,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: toContent(parts) },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'thrivepal', schema, strict: false } },
        ...p.extra(route.model),
      }),
    });
  } catch {
    throw new KeyError('timeout', 'llm');
  }
  if (!res.ok) throw new KeyError(res.status, 'llm');
  const j = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content ?? '';
}

export async function generateJSON<T>(opts: {
  schema: z.ZodType<T>;
  parts: Part[];
  system?: string;
  temperature: number;
  budgetMs?: number;
}): Promise<T> {
  const chain = (opts.parts.some((p) => 'image' in p) ? VISION : TEXT).filter(available);

  // Routes that are cooling down go last, not away: if everything is cooling, still try them in order.
  const order = [...chain.filter((x) => !cooling(x)), ...chain.filter(cooling)];
  const hasImage = opts.parts.some((p) => 'image' in p);
  const budget = opts.budgetMs ?? (hasImage ? 10_000 : 8000);
  const deadline = Date.now() + budget;
  const jsonSchema = z.toJSONSchema(opts.schema as z.ZodType);
  delete (jsonSchema as Record<string, unknown>).$schema;
  const system = SYSTEM_BASE + (opts.system ? '\n' + opts.system : '');
  let busy = 0;
  let lastErr: unknown;

  for (let i = 0; i < order.length; i++) {
    const route = order[i];
    let parts = opts.parts;
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 700) throw busy > 0 ? new Error('llm_busy') : lastErr ?? new Error('budget_exhausted');
      // One route may use at most ~40% of the budget, so a slow provider still leaves time for the next two.
      const slice = i < order.length - 1 && attempt === 0 ? Math.min(remaining, Math.max(3000, budget * 0.4)) : remaining;
      const t0 = Date.now();
      try {
        const text = await complete(route, system, parts, jsonSchema, opts.temperature, slice);
        let json: unknown;
        try { json = JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch { json = undefined; }
        const parsed = opts.schema.safeParse(json);
        if (parsed.success) {
          console.info(`llm ok ${routeId(route)} ${Date.now() - t0}ms`);
          return parsed.data;
        }
        lastErr = new Error('validation');
        parts = [...opts.parts, { text: `Your previous answer failed validation: ${parsed.error?.message ?? 'invalid JSON'}. Return corrected JSON only.` }];
      } catch (e) {
        lastErr = e;
        if (e instanceof RouteError) {
          coolDown(route, e.status);
          if (e.status === 429 || e.status === 503 || e.status === 'timeout') busy++;
          console.warn(`llm skip ${routeId(route)} ${e.status} ${Date.now() - t0}ms`);
        }
        break; // next route
      }
    }
  }
  throw busy > 0 ? new Error('llm_busy') : lastErr ?? new Error('llm_failed');
}
