'use client';
// UI settings live in localStorage so theme/discreet apply before first paint (no flash).
// They are cleared together with IndexedDB by "Delete everything".
import { useSyncExternalStore } from 'react';
import type { Consent } from './consent';

export type Language = 'en'; // the app is English only
export interface Settings {
  theme: 'system' | 'day' | 'night';
  discreet: boolean;
  voiceReplies: boolean;
  language: Language;
  timeOffsetDays: number;
  courierDelayDays: number;
  consentCamera: boolean;
  consentMic: boolean;
  activeJourneyId: string | null;
  dismissedNudges: string[];
  /** What he agreed Thrivepal may keep and do (lib/data/consent.ts). null until he has chosen. */
  consent: Consent | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'day', // DESIGN §2: light is the default; dark only by choice
  discreet: false,
  voiceReplies: false, // no sound unless he asks: answers have a Listen button; this makes them read themselves
  language: 'en',
  timeOffsetDays: 0,
  courierDelayDays: 6,
  consentCamera: false,
  consentMic: false,
  activeJourneyId: null,
  dismissedNudges: [],
  consent: null,
};

const KEY = 'tp-settings';
const listeners = new Set<() => void>();
let cache: Settings | null = null;

function read(): Settings {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    cache = { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    cache!.language = 'en'; // English only (older settings may say otherwise)
  } catch {
    cache = { ...DEFAULT_SETTINGS };
  }
  return cache!;
}

export function getSettings(): Settings {
  return read();
}

/** Settings that follow the account; a change is marked pending here so it can't be lost before it's sent. */
const ACCOUNT_SETTINGS = ['language', 'voiceReplies', 'discreet', 'theme', 'consent'] as const;
export const SETTINGS_PENDING = 'tp-settings-pending';

export function setSettings(patch: Partial<Settings>, opts: { fromServer?: boolean } = {}) {
  const before = read();
  cache = { ...before, ...patch, language: 'en' };
  if (!opts.fromServer && ACCOUNT_SETTINGS.some((k) => k in patch && patch[k] !== before[k])) {
    try { localStorage.setItem(SETTINGS_PENDING, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`); } catch {}
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  applyDocumentSettings(cache);
  listeners.forEach((l) => l());
}

export function resetSettingsCache() {
  cache = null;
  listeners.forEach((l) => l());
}

export function applyDocumentSettings(s: Settings) {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.dataset.theme = s.theme;
  el.dataset.discreet = s.discreet ? 'on' : 'off';
  el.lang = 'en-IN';
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

/** Plain subscription (used by sync to push settings that follow the account). */
export function onSettingsChange(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_SETTINGS);
}

/** "Now", shifted by the demo time-travel offset (Settings → Demo tools). */
export function appNow(): Date {
  const off = read().timeOffsetDays || 0;
  return new Date(Date.now() + off * 86_400_000);
}

