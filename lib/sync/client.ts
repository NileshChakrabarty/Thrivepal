'use client';
// Browser side of sync. On sign-in: send anything made on this device before (first sign-in only), then load
// the account's data into the device cache. While signed in: push the outbox (debounced, and again when back
// online). On sign-out or a different account: clear this device so one person's data never shows to another.
import { useSyncExternalStore } from 'react';
import { db, deleteEverything } from '@/lib/data/db';
import { SETTINGS_PENDING, getSettings, onSettingsChange, resetSettingsCache, setSettings } from '@/lib/data/settings';
import { SETTINGS_SYNCED, SYNCED, isExampleRecord, type Change, type PullResult } from './protocol';
import { ack, clearOutbox, onOutboxChange, queueBlob, queueRow, readOutbox, withoutSync, type Entry } from './outbox';

export type SyncState = 'signed-out' | 'loading' | 'ready' | 'offline';
const OWNER = 'tp-owner';
let state: SyncState = 'loading';
let profile: PullResult['user'] | null = null;
const subs = new Set<() => void>();
const set = (s: SyncState) => { state = s; subs.forEach((f) => f()); };

export function useSyncState(): SyncState {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => 'loading');
}
export const getProfile = () => profile;
const owner = () => { try { return localStorage.getItem(OWNER); } catch { return null; } };

// ---------- push ----------
let timer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> | null = null;
let deleting = false;
export function scheduleFlush(ms = 600) {
  clearTimeout(timer);
  timer = setTimeout(() => { void flush(); }, ms);
}

export function flush(): Promise<void> {
  if (deleting) return Promise.resolve();
  if (flushing) return flushing.then(() => flush());
  if (!owner() || (typeof navigator !== 'undefined' && navigator.onLine === false)) return Promise.resolve();
  flushing = (async () => {
    const pending = localStorage.getItem(SETTINGS_PENDING);
    if (pending) {
      const r = await fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes: [], settings: pickedSettings() }), keepalive: true });
      if (r.status === 401) { set('signed-out'); return; }
      // Only clear the flag if nothing changed while this was in flight; otherwise the next flush sends it.
      if (r.ok && localStorage.getItem(SETTINGS_PENDING) === pending) localStorage.removeItem(SETTINGS_PENDING);
      else if (r.ok) scheduleFlush(0);
    }
    const entries = readOutbox();
    const rows = entries.filter((e): e is Extract<Entry, { kind: 'row' }> => e.kind === 'row');
    for (let i = 0; i < rows.length; i += 200) {
      const batch = rows.slice(i, i + 200);
      const changes: Change[] = [];
      for (const e of batch) {
        const row = (await db().table(e.table).get(e.id)) as Record<string, unknown> | undefined;
        if (!row) changes.push({ op: 'delete', table: e.table, id: e.id });
        else if (!isExampleRecord(row)) changes.push({ op: 'put', table: e.table, id: e.id, data: JSON.parse(JSON.stringify(row)) });
      }
      const r = await fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ changes }) });
      if (r.status === 401) { set('signed-out'); return; }
      if (!r.ok) throw new Error(`push ${r.status}`);
      ack(batch);
    }
    for (const e of entries.filter((x) => x.kind === 'blob')) {
      const row = await db().blobs.get(e.id);
      if (row) {
        const fd = new FormData();
        fd.append('id', e.id);
        fd.append('file', row.blob, e.id);
        const r = await fetch('/api/media', { method: 'POST', body: fd });
        if (r.status === 401) { set('signed-out'); return; }
        if (!r.ok && r.status !== 413 && r.status !== 415) throw new Error(`upload ${r.status}`);
      }
      ack([e]);
    }
    for (const e of readOutbox().filter((x) => x.kind === 'blobdel')) {
      const r = await fetch(`/api/media/${e.id}`, { method: 'DELETE' });
      if (r.status === 401) { set('signed-out'); return; }
      if (!r.ok && r.status !== 404) throw new Error(`media delete ${r.status}`);
      ack([e]);
    }
  })().catch((err) => { console.warn('sync push failed', err); scheduleFlush(15_000); }).finally(() => { flushing = null; });
  return flushing;
}

