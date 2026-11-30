import 'server-only';
// Groq (OpenAI-compatible chat completions). Structured output (JSON schema from Zod) for every call,
// re-validated with Zod; one retry with the validation error; fallback model on overload/timeout.
// Models confirmed with GET /openai/v1/models (Nov 2026). qwen/qwen3.8-27b is the only model on the
// account that accepts images, so it is the primary; text-only calls may fall back to openai/gpt-oss-20b.
import { z } from 'zod';
import { aiDisabled } from './env';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
export const llmKey = () => (aiDisabled() ? undefined : process.env.GROQ_API_KEY || undefined);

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

async function complete(model: string, system: string, parts: Part[], schema: object, temperature: number, ms: number) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { authorization: `Bearer ${llmKey()}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(ms),
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: toContent(parts) },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'thrivepal', schema, strict: false } },
      ...(model.startsWith('qwen/') ? { reasoning_format: 'hidden', reasoning_effort: 'none' } : { reasoning_effort: 'low' }),
    }),
  });
  if (!res.ok) throw new Error(`groq_${res.status}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content ?? '';
}

export async function generateJSON<T>(opts: {
  schema: z.ZodType<T>;
  parts: Part[];
  system?: string;
  temperature: number;
  budgetMs?: number;
}): Promise<T> {
  const hasImage = opts.parts.some((p) => 'image' in p);
  const primary = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
  const fallback = hasImage ? primary : process.env.GROQ_FALLBACK_MODEL || 'openai/gpt-oss-20b';
  const models = primary === fallback ? [primary] : [primary, fallback];
  const budget = opts.budgetMs ?? 8000;
  const deadline = Date.now() + budget;
  const jsonSchema = z.toJSONSchema(opts.schema as z.ZodType);
  delete (jsonSchema as Record<string, unknown>).$schema;
  const system = SYSTEM_BASE + (opts.system ? '\n' + opts.system : '');
  let lastErr: unknown;

  for (let mi = 0; mi < models.length; mi++) {
    let parts = opts.parts;
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 600) throw lastErr ?? new Error('budget_exhausted');
      // give the primary model at most ~55% of the budget so the fallback still has time
      const slice = mi === 0 && models.length > 1 && attempt === 0 ? Math.min(remaining, budget * 0.55) : remaining;
      try {
        const text = await complete(models[mi], system, parts, jsonSchema, opts.temperature, slice);
        let json: unknown;
        try { json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { json = undefined; }
        const parsed = opts.schema.safeParse(json);
        if (parsed.success) return parsed.data;
        lastErr = new Error('validation');
        parts = [...opts.parts, { text: `Your previous answer failed validation: ${parsed.error?.message ?? 'invalid JSON'}. Return corrected JSON only.` }];
      } catch (e) {
        lastErr = e;
        break; // overload / timeout / 4xx → next model
      }
    }
  }
  throw lastErr ?? new Error('llm_failed');
}
