import { describe, expect, it } from 'vitest';
import { buildPersona, PERSONAS } from '@/content/personas';

const now = new Date(2026, 10, 30);

describe('sample journeys match PRD §12', () => {
  const expected: Record<string, [string, string]> = {
    kabir: ['on_track', 'R3_shedding_in_window'],
    arjun: ['on_track', 'R10_worth_it'],
    rohan: ['talk_to_doctor', 'R7_no_change_honest'],
    dev: ['on_track', 'R2_product_ok'],
  };
  it.each(Object.entries(expected))('%s', (id, [verdict, rule]) => {
    const b = buildPersona(id, now);
    expect(b.preparedAnswer.verdict).toBe(verdict);
    expect(b.preparedAnswer.ruleId).toBe(rule);
    expect(b.answers.length).toBeGreaterThanOrEqual(2);
    expect(b.answers.length).toBeLessThanOrEqual(5);
  });
  it('Kabir checks again at week 10', () => {
    expect(buildPersona('kabir', now).preparedAnswer.nextStep.checkAtWeek).toBe(10);
  });
  it('history verdicts are internally consistent', () => {
    for (const p of PERSONAS) for (const a of buildPersona(p.id, now).answers) expect(a.ruleId).toBeTruthy();
  });
  it('fictional personas only — no phone numbers or emails in content', () => {
    const s = JSON.stringify(PERSONAS);
    expect(s).not.toMatch(/\b\d{10}\b/);
    expect(s).not.toMatch(/@[a-z]+\./i);
  });
});