// ---------- pull ----------
export async function pull() {
  const r = await fetch('/api/sync', { cache: 'no-store' });
  if (r.status === 401) throw new Error('signed_out');
  if (!r.ok) throw new Error(`pull ${r.status}`);
  const p = (await r.json()) as PullResult;
  profile = p.user;
  // A record changed or deleted here but not sent yet is newer than the server's copy: never overwrite it.
  const pending = new Set(readOutbox().filter((e) => e.kind === 'row').map((e) => `${(e as { table: string }).table}:${e.id}`));
  await withoutSync(async () => {
    const d = db();
    await d.transaction('rw', SYNCED.map((t) => d.table(t)), async () => {
      for (const t of SYNCED) {
        const rows = (p.records[t] ?? []).filter((r) => !pending.has(`${t}:${(r as { id: string }).id}`));
        if (rows.length) await d.table(t).bulkPut(rows);
      }
    });
  });
  if (p.settings && !localStorage.getItem(SETTINGS_PENDING)) {
    const patch = Object.fromEntries(Object.entries(p.settings).filter(([k]) => (SETTINGS_SYNCED as readonly string[]).includes(k)));
    setSettings(patch, { fromServer: true });
  }
  const s = getSettings();
  if (!s.activeJourneyId?.startsWith('sample-')) {
    const own = p.records.journeys as { id: string; startDate?: string }[];
    if (!own.some((j) => j.id === s.activeJourneyId)) {
      const latest = [...own].sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))[0];
      setSettings({ activeJourneyId: latest?.id ?? null });
    }
  }
}

/** Download a photo or voice note this device doesn't have yet, and keep it locally. */
export async function fetchMedia(id: string): Promise<Blob | undefined> {
  if (!owner()) return undefined;
  const r = await fetch(`/api/media/${encodeURIComponent(id)}`).catch(() => null);
  if (!r?.ok) return undefined;
  const blob = await r.blob();
  await withoutSync(() => db().blobs.put({ id, blob, type: blob.type, createdAt: new Date().toISOString() }));
  return blob;
}

// ---------- account changes ----------
async function wipeDevice() {
  await deleteEverything();
  resetSettingsCache();
}

/** Called once the session is known. Safe to call repeatedly. */
export async function onSession(userId: string | null): Promise<'wiped' | void> {
  const prev = owner();
  if (!userId) {
    set('signed-out');
    if (prev) { await wipeDevice(); return 'wiped'; } // signed out: nothing personal stays on this device
    return;
  }
  set('loading');
  if (prev && prev !== userId) await wipeDevice(); // a different account on this device
  if (!prev) {
    // First sign-in on this device: anything made here before accounts existed becomes part of this account.
    const d = db();
    for (const t of SYNCED) for (const row of (await d.table(t).toArray()) as { id: string }[]) queueRow(t, row.id, row);
    for (const k of (await d.blobs.toCollection().primaryKeys()) as string[]) queueBlob(k);
  }
  try { localStorage.setItem(OWNER, userId); } catch {}
  try {
    // Never leave the screen waiting: after 12 s show what this device has and keep syncing in the background.
    const slow = setTimeout(() => { if (state === 'loading') set('ready'); }, 12_000);
    await flush();
    await pull();
    clearTimeout(slow);
    set('ready');
  } catch (e) {
    console.warn('sync pull failed', e);
    set(navigator.onLine === false ? 'offline' : 'ready');
  }
}

/** "Delete everything": the account's records and files on the server, then this device. The account stays. */
export async function deleteAllData() {
  // Stop syncing first: an upload already in flight must not re-create records after the server delete.
  deleting = true;
  clearTimeout(timer);
  await flushing?.catch(() => {});
  try {
  if (owner()) {
    const r = await fetch('/api/account/data', { method: 'DELETE' });
    if (!r.ok && r.status !== 401) throw new Error(`delete ${r.status}`);
  }
  const keep = owner();
  const consent = getSettings().consent; // what he agreed to stays with the account
  clearOutbox();
  await wipeDevice();
  if (keep) try { localStorage.setItem(OWNER, keep); } catch {}
  if (keep && consent) setSettings({ consent }, { fromServer: true });
  } finally {
    deleting = false;
  }
}

const pickedSettings = () => {
  const s = getSettings() as unknown as Record<string, unknown>;
  return Object.fromEntries(SETTINGS_SYNCED.map((k) => [k, s[k]]));
};

if (typeof window !== 'undefined') {
  onOutboxChange(() => scheduleFlush());
  window.addEventListener('online', () => scheduleFlush(0));
  // lib/data/settings marks synced settings as pending when they change; send them soon.
  onSettingsChange(() => { if (owner() && localStorage.getItem(SETTINGS_PENDING)) scheduleFlush(300); });
}
