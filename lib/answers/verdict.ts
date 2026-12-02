// Deterministic verdict engine — PRD §10.7. AI never decides the verdict; it only writes copy.
import type {
  CommonEffect,
  Comparison,
  Confidence,
  DoubtType,
  NextAction,
  Phase,
  ProductCard,
  Rumour,
  Verdict,
} from '@/lib/types';

export interface VerdictInput {
  week: number;
  card: ProductCard;
  doubtType: DoubtType;
  redFlag?: 'medical' | 'self_harm' | null;
  product?: {
    expired: boolean;
    colour: 'clear' | 'light_yellow' | 'yellow' | 'dark' | 'unknown';
    smellChanged?: boolean;
    textureChanged?: boolean;
  };
  comparison?: { result: Comparison; confidence: Confidence; previousResults?: Comparison[] };
  sideEffect?: { effectKey?: string; doctorTriggers: string[]; redness?: number };
  worth?: { improved?: boolean; moneyMentioned?: boolean };
  rumourKey?: string;
}

export interface VerdictResult {
  verdict: Verdict;
  ruleId: RuleId;
  verdictLabel?: string;
  action: NextAction;
  checkAtWeek?: number;
  effect?: CommonEffect;
  rumour?: Rumour;
  phase?: Phase;
  safety?: 'medical' | 'self_harm';
}

export type RuleId =
  | 'R0_red_flag'
  | 'R1_product_unsafe'
  | 'R2_product_ok'
  | 'R3_shedding_in_window'
  | 'R4_shedding_spike'
  | 'R5_shedding_outside_window'
  | 'R6_no_change_early'
  | 'R7_no_change_honest'
  | 'R7_no_change_reported'
  | 'R8_no_change_improving'
  | 'R9_side_effect_known'
  | 'R9_side_effect_doctor'
  | 'R10_worth_it'
  | 'R11_rumour'
  | 'R12_default';

/** Plain-language description of each rule (for the README, tests and debugging; not shown in the app). */
export const RULE_DESCRIPTIONS: Record<RuleId, string> = {
  R0_red_flag: 'You mentioned a warning sign. Safety comes before everything else.',
  R1_product_unsafe: 'The pack looks expired, very dark, or its smell/texture changed — so this bottle should not be used.',
  R2_product_ok: 'The batch and expiry look fine and nothing suggests the bottle has gone off.',
  R3_shedding_in_window: 'More shedding was reported during the week range where it is commonly expected for this product.',
  R4_shedding_spike: 'Shedding is outside the expected window and the same-angle photo shows more scalp than on the first day.',
  R5_shedding_outside_window: 'Shedding is outside the expected window, but the photo doesn’t show more scalp than on the first day (or there is no photo).',
  R6_no_change_early: 'It is before the earliest fair week to judge this product.',
  R7_no_change_honest: 'It is past the fair week to judge, and your lined-up photos look about the same as when you started.',
  R7_no_change_reported: 'It is past the fair week to judge, there is no photo to compare, and he says nothing has changed. His own report is the evidence: talk to a doctor.',
  R8_no_change_improving: 'It is past the fair week to judge, and your lined-up photos show less visible scalp than when you started.',
  R9_side_effect_known: 'This matches a known, usually manageable effect, with none of the see-a-doctor signs.',
  R9_side_effect_doctor: 'This effect is unfamiliar for this product or comes with a see-a-doctor sign.',
  R10_worth_it: 'Based on your own change since you started, and which week you are in.',
  R11_rumour: 'An evidence note for this claim, plus what switching would cost you.',
  R12_default: 'Not enough to go on yet. Too early to tell; a doctor can help if it persists.',
};

export function phaseFor(card: ProductCard, week: number): Phase {
  const p = card.phases.find((ph) => week >= ph.fromWeek && week < ph.toWeek);
  return p ?? card.phases[card.phases.length - 1];
}

export function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const CONF_RANK: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };

/** First nudge week at or after `week`, else `week` itself — the "next sensible check". */
export function nextCheckWeek(card: ProductCard, week: number): number {
  const n = card.nudges.map((x) => x.week).filter((w) => w >= week).sort((a, b) => a - b)[0];
  return n ?? week;
}

