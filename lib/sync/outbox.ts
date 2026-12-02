// Outbox of local changes waiting to reach the server. Fed by Dexie hooks (lib/data/db.ts), so every write in the
// app is captured without touching the screens. Persisted in localStorage so changes made offline, or just
// before a reload, are still sent later. Records of examples are never queued.
import { isExampleRecord, isSyncedBlobId, type SyncedTable } from './protocol';

export type Entry = { kind: 'row'; table: SyncedTable; id: string; seq: number } | { kind: 'blob'; id: string; seq: number } | { kind: 'blobdel'; id: string; seq: number };
const KEY = 'tp-outbox';
let seq = Date.now();
let suppressed = 0;
let scheduler: (() => void) | null = null;

const keyOf = (e: Pick<Entry, 'kind' | 'id'> & { table?: string }) => (e.kind === 'row' ? `${e.table}:${e.id}` : `${e.kind}:${e.id}`);

export function readOutbox(): Entry[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as Entry[]; } catch { return []; }
}
function write(list: Entry[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
}

type NewEntry = { kind: 'row'; table: SyncedTable; id: string } | { kind: 'blob'; id: string } | { kind: 'blobdel'; id: string };
function enqueue(e: NewEntry) {
  if (suppressed > 0 || typeof window === 'undefined') return;
  const entry = { ...e, seq: ++seq } as Entry;
  const list = readOutbox().filter((x) => keyOf(x) !== keyOf(entry));
  list.push(entry);
  write(list);
  scheduler?.();
}

/** Remove entries that were sent — unless they changed again meanwhile (newer seq). */
export function ack(sent: Entry[]) {
  const done = new Map(sent.map((e) => [keyOf(e), e.seq]));
  write(readOutbox().filter((x) => done.get(keyOf(x)) !== x.seq));
}

export const clearOutbox = () => write([]);
export const onOutboxChange = (fn: () => void) => { scheduler = fn; };

/** Writes made while applying server data must not echo back to the server. */
export async function withoutSync<T>(fn: () => Promise<T>): Promise<T> {
  suppressed++;
  try { return await fn(); } finally { suppressed--; }
}

export const queueRow = (table: SyncedTable, id: string, row?: unknown) => {
  if (isExampleRecord(row as { id?: string; journeyId?: string } | undefined) || id.startsWith('sample-')) return;
  enqueue({ kind: 'row', table, id });
};
export const queueBlob = (id: string) => { if (isSyncedBlobId(id)) enqueue({ kind: 'blob', id }); };
/** Remove a photo or voice note from his account. Goes through the same queue as uploads, after them, so an upload
 *  still on its way can never bring a deleted file back. */
export const queueBlobDelete = (id: string) => {
  if (!isSyncedBlobId(id)) return;
  write(readOutbox().filter((x) => !(x.kind === 'blob' && x.id === id))); // not uploaded yet: no need to
  enqueue({ kind: 'blobdel', id });
};
