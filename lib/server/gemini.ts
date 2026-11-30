import 'server-only';
// Google Gemini via @google/genai. Structured output (JSON schema from Zod) for every call,
// re-validated with Zod; one retry with the validation error; fallback model on overload/timeout.
// Model names confirmed with models.list (Nov 2026): gemini-flash-latest, gemini-flash-lite-latest.
import { GoogleGenAI, ThinkingLevel, type Part } from '@google/genai';
import { z } from 'zod';
import { aiDisabled } from './env';

let client: GoogleGenAI | null = null;
export const geminiKey = () => (aiDisabled() ? undefined : process.env.GEMINI_API_KEY || undefined);

function ai() {
  if (!client) client = new GoogleGenAI({ apiKey: geminiKey()! });
  return client;
}

export const img = (data: string): Part => ({ inlineData: { mimeType: 'image/jpeg', data } });

const SYSTEM_BASE =
  'You are part of Thrivepal, a calm companion for men on Man Matters treatments (hair, beard, energy, dandruff). ' +
  'Never diagnose. Never promise results. Never output hair counts or Norwood stages for scalp photos. ' +
  'If unsure, say so through the confidence field. Answer only with JSON matching the schema.';

export async function generateJSON<T>(opts: {
  schema: z.ZodType<T>;
  parts: Part[];
  system?: string;
  temperature: number;
  budgetMs?: number;
}): Promise<T> {
  const primary = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const fallback = process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest';
  const models = primary === fallback ? [primary] : [primary, fallback];
  const deadline = Date.now() + (opts.budgetMs ?? 8000);
  const jsonSchema = z.toJSONSchema(opts.schema as z.ZodType);
  delete (jsonSchema as Record<string, unknown>).$schema;
  let lastErr: unknown;

  for (let mi = 0; mi < models.length; mi++) {
    const model = models[mi];
    let parts = opts.parts;
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 600) throw lastErr ?? new Error('budget_exhausted');
      // give the primary model at most ~55% of the budget so the fallback still has time
      const slice = mi === 0 && models.length > 1 && attempt === 0 ? Math.min(remaining, (opts.budgetMs ?? 8000) * 0.55) : remaining;
      try {
        const res = await ai().models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction: SYSTEM_BASE + (opts.system ? '\n' + opts.system : ''),
            temperature: opts.temperature,
            responseMimeType: 'application/json',
            responseJsonSchema: jsonSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(slice),
          },
        });
        const text = res.text ?? '';
        let json: unknown;
        try { json = JSON.parse(text); } catch { json = undefined; }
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
  throw lastErr ?? new Error('gemini_failed');
}
