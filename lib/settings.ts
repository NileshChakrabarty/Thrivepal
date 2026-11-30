'use client';
// UI settings live in localStorage so theme/discreet apply before first paint (no flash).
// They are cleared together with IndexedDB by "Delete everything".
import { useSyncExternalStore } from 'react';

export type Language = 'en' | 'hinglish' | 'hi';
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
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'day', // DESIGN §2: light is the default; dark only by choice
  discreet: false,
  voiceReplies: false, // no sound unless he asks: answers have a Listen button; this makes them read themselves
  language: 'hinglish',
  timeOffsetDays: 0,
  courierDelayDays: 6,
  consentCamera: false,
  consentMic: false,
  activeJourneyId: null,
  dismissedNudges: [],
};

const KEY = 'tp-settings';
const listeners = new Set<() => void>();
let cache: Settings | null = null;

function read(): Settings {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    cache = { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    cache = { ...DEFAULT_SETTINGS };
  }
  return cache!;
}

export function getSettings(): Settings {
  return read();
}

export function setSettings(patch: Partial<Settings>) {
  cache = { ...read(), ...patch };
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
  el.lang = s.language === 'hi' ? 'hi' : 'en-IN';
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

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_SETTINGS);
}

/** "Now", shifted by the demo time-travel offset (Settings → Demo tools). */
export function appNow(): Date {
  const off = read().timeOffsetDays || 0;
  return new Date(Date.now() + off * 86_400_000);
}

/** Inline script for <head>: apply theme + discreet before paint. */
export const SETTINGS_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem('${KEY}')||'{}');var e=document.documentElement;e.dataset.theme=s.theme||'day';e.dataset.discreet=s.discreet?'on':'off';}catch(_){}`;
