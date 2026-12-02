import { describe, expect, it } from 'vitest';
import { weekOf, daysBetween, isExpired, startDateForWeek, toISODate } from '@/lib/utils/time';
import { daysOfSupplyLeft, estimateAdherence, shouldRefillEarly } from '@/lib/utils/supply';

const now = new Date(2026, 10, 30); // 30 Nov 2026

describe('week calculation', () => {
  it('day 0–6 is week 0, day 7 is week 1', () => {
    expect(weekOf('2026-11-30', now)).toBe(0);
    expect(weekOf('2026-11-24', now)).toBe(0);
    expect(weekOf('2026-11-23', now)).toBe(1);
  });
  it('week 6 after 42–48 days', () => {
    expect(weekOf(toISODate(new Date(2026, 9, 19)), now)).toBe(6);
  });
  it('never negative for future start dates', () => {
    expect(weekOf('2026-12-10', now)).toBe(0);
  });
  it('startDateForWeek round-trips', () => {
    for (const w of [0, 3, 5, 8, 20]) expect(weekOf(startDateForWeek(w, now), now)).toBe(w);
  });
  it('daysBetween across a month boundary', () => {
    expect(daysBetween('2026-10-31', '2026-11-30')).toBe(30);
  });
});

describe('expiry', () => {
  it('expiry is the end of the stated month', () => {
    expect(isExpired('2026-11', now)).toBe(false);
    expect(isExpired('2026-10', now)).toBe(true);
    expect(isExpired('2027-08', now)).toBe(false);
    expect(isExpired(undefined, now)).toBe(false);
  });
});

describe('supply', () => {
  it('counts down from the last refill', () => {
    expect(daysOfSupplyLeft({ startDate: '2026-11-09', packDays: 30 }, now)).toBe(9);
    expect(daysOfSupplyLeft({ startDate: '2026-09-01', lastRefillDate: '2026-11-20', packDays: 30 }, now)).toBe(20);
  });
  it('twice daily halves a once-daily pack; once daily doubles a twice-daily pack', () => {
    expect(daysOfSupplyLeft({ startDate: '2026-11-30', packDays: 30, doseFrequency: 'twice', standardDose: 'once' }, now)).toBe(15);
    expect(daysOfSupplyLeft({ startDate: '2026-11-30', packDays: 30, doseFrequency: 'once', standardDose: 'twice' }, now)).toBe(60);
  });
  it('never negative', () => {
    expect(daysOfSupplyLeft({ startDate: '2026-01-01', packDays: 30 }, now)).toBe(0);
  });
  it('refill-early threshold uses courier delay + 3 days', () => {
    expect(shouldRefillEarly(9, 6)).toBe(true);
    expect(shouldRefillEarly(10, 6)).toBe(false);
    expect(shouldRefillEarly(6, 2)).toBe(false);
  });
  it('adherence: on-time refills are high, gaps lower it', () => {
    const onTime = estimateAdherence('2026-09-01', ['2026-10-01', '2026-10-31'], 30, now);
    expect(onTime.gapDays).toBe(0);
    expect(onTime.label).toBe('high');
    const late = estimateAdherence('2026-08-01', ['2026-09-20'], 30, now);
    expect(late.gapDays).toBeGreaterThan(20);
    expect(late.label).not.toBe('high');
  });
});
