// One-tap doubt chips (PRD §7.4). Kept dependency-free so pages can import it cheaply.
import type { DoubtType } from './types';

export const CHIP_TYPES: { label: string; type: DoubtType; text: string }[] = [
  { label: 'hair fall increased', type: 'shedding_increase', text: 'Hair fall increased' },
  { label: 'nothing’s changing', type: 'no_change', text: 'Nothing’s changing' },
  { label: 'sticky / dry / itchy', type: 'side_effect', text: 'It feels sticky, dry or itchy' },
  { label: 'is it worth it?', type: 'worth_it', text: 'Is this worth it?' },
  { label: 'the bottle looks different', type: 'product_issue', text: 'Something about the bottle' },
  { label: 'read something online', type: 'rumour', text: 'I read something online' },
];
