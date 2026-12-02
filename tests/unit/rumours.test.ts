// Regression for QA-07: a rumour the card has no answer for still counts as a rumour, so Home can ask
// "What did you read?" instead of answering "Too early to tell".
import { describe, expect, it } from 'vitest';
import { classifyDoubtFallback } from '@/lib/answers/classify';
import { getProduct } from '@/content/products';

describe('unknown rumours', () => {
  it('stay rumours (no key) for a card with rumour answers', () => {
    const c = classifyDoubtFallback('I read on reddit that minoxidil is a scam', getProduct('minoxidil-5'));
    expect(c.doubtType).toBe('rumour');
    expect(c.details.rumourKey).toBeUndefined();
  });
  it('a known rumour still gets its key', () => {
    const card = getProduct('minoxidil-5');
    const c = classifyDoubtFallback(`I read that ${card.rumours[0].claim}`, card);
    expect(c.doubtType).toBe('rumour');
    expect(c.details.rumourKey).toBe(card.rumours[0].key);
  });
});
