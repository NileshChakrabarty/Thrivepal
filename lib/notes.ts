// Margin notes for reviewers (DESIGN §8) — one or two sentences per route.
export const MARGIN_NOTES: { match: RegExp; label: string; note: string }[] = [
  { match: /^\/$/, label: 'Why this screen exists', note: 'Most people quit in months 1–3, judging slow change from memory. Thrivepal waits quietly until doubt hits. Tap a sample to see what it says.' },
  { match: /^\/start/, label: 'Day zero', note: 'Ninety seconds, once. A pack scan, guided photos and his own words become the only fair comparison later: his day one.' },
  { match: /^\/journey/, label: 'Journey home', note: 'Not a dashboard. A ruler of weeks and one button. People quit at moments of doubt — this is the only button that matters.' },
  { match: /^\/doubt/, label: 'The moment of doubt', note: 'Voice, a chip, or typing. The app picks the one capture it needs (or none) and answers. No chat thread, no small talk.' },
  { match: /^\/answer/, label: 'The answer card', note: 'His day one beside today, where he is on the product’s real timeline, and one honest next step. The verdict comes from fixed rules; AI only writes the words.' },
  { match: /^\/decide/, label: 'Before he leaves', note: 'Every reason to stop gets a tailored, honest path — never guilt, never a hidden cancel. The reason feeds Mosaic’s insights.' },
  { match: /^\/doctor-summary/, label: 'Honest verdict', note: 'Non-responders are told plainly and handed a clinical letter a doctor can act on. Costly honesty is believed.' },
  { match: /^\/insights/, label: 'For Mosaic', note: 'Every doubt and quit reason becomes anonymised signal: where customers drop off, which batches draw complaints, who needs a doctor.' },
  { match: /^\/privacy/, label: 'Privacy', note: 'Everything stays on this device. Discreet mode exists because roommates and family exist.' },
  { match: /^\/about/, label: 'About', note: 'A concept for the Mosaic Fellowship. Clinical content is a draft awaiting doctor review.' },
];

export function noteFor(path: string) {
  return MARGIN_NOTES.find((n) => n.match.test(path)) ?? MARGIN_NOTES[0];
}
