// Template copy per rule — the fallback whenever AI copy is unavailable (PRD §10.8).
// Rules: second person, plain, specific, no promises, no fear, no guilt, no upsell.
import type { Answer, Confidence, ProductCard } from './types';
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
  const clean = text.trim();
  if (!clean) return undefined;
  const sentences = clean.split(/(?<=[.!?।])\s+/).filter(Boolean);
  const s = sentences.find((x) => x.split(/\s+/).length <= maxWords) ?? sentences[0];
  const words = s.split(/\s+/);
  return words.length <= maxWords ? s : words.slice(0, maxWords).join(' ') + '…';
}

export function whereLine(card: ProductCard, week: number): string {
  const p = phaseFor(card, week);
  const range = `weeks ${p.fromWeek}–${p.toWeek}`;
  if (week >= card.courseWeeks) return `Week ${week} is past the ${card.courseWeeks}-week course, in ${p.name}.`;
  if (/window/.test(p.name)) return `Week ${week} is inside the usual ${p.name} (${range}).`;
  return `Week ${week} is in the “${p.name}” stretch (${range}).`;
}

export function templateCopy(v: VerdictResult, ctx: CopyContext): AnswerCopy {
  const { week, card } = ctx;
  const thenQuote = pickQuote(ctx.baselineTranscript);
  const nowQuote = pickQuote(ctx.todayTranscript);
  const base = { thenQuote, nowQuote };
  const where = whereLine(card, week);
  const check = v.checkAtWeek;
  const hi = ctx.hinglish ? 'Bhai, ' : '';

  let whatItMeans = '';
  let nextStepLabel = '';
  let whereYouAre = where;
  let tips: string[] | undefined;

  switch (v.ruleId) {
    case 'R0_red_flag':
      return {
        whereYouAre: '',
        whatItMeans:
          v.safety === 'self_harm'
            ? 'You don’t have to carry this alone. Please talk to someone now — Tele-MANAS is free and open all day, every day.'
            : 'Please stop using the product and get medical help now. If it’s an emergency, call 112.',
        nextStepLabel: '',
        spoken: '',
      };
    case 'R1_product_unsafe':
      whatItMeans = `Something about this bottle isn’t right${ctx.expiry ? '' : ''}. Please stop using it and don’t apply it again. We’ll flag batch ${ctx.batch ?? 'on this pack'} so it gets checked.`;
      nextStepLabel = 'Report this batch';
      whereYouAre = where;
      break;
    case 'R2_product_ok':
      whatItMeans = `Minoxidil solutions can vary in tint between batches. Your expiry looks fine and nothing else changed, so it’s okay to keep using it. Store it cool, out of the sun, cap closed.`;
      if (card.id !== 'minoxidil-5' && card.id !== 'beard-minoxidil') {
        whatItMeans = `Your batch and expiry look fine and nothing else changed, so it’s okay to keep using it. ${card.storage[0] ?? ''}`.trim();
      }
      if (ctx.similarReports) whatItMeans += ` ${ctx.similarReports} similar reports came in this week, so we’re checking the batch anyway.`;
      nextStepLabel = 'Report this batch';
      tips = card.storage;
      break;
    case 'R3_shedding_in_window':
      whatItMeans = `${hi}more hair fall in week ${week} is common with this treatment — it often means follicles are cycling. Switching brands of the same drug would likely restart this phase.`;
      nextStepLabel = `Keep going — check again at week ${check}`;
      tips = v.effect?.tips;
      break;
    case 'R4_shedding_spike':
      whatItMeans = `Shedding is well above your own earlier counts, and it’s outside the usual window. That’s worth a doctor’s look — not alarming, just sensible.`;
      nextStepLabel = 'Prepare doctor summary';
      break;
    case 'R5_shedding_outside_window':
      whatItMeans = `Some extra shedding can happen outside the usual window too. Your counts aren’t sharply up, so the honest answer is: too early to tell. Count again in four weeks.`;
      nextStepLabel = `Check again at week ${check}`;
      break;
    case 'R6_no_change_early':
      whatItMeans = `Not seeing change yet is expected — the earliest fair time to judge is week ${card.judgeAtWeek}. Comparing against hope instead of your day one makes slow change invisible.`;
      nextStepLabel = `Keep going — compare at week ${check}`;
      break;
    case 'R7_no_change_honest':
      whatItMeans = `This doesn’t look like it’s working for you yet. That’s not your fault, and it doesn’t mean nothing will. A doctor can look at your summary and suggest a better plan.`;
      nextStepLabel = 'Prepare doctor summary';
      break;
    case 'R8_no_change_improving':
      whatItMeans = `You may not see it in the mirror, but compared with your day one there’s less visible scalp. Slow change is still change.`;
      nextStepLabel = `Keep going — compare again at week ${check}`;
      break;
    case 'R9_side_effect_known':
      whatItMeans = `${v.effect?.label ?? 'This'} is a known, usually manageable effect of this product. A few small changes in how you apply it often help.`;
      nextStepLabel = `See what helps with ${(v.effect?.label ?? 'this').toLowerCase()}`;
      tips = v.effect?.tips;
      break;
    case 'R9_side_effect_doctor':
      whatItMeans = `This is worth a doctor’s look before you continue. ${card.isRx ? 'An alternative formula may exist — ask a doctor.' : 'A doctor can tell you whether to pause.'}`;
      nextStepLabel = 'Prepare doctor summary';
      tips = v.effect?.tips;
      break;
    case 'R10_worth_it': {
      const money = ctx.moneyMentioned && card.essentials ? ` ${card.essentials}` : '';
      if (v.verdict === 'on_track') {
        whatItMeans = `Compared with your day one, things have moved${ctx.measurementLine ? '' : ''}. Whether that’s worth the price is your call.${money}`;
        nextStepLabel = card.smallerPack ? 'Refill check — see a smaller pack' : 'Refill check';
      } else if (v.verdict === 'too_early') {
        whatItMeans = `It’s honestly too early to say if it’s worth it — week ${card.judgeAtWeek} is the fair time to judge.${money}`;
        nextStepLabel = `Decide at week ${check}`;
      } else {
        whatItMeans = `Compared with your day one, not much has changed by week ${week}. It’s fair to question the cost. A doctor can help you decide what’s worth keeping.${money}`;
        nextStepLabel = 'Prepare doctor summary';
      }
      break;
    }
    case 'R11_rumour':
      whatItMeans = [v.rumour?.answer, v.rumour?.switchingCost].filter(Boolean).join(' ');
      nextStepLabel = 'Stay on your plan — ask a doctor first';
      break;
    default:
      whatItMeans = `I can’t give you a confident answer from this. Keep going as prescribed, and if the worry stays, a doctor can look at your summary.`;
      nextStepLabel = check ? `Check again at week ${check}` : 'Keep going';
  }

  const spoken = `${VERDICT_WORDS[v.verdict]}. ${whatItMeans} ${nextStepLabel}.`;
  return { ...base, whereYouAre, whatItMeans, nextStepLabel, tips, spoken };
}

export function verdictText(a: Pick<Answer, 'verdict' | 'verdictLabel'>): string {
  return a.verdictLabel ?? VERDICT_WORDS[a.verdict];
}
