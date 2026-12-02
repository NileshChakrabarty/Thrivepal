import { describe, expect, it } from 'vitest';
import { decideVerdict, median, nextCheckWeek } from '@/lib/answers/verdict';
import { getProduct } from '@/content/products';

const minox = getProduct('minoxidil-5');
const booster = getProduct('t-booster');

describe('verdict engine R0–R12', () => {
  it('R0: red flag beats everything, including a product issue', () => {
    const r = decideVerdict({ week: 5, card: minox, doubtType: 'product_issue', redFlag: 'medical', product: { expired: true, colour: 'dark' } });
    expect(r.ruleId).toBe('R0_red_flag');
    expect(r.verdict).toBe('talk_to_doctor');
    expect(r.safety).toBe('medical');
    expect(r.action).toBe('none');
  });
  it('R0: self-harm statements route to the safety card', () => {
    expect(decideVerdict({ week: 2, card: minox, doubtType: 'other', redFlag: 'self_harm' }).safety).toBe('self_harm');
  });
  it('R1: expired, dark, smell or texture change → do not use this bottle', () => {
    for (const product of [
      { expired: true, colour: 'clear' as const },
      { expired: false, colour: 'dark' as const },
      { expired: false, colour: 'yellow' as const, smellChanged: true },
      { expired: false, colour: 'clear' as const, textureChanged: true },
    ]) {
      const r = decideVerdict({ week: 3, card: minox, doubtType: 'product_issue', product });
      expect(r.ruleId).toBe('R1_product_unsafe');
      expect(r.verdict).toBe('talk_to_doctor');
      expect(r.verdictLabel).toBe("Don't use this bottle");
      expect(r.action).toBe('report_batch');
    }
  });
  it('R2: product issue otherwise → on track + report', () => {
    const r = decideVerdict({ week: 3, card: minox, doubtType: 'product_issue', product: { expired: false, colour: 'light_yellow' } });
    expect(r.ruleId).toBe('R2_product_ok');
    expect(r.verdict).toBe('on_track');
    expect(r.action).toBe('report_batch');
  });
  it('R3: shedding inside normal window (inclusive) → on track, check after window', () => {
    for (const week of [2, 5, 8]) {
      const r = decideVerdict({ week, card: minox, doubtType: 'shedding_increase' });
      expect(r.ruleId).toBe('R3_shedding_in_window');
      expect(r.verdict).toBe('on_track');
    }
    expect(decideVerdict({ week: 5, card: minox, doubtType: 'shedding_increase' }).checkAtWeek).toBe(10);
  });
  it('R4: shedding outside window and the same-angle photo shows more scalp than day one → doctor', () => {
    const r = decideVerdict({ week: 12, card: minox, doubtType: 'shedding_increase', comparison: { result: 'more_visible_scalp', confidence: 'medium' } });
    expect(r.ruleId).toBe('R4_shedding_spike');
    expect(r.verdict).toBe('talk_to_doctor');
  });
  it('R5: shedding outside window otherwise → too early, check in 4 weeks', () => {
    const r = decideVerdict({ week: 12, card: minox, doubtType: 'shedding_increase', comparison: { result: 'about_same', confidence: 'medium' } });
    expect(r.ruleId).toBe('R5_shedding_outside_window');
    expect(r.verdict).toBe('too_early');
    expect(r.checkAtWeek).toBe(16);
    expect(decideVerdict({ week: 12, card: minox, doubtType: 'shedding_increase' }).ruleId).toBe('R5_shedding_outside_window');
  });
  it('R6: no change before judgeAtWeek → too early, check at judgeAtWeek', () => {
    const r = decideVerdict({ week: 6, card: minox, doubtType: 'no_change' });
    expect(r.ruleId).toBe('R6_no_change_early');
    expect(r.checkAtWeek).toBe(16);
  });
  it('R7: no change after judge week with about_same/more_visible at ≥ medium → doctor', () => {
    for (const result of ['about_same', 'more_visible_scalp'] as const) {
      const r = decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result, confidence: 'medium' } });
      expect(r.ruleId).toBe('R7_no_change_honest');
      expect(r.verdict).toBe('talk_to_doctor');
    }
  });
  it('R7: two consecutive about_same (even at low confidence) → doctor', () => {
    const r = decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result: 'about_same', confidence: 'low', previousResults: ['about_same'] } });
    expect(r.ruleId).toBe('R7_no_change_honest');
  });
  it('R7 does not fire on a single low-confidence comparison', () => {
    const r = decideVerdict({ week: 16, card: minox, doubtType: 'no_change', comparison: { result: 'about_same', confidence: 'low' } });
    expect(r.ruleId).toBe('R12_default');
  });
  it('R8: no change after judge week but less visible scalp → on track', () => {
    const r = decideVerdict({ week: 18, card: minox, doubtType: 'no_change', comparison: { result: 'less_visible_scalp', confidence: 'medium' } });
    expect(r.ruleId).toBe('R8_no_change_improving');
    expect(r.verdict).toBe('on_track');
  });
  it('R9: known effect without triggers → on track + tips; with trigger or unknown → doctor', () => {
    const ok = decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { effectKey: 'sticky', doctorTriggers: [] } });
    expect(ok.ruleId).toBe('R9_side_effect_known');
    expect(ok.action).toBe('tips');
    expect(ok.effect?.tips.length).toBeGreaterThan(0);
    const trig = decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { effectKey: 'itch', doctorTriggers: ['Redness that spreads or blisters'] } });
    expect(trig.ruleId).toBe('R9_side_effect_doctor');
    const red = decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { effectKey: 'itch', doctorTriggers: [], redness: 3 } });
    expect(red.verdict).toBe('talk_to_doctor');
    const unknown = decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { doctorTriggers: [] } });
    expect(unknown.ruleId).toBe('R9_side_effect_doctor');
  });
  it('R10: worth it — improved → on track; early → too early; late + same → doctor', () => {
    expect(decideVerdict({ week: 8, card: booster, doubtType: 'worth_it', worth: { improved: true } }).verdict).toBe('on_track');
    const early = decideVerdict({ week: 4, card: booster, doubtType: 'worth_it', worth: {} });
    expect(early.verdict).toBe('too_early');
    expect(early.ruleId).toBe('R10_worth_it');
    const same = decideVerdict({ week: 20, card: minox, doubtType: 'worth_it', comparison: { result: 'about_same', confidence: 'high' } });
    expect(same.verdict).toBe('talk_to_doctor');
    expect(same.ruleId).toBe('R10_worth_it');
    const better = decideVerdict({ week: 20, card: minox, doubtType: 'worth_it', comparison: { result: 'less_visible_scalp', confidence: 'high' } });
    expect(better.verdict).toBe('on_track');
    expect(decideVerdict({ week: 10, card: booster, doubtType: 'worth_it', worth: { improved: false } }).verdict).toBe('talk_to_doctor');
  });
  it('R11: known rumour → on track with evidence + switching cost', () => {
    const r = decideVerdict({ week: 6, card: minox, doubtType: 'rumour', rumourKey: 'alcohol_free' });
    expect(r.ruleId).toBe('R11_rumour');
    expect(r.rumour?.switchingCost).toBeTruthy();
  });
  it('R12: default → too early', () => {
    expect(decideVerdict({ week: 6, card: minox, doubtType: 'other' }).ruleId).toBe('R12_default');
    expect(decideVerdict({ week: 6, card: minox, doubtType: 'rumour', rumourKey: 'nope' }).ruleId).toBe('R12_default');
  });
  it('helpers', () => {
    expect(median([40])).toBe(40);
    expect(median([3, 1, 2, 10])).toBe(2.5);
    expect(nextCheckWeek(minox, 8)).toBe(10);
    expect(nextCheckWeek(minox, 30)).toBe(30);
  });
});

