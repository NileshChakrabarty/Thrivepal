// ~300 synthetic, anonymised events for /insights (PRD §7.9). Deterministic: same seed → same data.
// Dates are relative to load time so "this week" stays meaningful in a demo.
import type { DoubtType, InsightEvent, QuitReason } from '@/lib/types';
import { mulberry32 } from '@/lib/utils/wave';

const DAY = 86_400_000;

function pickWeighted<T>(rnd: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [v, w] of items) {
    if ((r -= w) <= 0) return v;
  }
  return items[items.length - 1][0];
}

function doubtWeights(week: number): [DoubtType, number][] {
  return [
    ['shedding_increase', week >= 2 && week <= 8 ? 9 : 1.2],
    ['no_change', week >= 6 ? 4 + (week >= 12 ? 3 : 0) : 0.6],
    ['side_effect', week <= 4 ? 4 : 1],
    ['worth_it', week % 4 === 0 || week % 4 === 3 ? 4 : 1.2],
    ['product_issue', 0.8],
    ['rumour', 1.6],
    ['other', 0.6],
  ];
}

export function generateSeed(now = Date.now(), seed = 20261130): InsightEvent[] {
  const rnd = mulberry32(seed);
  const out: InsightEvent[] = [];
  let n = 0;
  const id = () => `seed-${n++}`;
  const at = (maxDaysAgo: number, minDaysAgo = 0) => new Date(now - (minDaysAgo + rnd() * (maxDaysAgo - minDaysAgo)) * DAY).toISOString();

  // Where doubt happens — weighted toward weeks 3–6
  const weekWeights: [number, number][] = Array.from({ length: 25 }, (_, w) => [w, w >= 3 && w <= 6 ? 10 : w >= 2 && w <= 8 ? 6 : w >= 10 && w <= 12 ? 4 : w === 16 ? 4 : 1.5]);
  for (let i = 0; i < 160; i++) {
    const week = pickWeighted(rnd, weekWeights);
    out.push({ id: id(), kind: 'doubt', week, doubtType: pickWeighted(rnd, doubtWeights(week)), at: at(90) });
  }

  // Why people leave
  const reasons: [QuitReason, number][] = [
    ['too_early', 30], ['money', 20], ['not_working', 15], ['switching_brand', 13], ['side_effect', 12], ['need_over', 6], ['other', 4],
  ];
  for (let i = 0; i < 60; i++) {
    const reason = pickWeighted(rnd, reasons);
    const week = reason === 'need_over' ? 4 + Math.floor(rnd() * 8) : reason === 'not_working' ? 14 + Math.floor(rnd() * 8) : 2 + Math.floor(rnd() * 10);
    const switchedSameDrug = reason === 'switching_brand' || (reason === 'too_early' && rnd() < 0.4);
    out.push({ id: id(), kind: 'quit', week, reason, switchedSameDrug, at: at(90) });
  }

  // Moments saved: reported shedding in weeks 2–8 and continued
  for (let i = 0; i < 40; i++) out.push({ id: id(), kind: 'saved', week: 2 + Math.floor(rnd() * 7), at: at(90) });

  // Non-responders routed to doctors
  for (let i = 0; i < 18; i++) out.push({ id: id(), kind: 'routed', week: 16 + Math.floor(rnd() * 8), at: at(90) });

  // Batch alerts
  const batches: [string, string, number, number, number][] = [
    // batch, product, count, maxDaysAgo, minDaysAgo
    ['GX2611', 'minoxidil-5', 2, 6, 1],
    ['MX2408', 'minoxidil-5', 3, 40, 20],
    ['SA1907', 't-booster', 1, 30, 10],
    ['KT0912', 'keto-shampoo', 2, 60, 35],
    ['BG3301', 'biotin-gummies', 1, 80, 50],
  ];
  for (const [batch, productId, count, max, min] of batches) {
    for (let i = 0; i < count; i++) out.push({ id: id(), kind: 'batch', batch, productId, at: at(max, min) });
  }

  // Treatment gap days from late refills
  for (let i = 0; i < 30; i++) out.push({ id: id(), kind: 'gap', days: 2 + Math.floor(rnd() * rnd() * 22), at: at(90) });

  // Reorders sent to manmatters.com, and how many days of pack were left when he tapped
  for (let i = 0; i < 46; i++) out.push({ id: id(), kind: 'reorder', productId: ['minoxidil-5', 'minoxidil-5', 'biotin-gummies', 't-booster', 'keto-shampoo'][i % 5], daysLeft: Math.round(-3 + rnd() * 14), at: at(90) });

  return out;
}

let _seed: InsightEvent[] | null = null;
/** Lazily generated relative to first use (keeps Date.now() out of prerendering). */
export function seedEvents(): InsightEvent[] {
  return (_seed ??= generateSeed());
}
