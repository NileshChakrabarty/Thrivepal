import { daysBetween, parseDate } from '@/lib/utils/time';

export interface SupplyInput {
  startDate: string;
  lastRefillDate?: string;
  packDays: number;
  doseFrequency?: 'once' | 'twice';
  /** packDays assume the card's standard dose (once daily unless stated). */
  standardDose?: 'once' | 'twice';
}

/**
 * Days of supply left from the most recent pack.
 * A pack sized for once-daily use lasts half as long at twice daily.
 */
export function daysOfSupplyLeft(s: SupplyInput, now: Date): number {
  const from = s.lastRefillDate ?? s.startDate;
  const standard = s.standardDose ?? 'once';
  let effectiveDays = s.packDays;
  if (s.doseFrequency === 'twice' && standard === 'once') effectiveDays = s.packDays / 2;
  if (s.doseFrequency === 'once' && standard === 'twice') effectiveDays = s.packDays * 2;
  const used = Math.max(0, daysBetween(from, now));
  return Math.max(0, Math.round(effectiveDays - used));
}

/** Refill-early warning when supply would run out before a courier could arrive (+ a 3-day cushion). */
export function shouldRefillEarly(daysLeft: number, courierDelayDays = 6): boolean {
  return daysLeft <= courierDelayDays + 3;
}

/**
 * Adherence estimate from refill gaps: days covered by packs ÷ days elapsed.
 * Each refill is assumed to start when bought; a late refill creates a gap.
 */
export function estimateAdherence(
  startDate: string,
  refillDates: string[],
  packDays: number,
  now: Date,
): { ratio: number; gapDays: number; label: 'high' | 'medium' | 'low' } {
  const elapsed = Math.max(1, daysBetween(startDate, now));
  const purchases = [startDate, ...refillDates].map((d) => parseDate(d).getTime()).sort((a, b) => a - b);
  let gapDays = 0;
  for (let i = 1; i < purchases.length; i++) {
    const coveredUntil = purchases[i - 1] + packDays * 86_400_000;
    const gap = Math.round((purchases[i] - coveredUntil) / 86_400_000);
    if (gap > 0) gapDays += gap;
  }
  const lastCoverEnd = purchases[purchases.length - 1] + packDays * 86_400_000;
  const tailGap = Math.round((now.getTime() - lastCoverEnd) / 86_400_000);
  if (tailGap > 0) gapDays += tailGap;
  const ratio = Math.max(0, Math.min(1, (elapsed - gapDays) / elapsed));
  const label = ratio >= 0.9 ? 'high' : ratio >= 0.7 ? 'medium' : 'low';
  return { ratio, gapDays, label };
}
