'use client';
import { useLiveQuery } from 'dexie-react-hooks';
import { buildPersona, sampleJourneyId } from '@/content/personas';
import { findProduct } from '@/content/products';
import { seedEvents } from '@/content/insights-seed';
import { db, uid } from '@/lib/data/db';
import { appNow, getSettings, setSettings, useSettings } from '@/lib/data/settings';
import { weekOf } from '@/lib/utils/time';
import type { Answer, DoubtType, InsightEvent, Journey, PhotoRef, QualityReport } from '@/lib/types';

export function useActiveJourney() {
  const { activeJourneyId, timeOffsetDays } = useSettings();
  const journey = useLiveQuery(async () => {
    const active = activeJourneyId ? await db().journeys.get(activeJourneyId) : undefined;
    if (active) return active;
    // No (or a missing) active treatment: fall back to his most recent one, so he never lands on setup by mistake.
    const own = (await db().journeys.toArray()).filter((j) => !j.isSample).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return own[0] ?? null;
  }, [activeJourneyId]);
  const card = journey ? findProduct(journey.productId) : undefined;
  // timeOffsetDays participates so "advance time" re-renders
  const week = journey ? weekOf(journey.startDate, appNow()) : 0;
  return { journey, card, week, loading: journey === undefined, timeOffsetDays };
}

/** Set by setup when a treatment is added, read once by Home ("Added … Using anything else?"). */
export const JUST_ADDED = 'tp-just-added';

/** All his own treatments (not examples), newest first. */
export function useMyJourneys() {
  return useLiveQuery(async () => (await db().journeys.toArray()).filter((j) => !j.isSample).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), []);
}

/** Make a treatment the one Home, Refill, Photos and Answers are about. */
export function switchTreatment(id: string) {
  setSettings({ activeJourneyId: id });
}

export function useAnswers(journeyId?: string) {
  return useLiveQuery(
    async () => (journeyId ? (await db().answers.where('journeyId').equals(journeyId).sortBy('createdAt')) : []),
    [journeyId],
  );
}

export function usePhotos(journeyId?: string) {
  return useLiveQuery(async () => (journeyId ? await db().photos.where('journeyId').equals(journeyId).toArray() : []), [journeyId]);
}

/** Load a persona into IndexedDB and make it the active journey. Pure local work — no network. */
export async function startSample(personaId: string): Promise<Answer> {
  const bundle = buildPersona(personaId, appNow());
  const d = db();
  const jid = sampleJourneyId(personaId);
  await d.transaction('rw', [d.journeys, d.photos, d.shedCounts, d.answers, d.insightEvents], async () => {
    await d.photos.where('journeyId').equals(jid).delete();
    await d.shedCounts.where('journeyId').equals(jid).delete();
    await d.answers.where('journeyId').equals(jid).delete();
    await d.journeys.put(bundle.journey);
    await d.photos.bulkPut(bundle.photos);
    await d.shedCounts.bulkPut(bundle.shedCounts);
    await d.answers.bulkPut(bundle.answers);
    const evId = `session-sample-${personaId}`;
    await d.insightEvents.put({
      id: evId,
      kind: 'doubt',
      week: bundle.preparedAnswer.week,
      doubtType: bundle.preparedDoubt.doubtType as DoubtType,
      at: new Date().toISOString(),
      session: true,
    } as InsightEvent);
  });
  setSettings({ activeJourneyId: jid });
  return bundle.preparedAnswer;
}

/** Leave the example and remove its records from this device (QA-11). Insight events stay for the For Mosaic view. */
export async function exitSample() {
  const d = db();
  const own = (await d.journeys.toArray()).find((j) => !j.isSample);
  setSettings({ activeJourneyId: own?.id ?? null });
  const isSample = (id?: string) => String(id ?? '').startsWith('sample-');
  await d.transaction('rw', [d.journeys, d.photos, d.shedCounts, d.answers, d.doubts], async () => {
    await d.journeys.filter((x) => x.isSample || isSample(x.id)).delete();
    await d.photos.filter((x) => isSample(x.journeyId)).delete();
    await d.shedCounts.filter((x) => isSample(x.journeyId)).delete();
    await d.answers.filter((x) => isSample(x.journeyId)).delete();
    await d.doubts.filter((x) => isSample(x.journeyId)).delete();
  });
  return own;
}

export async function recordInsight(ev: Omit<InsightEvent, 'id' | 'at' | 'session'> & Record<string, unknown>) {
  await db().insightEvents.put({ ...(ev as object), id: uid('ev_'), at: new Date().toISOString(), session: true } as InsightEvent);
}

/** Report a batch (simulated). Returns how many similar reports exist this week (seed + session). */
export async function reportBatch(j: Journey, extra?: Partial<QualityReport>): Promise<{ similar: number }> {
  const batch = j.batch ?? extra?.batch;
  const report: QualityReport = {
    id: uid('qr_'),
    journeyId: j.id,
    productId: j.productId,
    batch,
    expiry: j.expiry,
    colour: extra?.colour ?? 'unknown',
    smellChanged: extra?.smellChanged,
    textureChanged: extra?.textureChanged,
    createdAt: new Date().toISOString(),
  };
  await db().qualityReports.put(report);
  if (batch) await recordInsight({ kind: 'batch', batch, productId: j.productId });
  const weekAgo = Date.now() - 7 * 86_400_000;
  const similar = seedEvents().filter((e) => e.kind === 'batch' && e.batch === batch && Date.parse(e.at) > weekAgo).length;
  return { similar };
}

export function photoById(photos: PhotoRef[] | undefined, id?: string) {
  return id ? photos?.find((p) => p.id === id) : undefined;
}

export function currentWeek(j: Journey) {
  return weekOf(j.startDate, appNow());
}

export function isSampleActive() {
  return getSettings().activeJourneyId?.startsWith('sample-') ?? false;
}
