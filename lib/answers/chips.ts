// One-tap chips. Kept dependency-free so pages can import it cheaply.
import type { Category, DoubtType, ProductCard } from '@/lib/types';

export interface Chip { label: string; type: DoubtType | 'something_else'; text: string }

/** Kept for the classifier tests and the chip deep links (?chip=…). */
export const CHIP_TYPES: { label: string; type: DoubtType; text: string }[] = [
  { label: 'More hair fall', type: 'shedding_increase', text: 'More hair fall' },
  { label: 'No change yet', type: 'no_change', text: 'No change yet' },
  { label: 'Sticky, dry or itchy', type: 'side_effect', text: 'It feels sticky, dry or itchy' },
  { label: 'Is it worth the money?', type: 'worth_it', text: 'Is it worth the money?' },
  { label: 'The bottle looks different', type: 'product_issue', text: 'Something about the bottle' },
  { label: 'I read something online', type: 'rumour', text: 'I read something online' },
];

/** Home: "How's it going?" chips, by product. */
export function homeChips(card: Pick<ProductCard, 'category' | 'sideEffectChip'>): Chip[] {
  const chips: Chip[] = [];
  // Scalp shedding is a hair worry; a beard doesn't "fall" the same way.
  if (card.category === 'hair') chips.push({ label: 'More hair fall', type: 'shedding_increase', text: 'More hair fall' });
  chips.push({ label: card.category === 'dandruff' ? 'Still flaky' : 'No change yet', type: 'no_change', text: card.category === 'dandruff' ? 'Still flaky' : 'No change yet' });
  const se = card.sideEffectChip ?? 'Side effects';
  chips.push({ label: se, type: 'side_effect', text: se });
  chips.push({ label: 'Is it worth the money?', type: 'worth_it', text: 'Is it worth the money?' });
  chips.push({ label: 'Something else', type: 'something_else', text: '' });
  return chips;
}

/** The less common worries, offered quietly under the main chips so nobody has to type them. */
export function moreChips(): Chip[] {
  return [
    { label: 'I read something online', type: 'rumour', text: 'I read something online' },
    { label: 'It looks or smells different', type: 'product_issue', text: 'Something about the product looks or smells different' },
  ];
}

/** Setup: "What's bothering you most right now?" chips, by category. */
export const STARTING_CHIPS: Record<Category, string[]> = {
  hair: ['Hair fall', 'Thinning on top', 'Receding hairline', 'Avoiding photos'],
  beard: ['Patchy beard', 'Gaps on my cheeks', 'Slow growth'],
  energy: ['Tired by afternoon', 'No energy for the gym', 'Poor sleep', 'Low mood'],
  dandruff: ['Flakes on my clothes', 'Itchy scalp', 'Red, irritated scalp'],
};
