'use client';
// Which server-side providers are configured (booleans only — never keys), plus a runtime "limited" flag.
import { useEffect, useSyncExternalStore } from 'react';

export interface AIStatus { gemini: boolean; sarvam: boolean; loaded: boolean; degraded: { gemini: boolean; sarvam: boolean } }
let state: AIStatus = { gemini: false, sarvam: false, loaded: false, degraded: { gemini: false, sarvam: false } };
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
let inflight: Promise<AIStatus> | null = null;

export function loadAIStatus(): Promise<AIStatus> {
  if (state.loaded) return Promise.resolve(state);
  if (!inflight) {
    inflight = fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { gemini: false, sarvam: false }))
      .catch(() => ({ gemini: false, sarvam: false }))
      .then((j: { gemini: boolean; sarvam: boolean }) => {
        const deg = readDegraded();
        state = { gemini: !!j.gemini, sarvam: !!j.sarvam, loaded: true, degraded: deg };
        emit();
        return state;
      });
  }
  return inflight;
}

function readDegraded() {
  try { return JSON.parse(sessionStorage.getItem('tp-degraded') || '{}') as { gemini: boolean; sarvam: boolean }; } catch { return { gemini: false, sarvam: false }; }
}

/** Mark a provider as failing for this session (so we stop waiting on it and show the note). */
export function markDegraded(p: 'gemini' | 'sarvam') {
  state = { ...state, degraded: { ...state.degraded, [p]: true } };
  try { sessionStorage.setItem('tp-degraded', JSON.stringify(state.degraded)); } catch {}
  emit();
}

export function getAIStatus() { return state; }
export const geminiUsable = () => state.gemini && !state.degraded.gemini;
export const sarvamUsable = () => state.sarvam && !state.degraded.sarvam;

export function useAIStatus(): AIStatus {
  const s = useSyncExternalStore((cb) => { ls.add(cb); return () => { ls.delete(cb); }; }, () => state, () => state);
  useEffect(() => { loadAIStatus(); }, []);
  return s;
}