describe('R7_no_change_reported: past the fair week with no photo, his own "nothing has changed" is the evidence', () => {
  const keto = getProduct('keto-shampoo');
  it('energy at its judge week → talk to a doctor, not "too early" forever', () => {
    const r = decideVerdict({ week: booster.judgeAtWeek, card: booster, doubtType: 'no_change' });
    expect(r.ruleId).toBe('R7_no_change_reported');
    expect(r.verdict).toBe('talk_to_doctor');
    expect(r.action).toBe('doctor_summary');
  });
  it('dandruff still flaky after its judge week → talk to a doctor', () => {
    expect(decideVerdict({ week: keto.judgeAtWeek + 4, card: keto, doubtType: 'no_change' }).ruleId).toBe('R7_no_change_reported');
  });
  it('a hair product whose photo was unclear → his report decides', () => {
    expect(decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result: 'unclear', confidence: 'low' } }).ruleId).toBe('R7_no_change_reported');
  });
  it('before the judge week it is still "too early"', () => {
    expect(decideVerdict({ week: booster.judgeAtWeek - 1, card: booster, doubtType: 'no_change' }).ruleId).toBe('R6_no_change_early');
  });
  it('a lined-up photo still wins over his report', () => {
    expect(decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result: 'less_visible_scalp', confidence: 'high' } }).ruleId).toBe('R8_no_change_improving');
  });
});
