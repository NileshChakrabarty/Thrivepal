import 'server-only';
import { z } from 'zod';
import { geminiKey } from './gemini';
import { rateLimit, tooLarge, tooMany, unavailable } from './ratelimit';

/** Common wrapper: key check, rate limit, size limit, input validation, no body logging. */
export function aiRoute<I, O>(input: z.ZodType<I>, handler: (body: I) => Promise<O>, maxBytes = 3_000_000) {
  return async (req: Request) => {
    if (!geminiKey()) return unavailable();
    if (!rateLimit(req)) return tooMany();
    if (Number(req.headers.get('content-length') ?? 0) > maxBytes) return tooLarge();
    const parsed = input.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: 'bad_request' }, { status: 400 });
    try {
      const out = await handler(parsed.data);
      return Response.json(out, { headers: { 'cache-control': 'no-store' } });
    } catch (e) {
      console.warn('ai route failed:', (e as Error).name, (e as Error).message?.slice(0, 120));
      return Response.json({ error: 'ai_failed' }, { status: 502 });
    }
  };
}

export const b64 = z.string().min(100).max(1_800_000);
