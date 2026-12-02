'use client';
// Doubt → verdict → copy → saved Answer. AI writes words only; the verdict is deterministic.
import { db, uid } from '@/lib/data/db';
import { callAI } from '@/lib/ai/client';
import { AnswerCopySchema, ClassifySchema, type ClassifyResult } from '@/lib/ai/schemas';
import { classifyDoubtFallback, captureFor, detectRedFlag, matchRumour } from '@/lib/answers/classify';
import { decideVerdict, type VerdictInput, type VerdictResult } from '@/lib/answers/verdict';
import { answerHeadline, pickQuote, templateCopy } from '@/lib/answers/copy';
import { getSettings } from '@/lib/data/settings';
import { isExpired } from '@/lib/utils/time';
import { recordInsight } from '@/lib/data/journey';
import type { Answer, CaptureNeed, Comparison, Confidence, DoubtType, Journey, PhotoRef, ProductCard } from '@/lib/types';
import { skuOf } from '@/content/catalog';

export interface Classified {
  doubtType: DoubtType;
  redFlag: 'medical' | 'self_harm' | null;
  symptomKeys: string[];
  rumourKey?: string;
  moneyMentioned: boolean;
  needsCapture: CaptureNeed;
  source: 'ai' | 'fallback';
}

/** Red flags are always checked locally first; AI can add, never remove, a red flag. */
export async function classify(text: string, card: ProductCard): Promise<Classified> {
  const local = classifyDoubtFallback(text, card);
  const localFlag = detectRedFlag(text);
  if (localFlag) return { ...fromLocal(local), redFlag: localFlag };
  const ai = await callAI<ClassifyResult>(
    'classify',
    { text, productId: card.id, effects: card.commonEffects.map((e) => e.key), rumours: card.rumours.map((r) => ({ key: r.key, claim: r.claim })) },
    ClassifySchema,
  );
  if (!ai.data) return fromLocal(local);
  const d = ai.data;
  // A bottle that looks, smells or feels different always gets the bottle check (photo + questions), even if
  // the AI files it as a rumour — the check is what can say "Don't use this bottle" (QA-26).
  // A how-to question with no worry in it is information, answered from the guide — the local check is
  // deliberately strict about that, so it wins over the model (as a bottle problem does).
  const doubtType = local.doubtType === 'product_issue' || local.doubtType === 'question' ? local.doubtType : d.doubtType;
  const redFlag = d.details.mentionsRedFlag ? (d.details.redFlagKind === 'self_harm' ? 'self_harm' : 'medical') : null;
  const rumourKey = d.details.rumourKey && card.rumours.some((r) => r.key === d.details.rumourKey) ? d.details.rumourKey : matchRumour(text, card);
  return {
    doubtType,
    redFlag,
    symptomKeys: (d.details.symptomKeys ?? []).filter((k) => card.commonEffects.some((e) => e.key === k)),
    rumourKey: doubtType === 'rumour' ? rumourKey ?? undefined : undefined,
    moneyMentioned: d.details.moneyMentioned ?? local.details.moneyMentioned,
    needsCapture: captureFor(doubtType, card),
    source: 'ai',
  };
}

function fromLocal(l: ReturnType<typeof classifyDoubtFallback>): Classified {
  return {
    doubtType: l.doubtType,
    redFlag: l.details.redFlag,
    symptomKeys: l.details.symptomKeys,
    rumourKey: l.details.rumourKey,
    moneyMentioned: l.details.moneyMentioned,
    needsCapture: l.needsCapture,
    source: 'fallback',
  };
}

export { CHIP_TYPES } from '@/lib/answers/chips';

export interface Measurements {
  comparison?: { result: Comparison; confidence: Confidence; notes?: string; photo?: PhotoRef; dayOne?: PhotoRef };
  closeup?: { flakes: number; redness: number; confidence: Confidence; notes?: string; photo?: PhotoRef };
  product?: { batch?: string; expiry?: string; colour: 'clear' | 'light_yellow' | 'yellow' | 'dark' | 'unknown'; smellChanged?: boolean; textureChanged?: boolean; confidence: Confidence; photo?: PhotoRef };
  worth?: { improved?: boolean; health?: { avgSteps: number; sleepHours: number; workoutsPer2Weeks: number } };
}

