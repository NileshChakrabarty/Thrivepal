// Regression for QA-26: with real AI, "my bottle has turned yellow" was filed as a rumour and skipped the
// bottle check. A product issue found by the keyword check must win.
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/ai/client', () => ({
  callAI: vi.fn(async () => ({
    source: 'ai',
    data: { doubtType: 'rumour', details: { symptomKeys: [], rumourKey: null, mentionsRedFlag: false, redFlagKind: 'none', sentiment: 'worried' }, needsCapture: 'none' },
  })),
}));

import { classify } from '@/lib/answers/resolve';
import { getProduct } from '@/content/products';

describe('AI + keyword classification', () => {
  it('a bottle problem keeps the bottle check even when the AI says rumour', async () => {
    const c = await classify('my bottle has turned yellow', getProduct('minoxidil-5'));
    expect(c.doubtType).toBe('product_issue');
    expect(c.needsCapture).toBe('bottle');
    expect(c.rumourKey).toBeUndefined();
  });
  it('otherwise the AI’s reading stands', async () => {
    const c = await classify('I saw a reel saying it stops working after a year', getProduct('minoxidil-5'));
    expect(c.doubtType).toBe('rumour');
  });
});
