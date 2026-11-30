'use client';
// Photo analyses — PRD §10.3 / §10.4. Vision LLM + in-browser segmentation, always with confidence.
import { callAI, imageToBase64 } from './ai/client';
import { CloseupSchema, CompareSchema, LabelSchema, ShedSchema, type LabelResult } from './ai/schemas';
import { PRODUCTS } from '@/content/products';
import { db } from './db';
import type { Comparison, Confidence, PhotoRef } from './types';

// Groq's free tier allows ~8k tokens/minute and images are billed by size, so photos that only need
// a visual trend go at 512 px (~830 tokens each). Labels keep 1024 px so small batch/expiry print stays legible.
const TREND_PX = 512;

export async function analyzeShed(blob: Blob) {
  const image = await imageToBase64(blob, TREND_PX);
  const r = await callAI('shed', { image }, ShedSchema);
  if (!r.data || !r.data.surfaceOk) return null;
  const [lo, hi] = r.data.range as [number, number];
  return { count: r.data.estimatedCount, range: [Math.min(lo, hi), Math.max(lo, hi)] as [number, number], confidence: r.data.confidence };
}

export async function analyzeCloseup(blob: Blob) {
  const image = await imageToBase64(blob, TREND_PX);
  const r = await callAI('closeup', { image }, CloseupSchema);
  return r.data;
}

export async function analyzeLabel(blob: Blob): Promise<LabelResult | null> {
  const image = await imageToBase64(blob);
  const r = await callAI('label', { image, products: PRODUCTS.map((p) => ({ id: p.id, name: p.name })) }, LabelSchema);
  if (!r.data) return null;
  if (r.data.productIdFromList && !PRODUCTS.some((p) => p.id === r.data!.productIdFromList)) r.data.productIdFromList = null;
  return r.data;
}

/**
 * Then vs now, same view only. Final finding = agreement of segmentation delta (±0.03) and LLM;
 * disagreement → about_same, low. Misaligned or lighting off by > 15% → low confidence.
 */
export async function analyzeCompare(dayOne: PhotoRef, now: PhotoRef, nowBlob: Blob): Promise<{ result: Comparison; confidence: Confidence; notes?: string; nowRatio?: number }> {
  const dayOneBlob = dayOne.blobId ? (await db().blobs.get(dayOne.blobId))?.blob : undefined;
  const aligned = (dayOne.capture.alignmentScore ?? 0) >= 0.8 && (now.capture.alignmentScore ?? 0) >= 0.8;
  const b0 = dayOne.capture.brightness || 0.5;
  const lightOk = Math.abs(now.capture.brightness - b0) / b0 <= 0.15;

  let segResult: Comparison | null = null;
  let nowRatio: number | undefined;
  try {
    const { visibleScalpRatio } = await import('./cv/segment');
    nowRatio = (await visibleScalpRatio(nowBlob, now.view)) ?? undefined;
    const thenRatio = dayOne.analysis?.visibleScalpRatio ?? (dayOneBlob ? (await visibleScalpRatio(dayOneBlob, dayOne.view)) ?? undefined : undefined);
    if (nowRatio !== undefined && thenRatio !== undefined) {
      const delta = nowRatio - thenRatio;
      segResult = delta <= -0.03 ? 'less_visible_scalp' : delta >= 0.03 ? 'more_visible_scalp' : 'about_same';
    }
  } catch {
    segResult = null;
  }

  let llm: { comparison: Comparison; confidence: Confidence; notes: string } | null = null;
  if (dayOneBlob) {
    const [a, b] = await Promise.all([imageToBase64(dayOneBlob, TREND_PX), imageToBase64(nowBlob, TREND_PX)]);
    const r = await callAI('compare', { dayOne: a, today: b, view: now.view, metrics: { aligned, lightOk, segResult } }, CompareSchema);
    llm = r.data;
  }

  const cap = (c: Confidence): Confidence => (aligned && lightOk ? c : 'low');
  if (segResult && llm && llm.comparison !== 'unclear') {
    if (segResult === llm.comparison) return { result: segResult, confidence: cap(llm.confidence === 'low' ? 'medium' : llm.confidence), notes: llm.notes, nowRatio };
    return { result: 'about_same', confidence: 'low', notes: 'The two checks disagreed, so this is a cautious reading.', nowRatio };
  }
  if (segResult) return { result: segResult, confidence: cap('medium'), nowRatio };
  if (llm) return { result: llm.comparison, confidence: cap(llm.confidence), notes: llm.notes, nowRatio };
  return { result: 'unclear', confidence: 'low', nowRatio };
}
