import VOICES from '@/public/audio/manifest.json';
// Sample journeys — fully precomputed, no network AI (PRD §12).
// Copy is hand-written; verdicts are still produced by the deterministic engine so they can't drift.
import type { Answer, Confidence, DoubtType, Illustration, Journey, PhotoRef, ShedCount } from '@/lib/types';
import { getProduct } from '@/content/products';
import { decideVerdict, type VerdictInput } from '@/lib/answers/verdict';
import { startDateForWeek, toISODate, addDays } from '@/lib/utils/time';
import { seededWaveform } from '@/lib/utils/wave';
import kabir from './kabir.json';
import arjun from './arjun.json';
import rohan from './rohan.json';
import dev from './dev.json';

interface PersonaCopy {
  whereYouAre: string;
  whatItMeans: string;
  nextStepLabel: string;
  nowQuote?: string;
  photoId?: string;
  finding?: string;
  measurementLine?: string;
  confidence?: string;
}
interface PersonaDoubt {
  id: string;
  week: number;
  text: string;
  audioSrc?: string;
  doubtType: string;
  inputs: Partial<VerdictInput>;
  copy: PersonaCopy;
}
export interface PersonaData {
  id: string;
  name: string;
  age: number;
  label: string;
  banner: string; // "week 5 of minoxidil" — shown in the example banner
  productId: string;
  alsoUsing?: string[];
  week: number;
  portrait: { variant: string };
  journey: {
    packDays: number;
    doseFrequency?: string;
    batch?: string;
    expiry?: string;
    refillWeeks: number[];
    baseline: {
      transcript: string;
      audioSrc?: string;
      markers: { label: string; dimension: string }[];
      healthSnapshot?: { avgSteps: number; sleepHours: number; workoutsPer2Weeks: number };
    };
  };
  health?: { avgSteps: number; sleepHours: number; workoutsPer2Weeks: number; workoutsSinceWeek2?: number };
  photos: { id: string; view: string; week: number; illustration: Illustration }[];
  shedCounts: { week: number; count: number; range: number[]; confidence: string }[];
  history: PersonaDoubt[];
  doubt: PersonaDoubt;
}

export const PERSONAS = [kabir, arjun, rohan, dev] as unknown as PersonaData[];
export const PERSONA_IDS = PERSONAS.map((p) => p.id);

export function getPersona(id: string): PersonaData | undefined {
  return PERSONAS.find((p) => p.id === id);
}

/** Natural-voice recordings only (scripts/story-audio.mjs writes public/audio/manifest.json). No robotic voices. */
export const naturalAudio = (key: string) => ((VOICES as Record<string, unknown>)[key] ? `/audio/${key}.m4a` : undefined);

export const sampleJourneyId = (personaId: string) => `sample-${personaId}`;
export const sampleAnswerId = (personaId: string, doubtId: string) => `sample-${personaId}-${doubtId}`;

export interface PersonaBundle {
  journey: Journey;
  photos: PhotoRef[];
  shedCounts: ShedCount[];
  answers: Answer[];
  preparedAnswer: Answer;
  preparedDoubt: PersonaDoubt;
}

export function buildPersona(id: string, now: Date = new Date()): PersonaBundle {
  const p = getPersona(id);
  if (!p) throw new Error(`Unknown persona ${id}`);
  const card = getProduct(p.productId);
  const journeyId = sampleJourneyId(p.id);
  const startDate = startDateForWeek(p.week, now);
  const dateAtWeek = (w: number, extra = 1) => addDays(startDate, w * 7 + extra).toISOString();

  const photos: PhotoRef[] = p.photos.map((ph) => ({
    id: ph.id,
    journeyId,
    view: ph.view,
    week: ph.week,
    takenAt: dateAtWeek(ph.week),
    illustration: ph.illustration,
    capture: { brightness: 0.55, sharpness: 0.8, alignmentScore: ph.week === 16 ? 0.72 : 0.9 },
  }));

  const journey: Journey = {
    id: journeyId,
    isSample: true,
    personaId: p.id,
    productId: p.productId,
    alsoUsing: p.alsoUsing,
    batch: p.journey.batch,
    expiry: p.journey.expiry,
    startDate,
    doseFrequency: p.journey.doseFrequency as Journey['doseFrequency'],
    packDays: p.journey.packDays,
    refillDates: p.journey.refillWeeks.map((w) => toISODate(addDays(startDate, w * 7 - 1))),
    lastRefillDate: p.journey.refillWeeks.length
      ? toISODate(addDays(startDate, p.journey.refillWeeks[p.journey.refillWeeks.length - 1] * 7 - 1))
      : undefined,
    baseline: {
      transcript: p.journey.baseline.transcript,
      audioSrc: naturalAudio(`${p.id}-day1`),
      waveform: seededWaveform(p.id.length * 97 + 13, 44),
      markers: p.journey.baseline.markers.map((m, i) => ({ id: `${p.id}-m${i}`, ...m })),
      photos: photos.filter((ph) => ph.week === 0),
      healthSnapshot: p.journey.baseline.healthSnapshot,
    },
    nudgesOn: true,
    createdAt: startDate,
  };

  const shedCounts: ShedCount[] = p.shedCounts.map((s, i) => ({
    id: `${p.id}-shed${i}`,
    journeyId,
    week: s.week,
    count: s.count,
    range: s.range as [number, number],
    confidence: s.confidence as Confidence,
    takenAt: dateAtWeek(s.week),
  }));

  const day1Photo = photos.find((ph) => ph.week === 0);
  const toAnswer = (d: PersonaDoubt): Answer => {
    const v = decideVerdict({ week: d.week, card, doubtType: d.doubtType as DoubtType, ...d.inputs });
    return {
      id: sampleAnswerId(p.id, d.id),
      journeyId,
      doubtId: `${p.id}-doubt-${d.id}`,
      week: d.week,
      createdAt: dateAtWeek(d.week, d === p.doubt ? 2 : 3),
      verdict: v.verdict,
      verdictLabel: v.verdictLabel,
      ruleId: v.ruleId,
      then: {
        quote: firstSentence(p.journey.baseline.transcript),
        markers: p.journey.baseline.markers.map((m) => m.label),
        photoId: day1Photo?.id,
      },
      now: {
        quote: d.copy.nowQuote ?? d.text,
        finding: d.copy.finding,
        photoId: d.copy.photoId,
        measurementLine: d.copy.measurementLine,
        confidence: d.copy.confidence as Confidence | undefined,
      },
      whereYouAre: d.copy.whereYouAre,
      whatItMeans: d.copy.whatItMeans,
      nextStep: { label: d.copy.nextStepLabel, action: v.action, checkAtWeek: v.checkAtWeek },
      tips: v.effect?.tips ?? (v.ruleId === 'R2_product_ok' ? card.storage : undefined),
      batch: d.doubtType === 'product_issue' ? p.journey.batch : undefined,
      copySource: 'precomputed',
    };
  };

  const answers = p.history.map(toAnswer);
  const preparedAnswer = toAnswer(p.doubt);
  return { journey, photos, shedCounts, answers: [...answers, preparedAnswer], preparedAnswer, preparedDoubt: p.doubt };
}

function firstSentence(t: string): string {
  return t.split(/(?<=[.!?])\s+/)[0];
}