export interface ResolveInput {
  journey: Journey;
  card: ProductCard;
  week: number;
  text: string;
  mode: 'voice' | 'text' | 'chip';
  audioBlobId?: string;
  classified: Classified;
  sideEffect?: { effectKey?: string; doctorTriggers: string[] };
  rumourKey?: string;
  m: Measurements;
}

const COLOUR_WORD = { clear: 'clear', light_yellow: 'light yellow', yellow: 'yellow', dark: 'dark', unknown: 'colour unclear' };

export async function resolveDoubt(input: ResolveInput): Promise<Answer> {
  const { journey, card, week, classified: c, m } = input;
  const d = db();
const prevAnswers = await d.answers.where('journeyId').equals(journey.id).sortBy('createdAt');
  const prevDoubts = await d.doubts.where('journeyId').equals(journey.id).toArray();
  const prevComparisons = prevDoubts
    .map((x) => x.details?.comparison as Comparison | undefined)
    .filter((x): x is Comparison => !!x);

  const vIn: VerdictInput = {
    week,
    card,
    doubtType: c.doubtType,
    redFlag: c.redFlag,
    rumourKey: input.rumourKey ?? c.rumourKey,
    sideEffect: input.sideEffect && { ...input.sideEffect, redness: m.closeup?.redness },
  };
  // Phone photos vary (light, angle, wet hair). The photo check counts toward a decision only when both photos
  // line up well; otherwise it's shown as a hint and the decision rests on his week and his own report.
  const alignedEnough = (p?: PhotoRef) => (p?.capture.alignmentScore ?? 0) >= 0.8;
  const usable = !!m.comparison && (journey.isSample || (alignedEnough(m.comparison.photo) && alignedEnough(m.comparison.dayOne)));
  if (m.comparison) vIn.comparison = usable
    ? { result: m.comparison.result, confidence: m.comparison.confidence, previousResults: prevComparisons }
    : { result: 'unclear', confidence: 'low', previousResults: prevComparisons };
  if (c.doubtType === 'product_issue') {
    const expiry = m.product?.expiry ?? journey.expiry;
    vIn.product = {
      expired: isExpired(expiry, new Date()),
      colour: m.product?.colour ?? 'unknown',
      smellChanged: m.product?.smellChanged,
      textureChanged: m.product?.textureChanged,
    };
  }
  if (c.doubtType === 'worth_it') {
    const lastCompare = [...prevAnswers].reverse().find((a) => a.ruleId.startsWith('R7') || a.ruleId.startsWith('R8'));
    vIn.worth = { improved: m.worth?.improved ?? (lastCompare ? lastCompare.ruleId.startsWith('R8') : undefined), moneyMentioned: c.moneyMentioned };
    if (m.comparison && usable) vIn.comparison = { result: m.comparison.result, confidence: m.comparison.confidence };
  }
  const v = decideVerdict(vIn);

  // Measurement line (mono) — always with confidence.
  let measurementLine: string | undefined;
  let finding: string | undefined;
  let confidence: Confidence | undefined;
  let nowPhoto: PhotoRef | undefined;
  const sure = (c: Confidence) => (c === 'high' ? 'Clear photo.' : c === 'medium' ? 'Fairly sure.' : 'Hard to tell from the photo.');
  if (m.comparison) {
    const words = { less_visible_scalp: 'less scalp showing than when you started', about_same: 'about the same as when you started', more_visible_scalp: 'more scalp showing than when you started', unclear: 'hard to compare' };
    const view = (m.comparison.photo?.view ?? 'photo').replace('_', ' ');
    measurementLine = `${view.charAt(0).toUpperCase() + view.slice(1)}: ${words[m.comparison.result]}. ${sure(m.comparison.confidence)}`;
    confidence = m.comparison.confidence;
    nowPhoto = m.comparison.photo;
  } else if (m.closeup) {
    measurementLine = `Flakes ${m.closeup.flakes} out of 3, redness ${m.closeup.redness} out of 3. ${sure(m.closeup.confidence)}`;
    confidence = m.closeup.confidence;
    nowPhoto = m.closeup.photo;
  } else if (m.product) {
    const exp = m.product.expiry ?? journey.expiry;
    const batch = m.product.batch ?? journey.batch;
    measurementLine = [batch ? `Batch ${batch}` : null, exp ? `expires ${exp}` : null, COLOUR_WORD[m.product.colour]].filter(Boolean).join(', ') + `. ${sure(m.product.confidence)}`;
    confidence = m.product.confidence;
    nowPhoto = m.product.photo;
    finding = m.product.smellChanged || m.product.textureChanged ? `${[m.product.smellChanged && 'Smell', m.product.textureChanged && 'texture'].filter(Boolean).join(' and ')} changed.` : 'Smell and texture haven’t changed.';
  } else if (m.worth?.health && journey.baseline.healthSnapshot) {
    const b = journey.baseline.healthSnapshot;
    const h = m.worth.health;
    measurementLine = `About ${h.avgSteps.toLocaleString('en-IN')} steps a day (${b.avgSteps.toLocaleString('en-IN')} when you started), sleep ${h.sleepHours} hours. Demo health data.`;
    confidence = 'medium';
  }

  const s = getSettings();
  const ctx = {
    week,
    card,
    baselineTranscript: journey.baseline.transcript,
    baselineMarkers: journey.baseline.markers.map((x) => x.label),
    todayTranscript: input.text,
    measurementLine,
    finding,
    confidence,
    moneyMentioned: c.moneyMentioned,
    batch: m.product?.batch ?? journey.batch,
    expiry: m.product?.expiry ?? journey.expiry,
  };
  const tpl = templateCopy(v, ctx);
  let copy = tpl;
  let copySource: Answer['copySource'] = 'template';
  // The verdict's words come from reviewed templates: instant, and they can't say anything off. AI rewording is
  // available behind NEXT_PUBLIC_AI_WORDING=on (it added ~2 s per answer and, rarely, a wrong word).
  if (!v.safety && process.env.NEXT_PUBLIC_AI_WORDING === 'on') {
    const ai = await callAI('answer', buildCopyRequest(v, ctx, card, s.language, skuOf(journey)?.name ?? card.name), AnswerCopySchema);
    // Any non-Latin script (a model glitch like "第七") or banned promise → the reviewed template instead.
    const clean = (t?: string) => !t || !/[\u0370-\u1FFF\u2E80-\uFFFF]/.test(t.replace(/[\u2010-\u206F\u20B9]/g, ''));
    if (ai.data && ai.data.whatItMeans.length > 20 && clean(ai.data.whatItMeans) && clean(ai.data.whereYouAre) && clean(ai.data.nextStepLabel)) {
      const thenOk = ai.data.thenQuote && journey.baseline.transcript.includes(ai.data.thenQuote.replace(/[“”"]/g, '').replace(/…$/, ''));
      const nowOk = ai.data.nowQuote && input.text.includes(ai.data.nowQuote.replace(/[“”"]/g, '').replace(/…$/, ''));
      copy = {
        ...tpl,
        whereYouAre: ai.data.whereYouAre || tpl.whereYouAre,
        whatItMeans: ai.data.whatItMeans,
        nextStepLabel: ai.data.nextStepLabel || tpl.nextStepLabel,
        thenQuote: thenOk ? ai.data.thenQuote : tpl.thenQuote,
        nowQuote: nowOk ? ai.data.nowQuote : tpl.nowQuote,
      };
      copySource = 'ai';
    }
  }

  // Persist
  const doubtId = uid('d_');
  const answerId = uid('a_');
  const photos = [m.comparison?.photo, m.closeup?.photo, m.product?.photo].filter(Boolean) as PhotoRef[];
  const dayOne = m.comparison?.dayOne ?? journey.baseline.photos[0];
  const answer: Answer = {
    id: answerId,
    journeyId: journey.id,
    doubtId,
    week,
    createdAt: new Date().toISOString(),
    verdict: v.verdict,
    verdictLabel: v.verdictLabel,
    ruleId: v.ruleId,
    safety: v.safety,
    then: { quote: copy.thenQuote ?? pickQuote(journey.baseline.transcript), markers: ctx.baselineMarkers, photoId: dayOne?.id, audioBlobId: journey.baseline.audioBlobId },
    now: { quote: copy.nowQuote, finding, photoId: nowPhoto?.id, measurementLine, confidence },
    whereYouAre: copy.whereYouAre,
    whatItMeans: copy.whatItMeans,
    nextStep: { label: copy.nextStepLabel, action: v.action, checkAtWeek: v.checkAtWeek },
    tips: tips(v, card),
    batch: c.doubtType === 'product_issue' ? (m.product?.batch ?? journey.batch) : undefined,
    copySource,
    spoken: `${answerHeadline({ verdict: v.verdict, ruleId: v.ruleId, verdictLabel: v.verdictLabel, week, nextStep: { checkAtWeek: v.checkAtWeek } })} ${copy.whatItMeans}`,
  };

  if (v.safety) {
    // Safety: log nothing beyond the event type (PRD §11). No transcript, no audio.
    await recordInsight({ kind: 'doubt', week, doubtType: 'other' });
    return { ...answer, then: { markers: [] }, now: {}, whatItMeans: tpl.whatItMeans };
  }

  await d.transaction('rw', [d.doubts, d.answers, d.photos], async () => {
    if (photos.length) await d.photos.bulkPut(photos.map((p) => ({ ...p, journeyId: journey.id })));
    await d.doubts.put({
      id: doubtId,
      journeyId: journey.id,
      week,
      createdAt: answer.createdAt,
      input: { mode: input.mode, transcript: input.text, audioBlobId: input.audioBlobId },
      doubtType: c.doubtType,
      details: { ...vIn.sideEffect, rumourKey: vIn.rumourKey, comparison: m.comparison?.result, classifiedBy: c.source },
      captureIds: photos.map((p) => p.id),
      answerId,
    });
    await d.answers.put(answer);
  });
  await recordInsight({ kind: 'doubt', week, doubtType: c.doubtType });
  if (v.ruleId === 'R3_shedding_in_window') await recordInsight({ kind: 'saved', week });
  if (v.ruleId.startsWith('R7_') || (v.ruleId === 'R10_worth_it' && v.verdict === 'talk_to_doctor')) await recordInsight({ kind: 'routed', week });
  return answer;
}

function tips(v: VerdictResult, card: ProductCard) {
  if (v.effect?.tips?.length) return v.effect.tips;
  if (v.ruleId.startsWith('R1') || v.ruleId.startsWith('R2')) return card.storage;
  return undefined;
}

function buildCopyRequest(v: VerdictResult, ctx: Parameters<typeof templateCopy>[1], card: ProductCard, language: string, productName: string) {
  return {
    verdict: v.verdict,
    verdictLabel: v.verdictLabel,
    ruleId: v.ruleId,
    week: ctx.week,
    product: productName, // the exact product he bought, not the guide's generic name
    isRx: !!card.isRx,
    phase: v.phase,
    judgeAtWeek: card.judgeAtWeek,
    checkAtWeek: v.checkAtWeek,
    effect: v.effect ? { label: v.effect.label, tips: v.effect.tips } : undefined,
    rumour: v.rumour,
    essentials: ctx.moneyMentioned ? card.essentials : undefined,
    evidenceNote: card.evidenceNote,
    baselineMarkers: ctx.baselineMarkers,
    baselineTranscript: ctx.baselineTranscript,
    todayTranscript: ctx.todayTranscript,
    measurementLine: ctx.measurementLine,
    finding: ctx.finding,
    language,
    templateDraft: templateCopy(v, ctx),
  };
}
