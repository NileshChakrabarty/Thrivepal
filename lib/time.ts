// Week + date utilities. Pure functions take `now` explicitly so they are testable.
const DAY = 86_400_000;

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse YYYY-MM-DD (or full ISO) as a local calendar date at midnight. */
export function parseDate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function daysBetween(a: string | Date, b: string | Date): number {
  const da = typeof a === 'string' ? parseDate(a) : new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const db = typeof b === 'string' ? parseDate(b) : new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db.getTime() - da.getTime()) / DAY);
}

/** Week number on treatment: day 0–6 → week 0, day 7–13 → week 1, … never negative. */
export function weekOf(startDate: string, now: Date): number {
  return Math.max(0, Math.floor(daysBetween(startDate, now) / 7));
}

export function addDays(d: Date | string, n: number): Date {
  const base = typeof d === 'string' ? parseDate(d) : new Date(d);
  base.setDate(base.getDate() + n);
  return base;
}

export function startDateForWeek(week: number, now: Date, extraDays = 2): string {
  return toISODate(addDays(now, -(week * 7 + extraDays)));
}

/** "Week 6 of 24" — capped display, but never hides that he's past the course. */
export function weekLabel(week: number, courseWeeks: number): string {
  return `Week ${week} of ${courseWeeks}`;
}

/** Is a YYYY-MM expiry in the past relative to now? Expiry means end of that month. */
export function isExpired(expiry: string | undefined | null, now: Date): boolean {
  if (!expiry) return false;
  const m = /^(\d{4})-(\d{2})/.exec(expiry);
  if (!m) return false;
  const endOfMonth = new Date(Number(m[1]), Number(m[2]), 0, 23, 59, 59);
  return now.getTime() > endOfMonth.getTime();
}

export function formatDate(s: string): string {
  const d = parseDate(s);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMonth(expiry: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(expiry);
  if (!m) return expiry;
  return new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}
