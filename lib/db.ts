// IndexedDB via Dexie — everything stays on this device (PRD §8, §11).
import Dexie, { type Table } from 'dexie';
import type {
  Answer,
  BlobRow,
  Doubt,
  InsightEvent,
  Journey,
  PhotoRef,
  QualityReport,
  QuitEvent,
  ShedCount,
} from './types';

export class ThrivepalDB extends Dexie {
  journeys!: Table<Journey, string>;
  doubts!: Table<Doubt, string>;
  answers!: Table<Answer, string>;
  photos!: Table<PhotoRef, string>;
  shedCounts!: Table<ShedCount, string>;
  quitEvents!: Table<QuitEvent, string>;
  qualityReports!: Table<QualityReport, string>;
  blobs!: Table<BlobRow, string>;
  settings!: Table<{ key: string; value: unknown }, string>;
  insightEvents!: Table<InsightEvent, string>;

  constructor() {
    super('thrivepal');
    this.version(1).stores({
      journeys: 'id, isSample, personaId',
      doubts: 'id, journeyId, week',
      answers: 'id, journeyId, week, createdAt',
      photos: 'id, journeyId, view, week',
      shedCounts: 'id, journeyId, week',
      quitEvents: 'id, journeyId',
      qualityReports: 'id, batch, productId',
      blobs: 'id',
      settings: 'key',
      insightEvents: 'id, kind',
    });
  }
}

let _db: ThrivepalDB | null = null;
export function db(): ThrivepalDB {
  if (typeof window === 'undefined') throw new Error('db() is browser-only');
  if (!_db) _db = new ThrivepalDB();
  return _db;
}

export const uid = (prefix = '') =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export async function putBlob(blob: Blob, id = uid('b_')): Promise<string> {
  await db().blobs.put({ id, blob, type: blob.type, createdAt: new Date().toISOString() });
  return id;
}

export async function getBlobUrl(id?: string): Promise<string | undefined> {
  if (!id) return undefined;
  const row = await db().blobs.get(id);
  return row ? URL.createObjectURL(row.blob) : undefined;
}

/** Delete everything on this device (PRD §7.10). */
export async function deleteEverything(): Promise<void> {
  const d = db();
  await d.delete();
  _db = null;
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {}
}
