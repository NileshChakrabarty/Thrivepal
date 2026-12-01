// Template copy per rule — the fallback whenever AI copy is unavailable (PRD §10.8).
// Rules: second person, plain, specific, no promises, no fear, no guilt, no upsell.
import type { Answer, Confidence, ProductCard } from './types';
import { romanize } from '@/lib/voice/romanize';
import { phaseFor, type VerdictResult } from './verdict';

export interface CopyContext {
  week: number;
  card: ProductCard;
  baselineTranscript: string;
  baselineMarkers: string[];
  todayTranscript: string;
  measurementLine?: string;
  finding?: string;
  confidence?: Confidence;
  moneyMentioned?: boolean;
  batch?: string;
  expiry?: string;
  similarReports?: number;
  hinglish?: boolean;
}

export interface AnswerCopy {
  whereYouAre: string;
  whatItMeans: string;
  nextStepLabel: string;
  thenQuote?: string;
  nowQuote?: string;
  tips?: string[];
  spoken: string;
}

export const VERDICT_WORDS = {
  on_track: 'On track',
  too_early: 'Too early to tell',
  talk_to_doctor: 'Talk to a doctor',
} as const;

/** First ≤ maxWords-word sentence of the transcript, verbatim (trailing words trimmed with an ellipsis). */
export function pickQuote(text: string, maxWords = 15): string | undefined {
  const clean = romanize(text.trim()); // older notes may hold Hindi script; he reads English letters
  if (!clean) return undefined;
  const sentences = clean.split(/(?<=[.!?।])\s+/).filter(Boolean);
  const s = sentences.find((x) => x.split(/\s+/).length <= maxWords) ?? sentences[0];
  const words = s.split(/\s+/);
  return words.length <= maxWords ? s : words.slice(0, maxWords).join(' ') + '…';
}

export function whereLine(card: ProductCard, week: number): string {
  const p = phaseFor(card, week);
  const range = `weeks ${p.fromWeek}–${p.toWeek}`;
  if (week >= card.courseWeeks) return `Week ${week}, past the ${card.courseWeeks}-week course.`;
  return `Week ${week}, inside weeks ${range.replace('weeks ', '')}.`;
}

export function templateCopy(v: VerdictResult, ctx: CopyContext): AnswerCopy {
  const { week, card } = ctx;
  const thenQuote = pickQuote(ctx.baselineTranscript);
  const nowQuote = pickQuote(ctx.todayTranscript);
  const base = { thenQuote, nowQuote };
  const where = whereLine(card, week);
  const check = v.checkAtWeek;
  const hi = ctx.hinglish ? 'Bhai, ' : '';
  const cap = (t: string) => (hi ? t.charAt(0).toLowerCase() + t.slice(1) : t);

  // Every "why" is at most two short sentences, about his situation, in plain words.
  let whatItMeans = '';
  let nextStepLabel = '';
  let tips: string[] | undefined;

  switch (v.ruleId) {
    case 'R0_red_flag':
      return {
        whereYouAre: '',
        whatItMeans:
          v.safety === 'self_harm'
            ? 'You don’t have to carry this alone. Tele-MANAS is free and open all day, every day.'
            : 'Please stop using the product and get medical help now. If it’s an emergency, call 112.',
        nextStepLabel: '',
        spoken: '',
      };
    case 'R1_product_unsafe':
      whatItMeans = `Something about this bottle isn’t right, so stop using it. We’ll get batch ${ctx.batch ?? 'on your pack'} checked.`;
      nextStepLabel = 'Report this batch';
      break;
    case 'R2_product_ok':
      whatItMeans =
        card.id === 'minoxidil-5' || card.id === 'beard-minoxidil'
          ? 'Minoxidil can change tint between batches, and your expiry looks fine. Keep it cool, out of the sun, cap closed.'
          : `Your batch and expiry look fine and nothing else changed. ${card.storage[0] ?? ''}`.trim();
      if (ctx.similarReports) whatItMeans = `${whatItMeans.split('. ')[0]}. ${ctx.similarReports} others reported this batch this week, so we’re checking it.`;
      nextStepLabel = 'Report this batch';
      tips = card.storage;
      break;
    case 'R3_shedding_in_window':
      whatItMeans = `${hi}${cap(`More hair fall in week ${week} is common with this treatment and usually passes.`)} Switching brands would likely start this stage again.`;
      nextStepLabel = `Check again at week ${check}`;
      tips = v.effect?.tips;
      break;
    case 'R4_shedding_spike':
      whatItMeans = `You’re losing a lot more hair than in your earlier counts, and later than usual. A doctor should take a look.`;
      nextStepLabel = 'Book a free doctor call';
      break;
    case 'R5_shedding_outside_window':
      whatItMeans = `Some extra hair fall can happen at any stage, and yours isn’t sharply up. Count again in four weeks.`;
      nextStepLabel = `Check again at week ${check}`;
      break;
    case 'R6_no_change_early':
      whatItMeans = `${hi}${cap(`It’s normal not to see change yet.`)} The earliest fair time to judge is week ${card.judgeAtWeek}.`;
      nextStepLabel = `Check again at week ${check}`;
      break;
    case 'R7_no_change_honest':
      whatItMeans = `Your photos look about the same as when you started. That’s not your fault, and a doctor can suggest a better plan.`;
      nextStepLabel = 'Book a free doctor call';
      break;
    case 'R8_no_change_improving':
      whatItMeans = `There’s less scalp showing than when you started, even if the mirror doesn’t show it. Slow change is still change.`;
      nextStepLabel = 'Keep going';
      break;
    case 'R9_side_effect_known':
      whatItMeans = `${v.effect?.label ?? 'This'} is a common, usually manageable effect. A few small changes in how you use it often help.`;
      nextStepLabel = 'Show what helps';
      tips = v.effect?.tips;
      break;
    case 'R9_side_effect_doctor':
      whatItMeans = `This needs a doctor’s look before you continue. ${card.isRx ? 'There may be a better formula for you.' : 'They can tell you whether to pause.'}`;
      nextStepLabel = 'Book a free doctor call';
      tips = v.effect?.tips;
      break;
    case 'R10_worth_it': {
      const money = ctx.moneyMentioned && card.essentials ? ` ${card.essentials.split(/(?<=\.)\s/)[0]}` : '';
      if (v.verdict === 'on_track') {
        whatItMeans = `Things have moved since you started. Whether that’s worth the price is your call.`;
        nextStepLabel = 'Check my refill';
      } else if (v.verdict === 'too_early') {
        whatItMeans = `It’s too early to say if it’s worth it.${money || ` Week ${card.judgeAtWeek} is the fair time to judge.`}`;
        nextStepLabel = `Decide at week ${check}`;
      } else {
        whatItMeans = `Not much has changed by week ${week}, so it’s fair to question the cost. A doctor can help you decide what’s worth keeping.`;
        nextStepLabel = 'Book a free doctor call';
      }
      break;
    }
    case 'R11_rumour':
      whatItMeans = [v.rumour?.answer, v.rumour?.switchingCost].filter(Boolean).join(' ');
      nextStepLabel = 'Stay on your plan';
      break;
    default:
      whatItMeans = `There isn’t enough to go on yet, so keep going as prescribed. If the worry stays, a doctor can help.`;
      nextStepLabel = check ? `Check again at week ${check}` : 'Keep going';
  }

  const spoken = `${answerHeadline({ verdict: v.verdict, ruleId: v.ruleId, verdictLabel: v.verdictLabel, week, nextStep: { checkAtWeek: check } })} ${whatItMeans}`;
  return { ...base, whereYouAre: where, whatItMeans, nextStepLabel, tips, spoken };
}

