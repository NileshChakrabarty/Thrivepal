// QA pass: every rule's boundary weeks, for every product card (first/last week of each normal window,
// the week either side, and exactly judgeAtWeek).
import { describe, expect, it } from 'vitest';
import { decideVerdict } from '@/lib/answers/verdict';
import { PRODUCTS } from '@/content/products';

describe.each(PRODUCTS.map((c) => [c.id, c] as const))('%s boundaries', (_id, card) => {
  const shed = card.commonEffects.find((e) => e.key === 'shedding');
  if (shed?.normalWindow) {
    const [from, to] = shed.normalWindow;
    it(`R3 inside the shedding window: weeks ${from} and ${to}`, () => {
      for (const week of [from, to]) expect(decideVerdict({ week, card, doubtType: 'shedding_increase' }).ruleId).toBe('R3_shedding_in_window');
    });
    it(`R5 just outside the window: weeks ${from - 1} and ${to + 1}`, () => {
      for (const week of [from - 1, to + 1].filter((w) => w >= 0)) expect(decideVerdict({ week, card, doubtType: 'shedding_increase', comparison: { result: 'about_same', confidence: 'high' } }).ruleId).toBe('R5_shedding_outside_window');
    });
    it('R4 outside the window needs more scalp showing than day one, at least fairly sure', () => {
      expect(decideVerdict({ week: to + 1, card, doubtType: 'shedding_increase', comparison: { result: 'more_visible_scalp', confidence: 'low' } }).ruleId).toBe('R5_shedding_outside_window');
      expect(decideVerdict({ week: to + 1, card, doubtType: 'shedding_increase', comparison: { result: 'more_visible_scalp', confidence: 'medium' } }).ruleId).toBe('R4_shedding_spike');
    });
  }
  it(`R6 at week ${card.judgeAtWeek - 1}, R7/R8 from exactly judgeAtWeek ${card.judgeAtWeek}`, () => {
    expect(decideVerdict({ week: card.judgeAtWeek - 1, card, doubtType: 'no_change' }).ruleId).toBe('R6_no_change_early');
    expect(decideVerdict({ week: card.judgeAtWeek, card, doubtType: 'no_change', comparison: { result: 'about_same', confidence: 'medium' } }).ruleId).toBe('R7_no_change_honest');
    expect(decideVerdict({ week: card.judgeAtWeek, card, doubtType: 'no_change', comparison: { result: 'less_visible_scalp', confidence: 'medium' } }).ruleId).toBe('R8_no_change_improving');
  });
  it('R10 at judgeAtWeek − 1 is too early; at judgeAtWeek it follows the evidence', () => {
    expect(decideVerdict({ week: card.judgeAtWeek - 1, card, doubtType: 'worth_it' }).verdict).toBe('too_early');
    expect(decideVerdict({ week: card.judgeAtWeek, card, doubtType: 'worth_it', worth: { improved: true } }).verdict).toBe('on_track');
  });
  it('R0 beats every other rule', () => {
    for (const doubtType of ['shedding_increase', 'no_change', 'side_effect', 'worth_it', 'product_issue', 'rumour', 'other'] as const)
      expect(decideVerdict({ week: 3, card, doubtType, redFlag: 'medical' }).ruleId).toBe('R0_red_flag');
  });
  it('R1/R2 bottle: dark or expired → don’t use; otherwise fine', () => {
    expect(decideVerdict({ week: 3, card, doubtType: 'product_issue', product: { expired: false, colour: 'dark' } }).ruleId).toBe('R1_product_unsafe');
    expect(decideVerdict({ week: 3, card, doubtType: 'product_issue', product: { expired: true, colour: 'clear' } }).ruleId).toBe('R1_product_unsafe');
    expect(decideVerdict({ week: 3, card, doubtType: 'product_issue', product: { expired: false, colour: 'light_yellow' } }).ruleId).toBe('R2_product_ok');
  });
  it('R11 for each known rumour, R12 for anything else', () => {
    for (const r of card.rumours) expect(decideVerdict({ week: 3, card, doubtType: 'rumour', rumourKey: r.key }).ruleId).toBe('R11_rumour');
    expect(decideVerdict({ week: 3, card, doubtType: 'other' }).ruleId).toBe('R12_default');
  });
});
