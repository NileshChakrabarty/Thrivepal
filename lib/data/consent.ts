// What he has agreed Thrivepal may keep and do. Asked once, plainly, right after his account is made; every
// choice can be changed later in Settings & privacy, and each one is honoured where it matters:
//   photos    → photo prompts and the camera appear only if yes
//   voice     → the microphone button appears only if yes (typing always works)
//   reminders → "Remind me" adds to his calendar only if yes
//   compare   → he's counted in "how you compare with other members" only if yes (and only then sees it)
// Keeping his treatment and answers in his account is what Thrivepal is, so it's the one thing he must agree to.
import { getSettings, setSettings, useSettings } from './settings';

export const CONSENT_VERSION = 1;

export interface Consent {
  v: number;
  /** When he chose (ISO). */
  at: string;
  photos: boolean;
  voice: boolean;
  reminders: boolean;
  compare: boolean;
}
export type ConsentChoice = keyof Omit<Consent, 'v' | 'at'>;

export const CONSENT_ITEMS: { id: ConsentChoice; title: string; body: string }[] = [
  { id: 'photos', title: 'Photos', body: 'Keep the photos you take (scalp, beard) so we can put this week next to your first day. Only you can see them.' },
  { id: 'voice', title: 'Voice notes', body: 'Turn what you say into text, and keep the recording with that answer. Typing always works too.' },
  { id: 'reminders', title: 'Reminders', body: 'Put check-in and refill reminders in your calendar when you tap “Remind me”. The title never names the product.' },
  { id: 'compare', title: 'Compare with other members', body: 'Count how long you’ve stuck with it — just the number of weeks, never your name — so members can see how they compare.' },
];

/** Shape-check a consent object from the server or storage; anything odd counts as not chosen yet. */
export function parseConsent(x: unknown): Consent | null {
  if (!x || typeof x !== 'object') return null;
  const c = x as Record<string, unknown>;
  if (typeof c.at !== 'string' || typeof c.v !== 'number') return null;
  const b = (k: string) => c[k] === true;
  return { v: c.v, at: c.at, photos: b('photos'), voice: b('voice'), reminders: b('reminders'), compare: b('compare') };
}

export function saveConsent(choices: Record<ConsentChoice, boolean>) {
  const consent: Consent = { v: CONSENT_VERSION, at: new Date().toISOString(), ...choices };
  // Saying yes here is also saying yes to the device asking for the camera / microphone later.
  setSettings({ consent, ...(choices.photos ? { consentCamera: true } : {}), ...(choices.voice ? { consentMic: true } : {}) });
}

/** Change one choice (Settings & privacy, or a "turn it on" prompt in place). */
export function setConsent(id: ConsentChoice, value: boolean) {
  const cur = parseConsent(getSettings().consent);
  if (!cur || cur[id] === value) return; // not chosen yet (the consent step will ask), or nothing changes
  saveConsent({ photos: cur.photos, voice: cur.voice, reminders: cur.reminders, compare: cur.compare, [id]: value });
}

/** His choices. Visitors looking at examples have no account and store nothing, so everything is allowed there. */
export function useConsent(): Consent | null {
  return parseConsent(useSettings().consent);
}

/** May Thrivepal do this? Before he has chosen (or with no account) the answer follows `fallback`. */
export function useAllowed(id: ConsentChoice, fallback = true): boolean {
  const c = useConsent();
  return c ? c[id] : fallback;
}
