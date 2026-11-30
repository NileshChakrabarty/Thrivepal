import 'server-only';
// Simple in-memory token bucket per IP (per instance). Good enough for a demo proxy.
const buckets = new Map<string, { tokens: number; at: number }>();

export function rateLimit(req: Request, { capacity = 20, refillPerSec = 0.5 } = {}): boolean {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  const now = Date.now();
  const b = buckets.get(ip) ?? { tokens: capacity, at: now };
  b.tokens = Math.min(capacity, b.tokens + ((now - b.at) / 1000) * refillPerSec);
  b.at = now;
  if (b.tokens < 1) { buckets.set(ip, b); return false; }
  b.tokens -= 1;
  buckets.set(ip, b);
  if (buckets.size > 5000) buckets.clear();
  return true;
}

export const tooMany = () => Response.json({ error: 'rate_limited' }, { status: 429 });
export const tooLarge = () => Response.json({ error: 'too_large' }, { status: 413 });
export const unavailable = () => Response.json({ error: 'unavailable' }, { status: 503 });
