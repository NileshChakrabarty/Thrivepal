// IndexedDB via Dexie — the device cache. For signed-in users every change is also queued for the server
// (lib/sync): hooks below catch all writes; examples never leave the device.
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
} from '@/lib/types';
import { SYNCED } from '@/lib/sync/protocol';
import { queueBlob, queueRow } from '@/lib/sync/outbox';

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
    for (const name of SYNCED) {
      const t = this.table(name);
      t.hook('creating', (pk, obj) => { queueRow(name, String(pk ?? (obj as { id: string }).id), obj); });
      t.hook('updating', (_mods, pk, obj) => { queueRow(name, String(pk), obj); });
      t.hook('deleting', (pk, obj) => { queueRow(name, String(pk), obj); });
    }
    this.blobs.hook('creating', (pk, obj) => { queueBlob(String(pk ?? obj.id)); });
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

/** A photo or voice note: from this device, or (signed in, other device) downloaded once from your account. */
export async function getBlob(id?: string): Promise<Blob | undefined> {
  if (!id) return undefined;
  const row = await db().blobs.get(id);
  if (row) return row.blob;
  const { fetchMedia } = await import('@/lib/sync/client');
  return fetchMedia(id);
}

export async function getBlobUrl(id?: string): Promise<string | undefined> {
  const b = await getBlob(id);
  return b ? URL.createObjectURL(b) : undefined;
}

/** Delete everything on this device (PRD §7.10). Server data is deleted separately (lib/sync/client). */
export async function deleteEverything(): Promise<void> {
  const d = db();
  await d.delete();
  _db = null;
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {}
}