/** The verdict as one plain sentence — the answer screen's headline. */
export function answerHeadline(a: Pick<Answer, 'verdict' | 'ruleId' | 'verdictLabel' | 'week'> & { nextStep?: { checkAtWeek?: number } }): string {
  const w = a.week;
  const check = a.nextStep?.checkAtWeek;
  const again = check ? ` Check again at week ${check}.` : '';
  switch (a.ruleId.split('_')[0]) {
    case 'R1': return 'Don’t use this bottle.';
    case 'R2': return 'Your bottle is fine to use.';
    case 'R3': return `This is normal for week ${w}.`;
    case 'R4': return 'This is more than expected. Talk to a doctor.';
    case 'R7': return 'This doesn’t seem to be working. Talk to a doctor.';
    case 'R8': return 'It’s slowly working. Keep going.';
    case 'R9': return a.verdict === 'on_track' ? 'This is common and usually manageable.' : 'Get this checked by a doctor.';
    case 'R10':
      if (a.verdict === 'on_track') return 'You’ve improved since you started.';
      if (a.verdict === 'too_early') return `Too early to tell.${check ? ` Decide at week ${check}.` : ''}`;
      return 'Not much has changed. Talk to a doctor.';
    case 'R11': return 'Here’s the honest answer.';
    default:
      if (a.verdict === 'talk_to_doctor') return 'Talk to a doctor.';
      if (a.verdict === 'on_track') return 'You’re on track.';
      return `Too early to tell.${again}`;
  }
}

/** First two sentences, so every "Why" stays short even if the source runs long. */
export function twoSentences(t: string): string {
  const parts = t.trim().split(/(?<=[.!?।])\s+/).filter(Boolean);
  return parts.slice(0, 2).join(' ');
}

/** Home's one line: where he is, in plain words. */
export function phaseLine(card: ProductCard, week: number): string {
  const p = phaseFor(card, week);
  if (week >= card.courseWeeks) return `You’re past the ${card.courseWeeks}-week course. ${p.whatsNormal}`;
  return `You’re in weeks ${p.fromWeek}–${p.toWeek}. ${p.whatsNormal}`;
}

export function verdictText(a: Pick<Answer, 'verdict' | 'verdictLabel'>): string {
  return a.verdictLabel ?? VERDICT_WORDS[a.verdict];
}
