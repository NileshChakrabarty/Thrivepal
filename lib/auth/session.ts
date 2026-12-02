'use client';
// Standard session hygiene:
//  • Inactivity timeout: 30 minutes without a tap, key or scroll signs him out (with a 1-minute warning).
//  • Coming back later (tab or browser closed) also counts: the last activity is remembered on the device.
//  • Signing out — by choice, timeout or an expired session — clears this device and every open tab,
//    and lands on the sign-in page saying why.
import { authClient } from '@/lib/auth/client';
import { flush, onSession } from '@/lib/sync/client';

export const IDLE_MS = 30 * 60_000;
export const WARN_MS = 60_000;
const LAST = 'tp-last-active';
const BROADCAST = 'tp-signed-out';
const EXPLICIT = 'tp-explicit-signout';

export type EndReason = 'idle' | 'expired' | 'signed-out' | 'other-tab';

let lastWrite = 0;
/** Note activity (throttled to one write every 15 s). */
export function markActive(force = false) {
  const now = Date.now();
  if (!force && now - lastWrite < 15_000) return;
  lastWrite = now;
  try { localStorage.setItem(LAST, String(now)); } catch {}
}
export function lastActive(): number | null {
  try { const v = Number(localStorage.getItem(LAST)); return v > 0 ? v : null; } catch { return null; }
}

/** Was this sign-out on purpose (his tap, a timeout)? Then an "expired session" message would be wrong. */
export function takeExplicitSignOut() {
  try { const v = sessionStorage.getItem(EXPLICIT); sessionStorage.removeItem(EXPLICIT); return !!v; } catch { return false; }
}

/** End the session everywhere: send anything unsynced, sign out, clear this device, tell other tabs, go to sign-in. */
export async function endSession(reason: EndReason, opts: { next?: string } = {}) {
  try { sessionStorage.setItem(EXPLICIT, '1'); } catch {}
  if (reason !== 'other-tab') {
    await flush().catch(() => {});
    await authClient.signOut().catch(() => {});
    try { localStorage.setItem(BROADCAST, `${Date.now()}:${reason}`); } catch {}
  }
  await onSession(null);
  try { localStorage.removeItem(LAST); } catch {}
  const q = new URLSearchParams();
  if (reason !== 'signed-out') q.set('reason', reason);
  if (opts.next && opts.next !== '/' && opts.next.startsWith('/') && !opts.next.startsWith('//')) q.set('next', opts.next);
  window.location.replace(reason === 'signed-out' ? '/' : `/sign-in${q.size ? `?${q}` : ''}`);
}

export const BROADCAST_KEY = BROADCAST;