export function decideVerdict(input: VerdictInput): VerdictResult {
  const { week, card, doubtType } = input;
  const phase = phaseFor(card, week);

  // R0 — red flags win over everything.
  if (input.redFlag) {
    return { verdict: 'talk_to_doctor', ruleId: 'R0_red_flag', action: 'none', safety: input.redFlag, phase };
  }

  if (doubtType === 'product_issue') {
    const p = input.product;
    if (p && (p.expired || p.colour === 'dark' || p.smellChanged || p.textureChanged)) {
      return {
        verdict: 'talk_to_doctor',
        ruleId: 'R1_product_unsafe',
        verdictLabel: "Don't use this bottle",
        action: 'report_batch',
        phase,
      };
    }
    return { verdict: 'on_track', ruleId: 'R2_product_ok', action: 'report_batch', phase };
  }

  if (doubtType === 'shedding_increase') {
    const effect =
      card.commonEffects.find((e) => e.key === 'shedding' && e.normalWindow) ??
      card.commonEffects.find((e) => e.normalWindow && week >= e.normalWindow[0] && week <= e.normalWindow[1]);
    const win = effect?.normalWindow;
    if (win && week >= win[0] && week <= win[1]) {
      return {
        verdict: 'on_track',
        ruleId: 'R3_shedding_in_window',
        action: 'keep_going',
        checkAtWeek: nextCheckWeek(card, win[1]),
        effect,
        phase,
      };
    }
    const c = input.comparison;
    if (c && c.result === 'more_visible_scalp' && CONF_RANK[c.confidence] >= CONF_RANK.medium) {
      return { verdict: 'talk_to_doctor', ruleId: 'R4_shedding_spike', action: 'doctor_summary', effect, phase };
    }
    return { verdict: 'too_early', ruleId: 'R5_shedding_outside_window', action: 'keep_going', checkAtWeek: week + 4, effect, phase };
  }

  if (doubtType === 'no_change') {
    if (week < card.judgeAtWeek) {
      return { verdict: 'too_early', ruleId: 'R6_no_change_early', action: 'keep_going', checkAtWeek: card.judgeAtWeek, phase };
    }
    const r = noChangeAfterJudge(input);
    if (r) return { ...r, phase };
    // No photo to compare (energy, a skipped photo, a blurry one): past the fair week, his own "nothing has changed"
    // is the evidence. Saying "too early" again would keep a non-responder paying forever.
    if (!input.comparison || input.comparison.result === 'unclear') return { verdict: 'talk_to_doctor', ruleId: 'R7_no_change_reported', action: 'doctor_summary', phase };
    return { verdict: 'too_early', ruleId: 'R12_default', action: 'keep_going', checkAtWeek: week + 4, phase };
  }

  if (doubtType === 'side_effect') {
    const se = input.sideEffect;
    const effect = se?.effectKey ? card.commonEffects.find((e) => e.key === se.effectKey) : undefined;
    const triggered = (se?.doctorTriggers?.length ?? 0) > 0 || (se?.redness ?? 0) >= 3;
    if (effect && !triggered) {
      return { verdict: 'on_track', ruleId: 'R9_side_effect_known', action: 'tips', effect, phase };
    }
    return { verdict: 'talk_to_doctor', ruleId: 'R9_side_effect_doctor', action: 'doctor_summary', effect, phase };
  }

  if (doubtType === 'worth_it') {
    const w = input.worth ?? {};
    if (w.improved) {
      return { verdict: 'on_track', ruleId: 'R10_worth_it', action: 'refill', checkAtWeek: nextCheckWeek(card, week + 1), phase };
    }
    if (week < card.judgeAtWeek) {
      return { verdict: 'too_early', ruleId: 'R10_worth_it', action: 'keep_going', checkAtWeek: card.judgeAtWeek, phase };
    }
    const r = noChangeAfterJudge(input);
    if (r) return { ...r, ruleId: 'R10_worth_it', phase };
    if (w.improved === false) {
      return { verdict: 'talk_to_doctor', ruleId: 'R10_worth_it', action: 'doctor_summary', phase };
    }
    return { verdict: 'too_early', ruleId: 'R10_worth_it', action: 'keep_going', checkAtWeek: week + 4, phase };
  }

  if (doubtType === 'rumour') {
    const rumour = card.rumours.find((r) => r.key === input.rumourKey);
    if (rumour) return { verdict: 'on_track', ruleId: 'R11_rumour', action: 'keep_going', rumour, phase };
  }

  return { verdict: 'too_early', ruleId: 'R12_default', action: 'keep_going', checkAtWeek: week + 4, phase };
}

function noChangeAfterJudge(input: VerdictInput): Omit<VerdictResult, 'phase'> | null {
  const c = input.comparison;
  if (!c) return null;
  const confident = CONF_RANK[c.confidence] >= CONF_RANK.medium;
  const prevSame = (c.previousResults ?? []).slice(-1)[0] === 'about_same';
  if (c.result === 'less_visible_scalp' && confident) {
    return { verdict: 'on_track', ruleId: 'R8_no_change_improving', action: 'keep_going', checkAtWeek: input.card.courseWeeks };
  }
  if ((c.result === 'about_same' || c.result === 'more_visible_scalp') && (confident || (c.result === 'about_same' && prevSame))) {
    return { verdict: 'talk_to_doctor', ruleId: 'R7_no_change_honest', action: 'doctor_summary' };
  }
  return null;
}
