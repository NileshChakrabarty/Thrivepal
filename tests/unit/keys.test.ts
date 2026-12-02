import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const { keysOf, withKeys, KeyError } = await import('@/lib/server/keys');

describe('several keys per service', () => {
  beforeEach(() => { process.env.GROQ_API_KEY = 'aaa, bbb\nccc,aaa'; delete process.env.THRIVEPAL_DISABLE_AI; });
  it('reads comma- or line-separated keys, without duplicates', () => {
    expect(keysOf('GROQ_API_KEY')).toEqual(['aaa', 'bbb', 'ccc']);
  });
  it('moves to the next key when one is rate-limited or out of credit, and rests it', async () => {
    const seen: string[] = [];
    const out = await withKeys('GROQ_API_KEY', async (k) => { seen.push(k); if (k !== 'ccc') throw new KeyError(k === 'aaa' ? 429 : 402, 't'); return k; });
    expect(out).toBe('ccc');
    expect(seen).toEqual(['aaa', 'bbb', 'ccc']);
    // Next call starts with the key that worked; the resting ones are tried last.
    const next: string[] = [];
    await withKeys('GROQ_API_KEY', async (k) => { next.push(k); return k; });
    expect(next[0]).toBe('ccc');
  });
  it('does not burn through keys for a bad request', async () => {
    process.env.GROQ_API_KEY = 'x1,x2';
    const seen: string[] = [];
    await expect(withKeys('GROQ_API_KEY', async (k) => { seen.push(k); throw new KeyError(400, 't'); })).rejects.toThrow();
    expect(seen).toEqual(['x1']);
  });
  it('has no keys when AI is switched off', () => {
    process.env.THRIVEPAL_DISABLE_AI = '1';
    expect(keysOf('GROQ_API_KEY')).toEqual([]);
  });
});
