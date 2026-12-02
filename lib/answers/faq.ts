// Information questions ("Can I apply it on wet hair?") are answered only from the product's own guide.
// This is the on-device match, used when the AI is unavailable; the AI route uses the same guide as its only source.
import type { FaqItem, ProductCard } from '@/lib/types';

// Words that appear in almost any question: on their own they're not evidence of what he's asking.
const GENERIC = new Set(['use', 'apply', 'put', 'with', 'take', 'together', 'when', 'how', 'how much', 'along with', 'combine', 'other product', 'eat', 'dose', 'tablet', 'pill', 'days', 'often', 'how often']);

export function matchFaq(question: string, card: ProductCard): FaqItem | null {
  const q = question.toLowerCase();
  let best: { item: FaqItem; score: number } | null = null;
  for (const item of card.faq ?? []) {
    let score = 0;
    for (const k of item.keywords) {
      if (!new RegExp(`\\b${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(q)) continue;
      score += GENERIC.has(k.toLowerCase()) ? 1 : 3;
    }
    if (!best || score > best.score) best = { item, score };
  }
  // At least one specific keyword (3), so a generic "can I use it…" about something unrelated isn't answered.
  return best && best.score >= 3 ? best.item : null;
}
