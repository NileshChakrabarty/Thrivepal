'use client';
// The bell: only things worth his attention, worked out from his own data — never marketing, never streaks.
//  • a check-in I promised is due (or is next week)
//  • a pack is running low / may have run out / no order logged yet
//  • he has reached the week a treatment can be fairly judged
// Titles never name the product (discreet mode hides the body, where the name goes).
// "Seen" is remembered on this device so the dot only shows for something new.
import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { db } from '@/lib/data/db';
import { appNow, useSettings } from '@/lib/data/settings';
import { weekOf } from '@/lib/utils/time';
import { findProduct } from '@/content/products';
import { treatmentShort } from '@/content/catalog';
import { nextCheckWeek } from '@/lib/answers/verdict';
import { daysOfSupplyLeft, shouldRefillEarly } from '@/lib/utils/supply';
import type { Journey } from '@/lib/types';

export type Note = { id: string; kind: 'checkin' | 'refill' | 'judge'; title: string; body: string; href: string; journeyId: string; urgent?: boolean };

const SEEN = 'tp-seen-notes';
const listeners = new Set<() => void>();
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };
let seenCache: string[] | null = null;
const seen = () => (seenCache ??= readSeen());
export function markSeen(ids: string[]) {
  const next = [...new Set([...seen(), ...ids])].slice(-200);
  seenCache = next;
  try { localStorage.setItem(SEEN, JSON.stringify(next)); } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const EMPTY: string[] = [];

/** Notes for the treatments he's on (or the example he's looking at), newest concern first. */
export function useNotifications(active?: Journey | null) {
  useSettings(); // re-run when demo time moves
  const seenIds = useSyncExternalStore(subscribe, seen, () => EMPTY);
  const notes = useLiveQuery(async () => {
    const all = await db().journeys.toArray();
    const mine = active?.isSample ? [active] : all.filter((j) => !j.isSample);
    const now = appNow();
    const out: Note[] = [];
    for (const j of mine) {
      const card = findProduct(j.productId);
      if (!card) continue;
      const name = treatmentShort(j, card);
      const week = weekOf(j.startDate, now);
      const answers = (await db().answers.where('journeyId').equals(j.id).sortBy('createdAt')).filter((a) => !a.safety);
      const last = answers[answers.length - 1];
      const promised = last?.nextStep.checkAtWeek;
      const checkAt = promised && promised > (last?.week ?? 0) ? promised : nextCheckWeek(card, week);
      const judging = week >= card.judgeAtWeek && week < card.judgeAtWeek + 3 && (!last || last.week < card.judgeAtWeek);
      if (judging)
        out.push({ id: `judge-${j.id}`, kind: 'judge', journeyId: j.id, href: '/', urgent: true, title: `Week ${card.judgeAtWeek}: a fair time to judge`, body: `You’ve given ${name} a proper try. Tell me how it’s going, and I’ll compare it with your first day.` });
      else if (week >= checkAt && (!last || last.week < checkAt))
        out.push({ id: `check-${j.id}-${checkAt}`, kind: 'checkin', journeyId: j.id, href: '/', urgent: true, title: `Week ${week}: time for your check-in`, body: promised ? `I said I’d check in at week ${checkAt}. How’s ${name} going?` : `A good week to tell me how ${name} is going.` });
      else if (checkAt - week === 1)
        out.push({ id: `soon-${j.id}-${checkAt}`, kind: 'checkin', journeyId: j.id, href: '/progress', title: 'Check-in next week', body: `Week ${checkAt} for ${name}. Nothing to do yet.` });

      const standardDose = card.doseOptions?.includes('twice') ? 'twice' : 'once';
      const left = daysOfSupplyLeft({ startDate: j.startDate, lastRefillDate: j.lastRefillDate, packDays: j.packDays, doseFrequency: j.doseFrequency, standardDose }, now);
      if (!j.lastRefillDate && left <= 0)
        out.push({ id: `order-${j.id}`, kind: 'refill', journeyId: j.id, href: '/decide?mode=refill', title: 'When did you last order?', body: `Tell me once for ${name}, and I’ll remind you before it runs out.` });
      else if (left <= 0)
        out.push({ id: `out-${j.id}-${j.lastRefillDate}`, kind: 'refill', journeyId: j.id, href: '/decide?mode=refill', urgent: true, title: 'You may have run out', body: `${name}: reorder, or tell me you already have a new pack.` });
      else if (shouldRefillEarly(left))
        out.push({ id: `low-${j.id}-${j.lastRefillDate ?? j.startDate}`, kind: 'refill', journeyId: j.id, href: '/decide?mode=refill', title: `About ${left} days left`, body: `${name}: delivery takes a few days, so now is a good time.` });

    }
    return out.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  }, [active?.id, active?.isSample]);
  const list = notes ?? [];
  return { notes: list, unread: list.filter((n) => !seenIds.includes(n.id)).length, loaded: notes !== undefined };
}
