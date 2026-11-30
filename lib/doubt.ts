'use client';
// Doubt → verdict → copy → saved Answer. AI writes words only; the verdict is deterministic.
import { db, uid } from './db';
import { callAI } from './ai/client';
import { AnswerCopySchema, ClassifySchema, type ClassifyResult } from './ai/schemas';
import { classifyDoubtFallback, captureFor, detectRedFlag, matchRumour } from './classify';
import { decideVerdict, median, type VerdictInput, type VerdictResult } from './verdict';
import { pickQuote, templateCopy, VERDICT_WORDS } from './copy';
import { getSettings } from './settings';
import { isExpired } from './time';
import { recordInsight } from './journey';
import type { Answer, CaptureNeed, Comparison, Confidence, DoubtType, Journey, PhotoRef, ProductCard } from './types';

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
  const redFlag = d.details.mentionsRedFlag ? (d.details.redFlagKind === 'self_harm' ? 'self_harm' : 'medical') : null;
  const rumourKey = d.details.rumourKey && card.rumours.some((r) => r.key === d.details.rumourKey) ? d.details.rumourKey : matchRumour(text, card);
  return {
    doubtType: d.doubtType,
    redFlag,
    symptomKeys: (d.details.symptomKeys ?? []).filter((k) => card.commonEffects.some((e) => e.key === k)),
    rumourKey: rumourKey ?? undefined,
    moneyMentioned: d.details.moneyMentioned ?? local.details.moneyMentioned,
    needsCapture: captureFor(d.doubtType, card),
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

export const CHIP_TYPES: { label: string; type: DoubtType; text: string }[] = [
  { label: 'hair fall increased', type: 'shedding_increase', text: 'Hair fall increased' },
  { label: 'nothing’s changing', type: 'no_change', text: 'Nothing’s changing' },
  { label: 'sticky / dry / itchy', type: 'side_effect', text: 'It feels sticky, dry or itchy' },
  { label: 'is it worth it?', type: 'worth_it', text: 'Is this worth it?' },
  { label: 'the bottle looks different', type: 'product_issue', text: 'Something about the bottle' },
  { label: 'read something online', type: 'rumour', text: 'I read something online' },
];

export interface Measurements {
  shed?: { count: number; range: [number, number]; confidence: Confidence; photo?: PhotoRef };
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

const COLOUR_WORD = { clear: 'clear', light_yellow: 'light yellow', yellow: 'yellow', dark: 'dark', unknown: 'not clear from the photo' };

export async function resolveDoubt(input: ResolveInput): Promise<Answer> {
  const { journey, card, week, classified: c, m } = input;
  const d = db();
  const [prevShed, prevAnswers] = await Promise.all([
    d.shedCounts.where('journeyId').equals(journey.id).sortBy('week'),
    d.answers.where('journeyId').equals(journey.id).sortBy('createdAt'),
  ]);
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
  if (m.shed) vIn.shed = { count: m.shed.count, previousCounts: prevShed.map((s) => s.count) };
  if (m.comparison) vIn.comparison = { result: m.comparison.result, confidence: m.comparison.confidence, previousResults: prevComparisons };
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
    if (m.comparison) vIn.comparison = { result: m.comparison.result, confidence: m.comparison.confidence };
  }
  const v = decideVerdict(vIn);

  // Measurement line (mono) — always with confidence.
  let measurementLine: string | undefined;
  let finding: string | undefined;
  let confidence: Confidence | undefined;
  let nowPhoto: PhotoRef | undefined;
  if (m.shed) {
    const med = prevShed.length ? Math.round(median(prevShed.map((s) => s.count))) : undefined;
    const last = prevShed[prevShed.length - 1];
    measurementLine = `Shed hairs ≈ ${m.shed.count} (range ${m.shed.range[0]}–${m.shed.range[1]})${last ? ` · ≈ ${last.count} in week ${last.week}` : ''} · confidence: ${m.shed.confidence}`;
    confidence = m.shed.confidence;
    nowPhoto = m.shed.photo;
    void med;
  } else if (m.comparison) {
    const words = { less_visible_scalp: 'less than day one', about_same: 'about the same as day one', more_visible_scalp: 'more than day one', unclear: 'unclear' };
    measurementLine = `Visible scalp (${(m.comparison.photo?.view ?? 'same view').replace('_', ' ')}): ${words[m.comparison.result]} · confidence: ${m.comparison.confidence}`;
    confidence = m.comparison.confidence;
    nowPhoto = m.comparison.photo;
  } else if (m.closeup) {
    measurementLine = `Flakes ${m.closeup.flakes}/3 · redness ${m.closeup.redness}/3 · confidence: ${m.closeup.confidence}`;
    confidence = m.closeup.confidence;
    nowPhoto = m.closeup.photo;
  } else if (m.product) {
    const exp = m.product.expiry ?? journey.expiry;
    measurementLine = [m.product.batch ?? journey.batch ? `Batch ${m.product.batch ?? journey.batch}` : null, exp ? `expiry ${exp}` : null, `colour: ${COLOUR_WORD[m.product.colour]}`, `confidence: ${m.product.confidence}`].filter(Boolean).join(' · ');
    confidence = m.product.confidence;
    nowPhoto = m.product.photo;
    finding = [m.product.smellChanged ? 'smell changed' : 'smell unchanged', m.product.textureChanged ? 'texture changed' : 'texture unchanged'].join(' · ');
  } else if (m.worth?.health && journey.baseline.healthSnapshot) {
    const b = journey.baseline.healthSnapshot;
    const h = m.worth.health;
    const pct = Math.round(((h.avgSteps - b.avgSteps) / b.avgSteps) * 100);
    measurementLine = `Steps ≈ ${h.avgSteps.toLocaleString('en-IN')}/day (${b.avgSteps.toLocaleString('en-IN')} on day 1, ${pct >= 0 ? '+' : ''}${pct}%) · sleep ${h.sleepHours} h · demo health data`;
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
    hinglish: s.language === 'hinglish',
  };
  const tpl = templateCopy(v, ctx);
  let copy = tpl;
  let copySource: Answer['copySource'] = 'template';
  if (!v.safety) {
    const ai = await callAI('answer', buildCopyRequest(v, ctx, card, s.language), AnswerCopySchema);
    if (ai.data && ai.data.whatItMeans.length > 20) {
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
  const photos = [m.shed?.photo, m.comparison?.photo, m.closeup?.photo, m.product?.photo].filter(Boolean) as PhotoRef[];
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
    spoken: `${v.verdictLabel ?? VERDICT_WORDS[v.verdict]}. ${copy.whatItMeans} ${copy.nextStepLabel}.`,
  };

  if (v.safety) {
    // Safety: log nothing beyond the event type (PRD §11). No transcript, no audio.
    await recordInsight({ kind: 'doubt', week, doubtType: 'other' });
    return { ...answer, then: { markers: [] }, now: {}, whatItMeans: tpl.whatItMeans };
  }

  await d.transaction('rw', [d.doubts, d.answers, d.photos, d.shedCounts], async () => {
    if (photos.length) await d.photos.bulkPut(photos.map((p) => ({ ...p, journeyId: journey.id })));
    if (m.shed) await d.shedCounts.put({ id: uid('s_'), journeyId: journey.id, week, count: m.shed.count, range: m.shed.range, confidence: m.shed.confidence, blobId: m.shed.photo?.blobId, takenAt: new Date().toISOString() });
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
  if (v.ruleId === 'R7_no_change_honest' || (v.ruleId === 'R10_worth_it' && v.verdict === 'talk_to_doctor')) await recordInsight({ kind: 'routed', week });
  return answer;
}

function tips(v: VerdictResult, card: ProductCard) {
  if (v.effect?.tips?.length) return v.effect.tips;
  if (v.ruleId.startsWith('R1') || v.ruleId.startsWith('R2')) return card.storage;
  return undefined;
}

function buildCopyRequest(v: VerdictResult, ctx: Parameters<typeof templateCopy>[1], card: ProductCard, language: string) {
  return {
    verdict: v.verdict,
    verdictLabel: v.verdictLabel,
    ruleId: v.ruleId,
    week: ctx.week,
    product: card.name,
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
