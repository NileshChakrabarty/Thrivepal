'use client';
// Which server-side providers are configured (booleans only — never keys), plus a runtime "limited" flag.
import { useEffect, useSyncExternalStore } from 'react';

type Feature = 'llm' | 'stt' | 'tts';
type Flags = Record<Feature, boolean>;
const NONE: Flags = { llm: false, stt: false, tts: false };
/** `google`: Google sign-in and Calendar are configured on the server. */
export interface AIStatus extends Flags { loaded: boolean; degraded: Flags; google: boolean }
let state: AIStatus = { ...NONE, loaded: false, degraded: { ...NONE }, google: false };
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
let inflight: Promise<AIStatus> | null = null;

export function loadAIStatus(): Promise<AIStatus> {
  if (state.loaded) return Promise.resolve(state);
  if (!inflight) {
    inflight = fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : NONE))
      .catch(() => NONE)
      .then((j: Partial<Flags> & { google?: boolean }) => {
        const deg = readDegraded();
        state = { llm: !!j.llm, stt: !!j.stt, tts: !!j.tts, loaded: true, degraded: deg, google: !!j.google };
        emit();
        return state;
      });
  }
  return inflight;
}

function readDegraded() {
  try { return { ...NONE, ...JSON.parse(sessionStorage.getItem('tp-degraded') || '{}') } as Flags; } catch { return { ...NONE }; }
}

/** Mark a provider as failing for this session (so we stop waiting on it and show the note). */
export function markDegraded(p: Feature) {
  state = { ...state, degraded: { ...state.degraded, [p]: true } };
  try { sessionStorage.setItem('tp-degraded', JSON.stringify(state.degraded)); } catch {}
  emit();
}

export function getAIStatus() { return state; }
export const llmUsable = () => state.llm && !state.degraded.llm;
export const sttUsable = () => state.stt && !state.degraded.stt;
export const ttsUsable = () => state.tts && !state.degraded.tts;

export function useAIStatus(): AIStatus {
  const s = useSyncExternalStore((cb) => { ls.add(cb); return () => { ls.delete(cb); }; }, () => state, () => state);
  useEffect(() => { loadAIStatus(); }, []);
  return s;
}
