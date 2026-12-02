// Keyword fallbacks — used whenever the AI model is missing, slow or invalid (PRD §10.5, §10.6).
// Handles English, romanised Hinglish, and Devanagari (Sarvam codemix returns Hindi words in Devanagari).
import type { CaptureNeed, Category, DoubtType, Marker, ProductCard } from '@/lib/types';

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

// ---------- Red flags (always checked locally, even when AI is available) ----------
const SELF_HARM = [
  /\bkill (my ?self|me)\b/, /\bsuicid/, /\bend (my|it all|my life)\b/, /\bwant to die\b/, /\bdon'?t want to (live|be alive)\b/,
  /\bno reason to live\b/, /\bhurt(ing)? myself\b/, /khud ko (khatam|maar)/, /marna chaht/, /jeena nahi/, /जीना नहीं/, /मरना चाह/, /आत्महत्या/,
  // QA-02: more ways people say it — English, romanised Hinglish and Devanagari
  /\bdon'?t feel like living\b/, /\b(not|isn'?t) worth living\b/, /\bbetter off dead\b/, /\btake my (own )?life\b/, /\bno point (in )?living\b/, /\bwish i (was|were) dead\b/,
  /j(ee?|i)ne ka (mann?|dil) nahi/, /j(ee?|i)ne ki (ichh?a|wajah|vajah) nahi/, /j(ee?|i)na nahi chaht/, /mar ja(na|un|aun|unga|oon) (chaht|hai)/, /mar jaa?n?a? chaht/, /maut chaht/,
  /zindagi (se tang|khatam kar|nahi chahiye|bekaar)/, /khudkush/, /sab khatam kar (dun|doon|du|lun)/, /apni jaan (le|lena)/,
  /जीने का मन नहीं/, /जीने की इच्छा नहीं/, /मर जाना चाह/, /ख़ुदकुशी|खुदकुशी/, /ज़िंदगी से तंग|जिंदगी से तंग/, /अपनी जान ले/,
];
const MEDICAL = [
  /chest pain/, /pain in (my )?chest/, /seen?e (me|mein|mai) dard/, /chhati (me|mein) dard/, /सीने में दर्द/, /छाती में दर्द/,
  /palpitation/, /heart (is )?(racing|pounding|beating (very )?fast)/, /(fast|racing|irregular) heart ?beat/, /dil (bahut )?tez/, /dhadkan (tez|badh)/, /धड़कन/,
  /\bdizz(y|iness)\b/, /chakkar/, /चक्कर/, /\bfaint(ed|ing)?\b/, /passed out/, /behosh/, /बेहोश/,
  /swelling (of|in|on) (my )?(face|lips?|tongue|throat|hands?|feet|legs?)/, /(face|lips?|tongue|throat) (is |are )?swell/, /(chehra|honth) (sooj|suj)/,
  /severe rash/, /rash all over/, /can'?t breathe/, /trouble breathing/, /saans (nahi|lene me)/, /सांस/,
  /yellow(ing)? (of )?(my )?(eyes|skin)/, /(eyes|skin) (turned |are |is )?yellow/,
];

export function detectRedFlag(text: string): 'medical' | 'self_harm' | null {
  const t = norm(text);
  if (SELF_HARM.some((r) => r.test(t))) return 'self_harm';
  if (MEDICAL.some((r) => r.test(t))) return 'medical';
  return null;
}

// ---------- Doubt type ----------
const DOUBT_KEYWORDS: Record<Exclude<DoubtType, 'other' | 'question'>, RegExp[]> = {
  product_issue: [/bottle/, /yellow/, /colou?r (changed|is different|looks)/, /turned (dark|brown|yellow)/, /\bsmell/, /expir/, /\bbatch\b/, /texture/, /\brang\b/, /badbu/, /बोतल/, /पीला/, /looks different/, /\bpack(et)? (is|looks)/],
  side_effect: [/stick(y|iness)/, /chip ?chip/, /greasy/, /oily/, /\bitch/, /khujli/, /\bdry/, /flak/, /irritat/, /burn/, /jalan/, /\brash\b/, /redness/, /facial hair/, /hair on (my )?face/, /stomach/, /acidity/, /चिपचिप/, /खुजली/, /side ?effect/],
  worth_it: [/worth/, /paisa/, /paise/, /\bprice/, /money/, /expensive/, /afford/, /mehe?nga/, /₹/, /rupee/, /\brs\.? ?\d/, /\b1,?000\b/, /पैस/, /महंग/, /value for/],
  shedding_increase: [/hair ?fall/, /shed/, /baal (jhad|gir|toot)/, /jhad (rahe|raha|gaye)/, /gir rahe/, /falling (out|more)/, /in the (drain|shower)/, /on (my )?pillow/, /on (my )?comb/, /losing (more )?hair/, /झड़/, /गिर रह/],
  no_change: [/nothing('?s| is)? chang/, /no change/, /not working/, /isn'?t working/, /doing anything/, /(kuch|koi) (bhi )?(farak|fark|fayda)/, /no (result|difference|improvement)/, /same as (before|day one)/, /फ़?र्क नहीं/, /फायदा नहीं/, /कुछ नहीं/],
  rumour: [/\bread\b/, /reddit/, /online/, /instagram/, /youtube/, /\breel/, /heard/, /\bsuna\b/, /someone (said|told)/, /people say/, /alcohol/, /penetrat/, /water.?based/, /forever/, /never stop/, /steroid/, /another brand/, /other brand/],
};
const PRIORITY: DoubtType[] = ['product_issue', 'side_effect', 'worth_it', 'shedding_increase', 'no_change', 'rumour'];

const USAGE = /\b(how (do|should|much|often|long|to|many)|when (should|do|can|to)|can i|could i|is it (ok|okay|safe|fine|alright)|should i (apply|use|take|wash|eat|drink|shave|skip)|what (if|happens)|missed|forgot|skip(ped)?|apply|applying|on wet|wet hair|after (shower|gym|wash|bath)|before (bed|sleep|gym)|together|along with|combine|with (whey|protein|alcohol|coffee|minoxidil|shampoo)|alcohol|blood test|shave|trim|wash my|how many)\b/;
const WORRY = /(hair ?fall|shed|falling|losing|thinning|no change|not working|isn'?t working|is it working|nothing('?s| is)? chang|no result|itch|burn|rash|red(ness)?\b|sticky|stomach|acidity|dizz|chest|worth|money|price|expensive|bottle (looks|turned|is)|smell|yellow|expir|side ?effect|worse)/;
const HEARD = /\b(read|heard|reddit|online|instagram|youtube|reel|someone (said|told)|people say|my friend said)\b/;
const looksLikeQuestion = (t: string) => USAGE.test(t) || /\?\s*$/.test(t) && /\b(can|should|how|when|what|is|does|do)\b/.test(t) && !WORRY.test(t);

export interface FallbackClassification {
  doubtType: DoubtType;
  details: {
    symptomKeys: string[];
    rumourKey?: string;
    mentionsRedFlag: boolean;
    redFlag: 'medical' | 'self_harm' | null;
    moneyMentioned: boolean;
    sentiment: 'worried' | 'neutral' | 'hopeful';
  };
  needsCapture: CaptureNeed;
}

export function classifyDoubtFallback(text: string, card?: ProductCard): FallbackClassification {
  const t = norm(text);
  const redFlag = detectRedFlag(t);
  const scores = new Map<DoubtType, number>();
  for (const [type, res] of Object.entries(DOUBT_KEYWORDS) as [DoubtType, RegExp[]][]) {
    const n = res.filter((r) => r.test(t)).length;
    if (n) scores.set(type, n);
  }
  let doubtType: DoubtType = 'other';
  let best = 0;
  for (const type of PRIORITY) {
    const s = scores.get(type) ?? 0;
    if (s > best) {
      best = s;
      doubtType = type;
    }
  }
  // A how-to question ("Can I apply it on wet hair?", "I missed 3 days") with no worry about results is
  // information, not a decision: it's answered from the product's guide, not by the rules.
  const usage = USAGE.test(t) && !WORRY.test(t) && !HEARD.test(t);
  if (usage || (doubtType === 'other' && looksLikeQuestion(t) && !HEARD.test(t))) doubtType = 'question';
  // "I read that X" about a known rumour beats a product/side-effect keyword match.
  const rumourKey = card ? matchRumour(t, card) : undefined;
  if (scores.has('rumour') && rumourKey && doubtType !== 'product_issue' && doubtType !== 'question') doubtType = 'rumour';
  if (doubtType === 'rumour' && card && !rumourKey && !card.rumours.length) {
    // Nothing to pick from → best effort. Otherwise Home asks "What did you read?" (QA-07).
    doubtType = 'other';
  }
  return {
    doubtType,
    details: {
      symptomKeys: card ? matchEffects(t, card) : [],
      rumourKey: doubtType === 'rumour' ? rumourKey : undefined,
      mentionsRedFlag: !!redFlag,
      redFlag,
      moneyMentioned: DOUBT_KEYWORDS.worth_it.some((r) => r.test(t)),
      sentiment: sentimentOf(t),
    },
    needsCapture: captureFor(doubtType, card),
  };
}

export function captureFor(doubtType: DoubtType, card?: ProductCard): CaptureNeed {
  switch (doubtType) {
    case 'shedding_increase':
      return card && card.category !== 'hair' ? 'none' : 'aligned_photo'; // compare how much scalp shows vs day one — hairs can't be counted reliably
    case 'no_change':
      return card && (card.captureType.includes('scalp') || card.captureType.includes('beard')) ? 'aligned_photo' : 'none';
    case 'side_effect':
      return 'closeup';
    case 'product_issue':
      return 'bottle';
    default:
      return 'none';
  }
}

const RUMOUR_KEYS: Record<string, RegExp[]> = {
  alcohol_free: [/alcohol/, /penetrat/, /water.?based/],
  yellow_bottle: [/yellow/, /colou?r/, /पीला/],
  forever: [/forever/, /never stop/, /lifetime/, /zindagi bhar/, /can'?t stop/],
  same_drug_brand: [/another brand/, /other brand/, /works faster/, /switch/],
  biotin_regrows: [/biotin/, /regrow/],
  lab_tests: [/blood test/, /\blab\b/, /thyroid/],
  steroid: [/steroid/],
  instant: [/in a week/, /instant/, /feel it/],
  permanent: [/permanent/],
  every_day: [/every ?day/, /daily/],
  shampoo_enough: [/alone/, /enough/, /only (a |the )?shampoo/],
};

export function matchRumour(text: string, card: ProductCard): string | undefined {
  const t = norm(text);
  let best: string | undefined;
  let bestN = 0;
  for (const r of card.rumours) {
    const n = (RUMOUR_KEYS[r.key] ?? []).filter((re) => re.test(t)).length;
    if (n > bestN) {
      bestN = n;
      best = r.key;
    }
  }
  return best;
}

const EFFECT_KEYS: Record<string, RegExp[]> = {
  shedding: [/hair ?fall/, /shed/, /jhad/, /झड़/],
  sticky: [/stick/, /greasy/, /oily/, /chip ?chip/, /चिपचिप/],
  itch: [/itch/, /khujli/, /flak/, /खुजली/, /dry scalp/],
  facial_hair: [/facial hair/, /hair on (my )?face/, /face (par|pe) baal/],
  dryness: [/\bdry/, /flak/, /rough/],
  irritation: [/irritat/, /burn/, /jalan/, /sting/],
  stomach: [/stomach/, /acidity/, /\bpet\b/, /nausea/],
  sleep_change: [/sleep/, /neend/, /insomnia/],
};

export function matchEffects(text: string, card: ProductCard): string[] {
  const t = norm(text);
  return card.commonEffects.filter((e) => (EFFECT_KEYS[e.key] ?? []).some((r) => r.test(t))).map((e) => e.key);
}

function sentimentOf(t: string): 'worried' | 'neutral' | 'hopeful' {
  if (/(worr|scared|afraid|tension|dar lag|panic|anxious|upset|frustrat|tired of|pareshan)/.test(t)) return 'worried';
  if (/(hope|excited|ummeed|looking forward|better)/.test(t)) return 'hopeful';
  return 'neutral';
}

// ---------- Baseline markers ----------
const MARKER_RULES: { dimension: string; label: string; res: RegExp[] }[] = [
  { dimension: 'temples', label: 'Thinning at temples', res: [/temple/, /kanpatti/, /sides? (of my head|are thin)/] },
  { dimension: 'crown', label: 'Thin at the crown', res: [/crown/, /\btop of (my )?head\b/, /bald spot/] },
  { dimension: 'hairline', label: 'Receding hairline', res: [/hairline/, /forehead/, /recede|receding/, /maatha/] },
  { dimension: 'shedding', label: 'Lots of hair in drain', res: [/hair ?fall/, /drain/, /pillow/, /shed/, /jhad/, /झड़/, /comb/] },
  { dimension: 'confidence_social', label: 'Avoids group photos', res: [/photo/, /selfie/, /picture/] },
  { dimension: 'confidence_social', label: 'Wears a cap often', res: [/\bcap\b/, /\bhat\b/, /topi/] },
  { dimension: 'energy_afternoon', label: 'Wiped out by afternoon', res: [/tired/, /afternoon/, /\b[3-5] ?pm\b/, /thak/, /low energy/, /wiped/, /exhaust/] },
  { dimension: 'gym', label: 'Skipping the gym', res: [/gym/, /workout/, /exercise/] },
  { dimension: 'sleep', label: 'Poor sleep', res: [/sleep/, /neend/, /insomnia/] },
  { dimension: 'mood', label: 'Low mood', res: [/\bmood/, /irritable/, /stress/, /feel low/] },
  { dimension: 'intimacy', label: 'Low drive', res: [/libido/, /intimacy/, /\bdrive\b/] },
  { dimension: 'patches', label: 'Patchy beard', res: [/patch/] },
  { dimension: 'cheeks', label: 'Thin on cheeks', res: [/cheek/] },
  { dimension: 'chin', label: 'Thin at chin', res: [/chin/] },
  { dimension: 'flakes', label: 'Flakes on shoulders', res: [/flake/, /dandruff/, /white (bits|specks)/, /shoulder/] },
  { dimension: 'itch', label: 'Itchy scalp', res: [/itch/, /khujli/] },
  { dimension: 'redness', label: 'Red patches', res: [/\bred(ness)?\b/] },
  { dimension: 'breakage', label: 'Hair breaking', res: [/break/, /\btoot/] },
  { dimension: 'nails', label: 'Weak nails', res: [/nail/] },
  { dimension: 'dryness', label: 'Dry hair', res: [/\bdry/] },
];

export interface BaselineExtraction {
  markers: Omit<Marker, 'id'>[];
  hopes: string;
  mood: 'worried' | 'neutral' | 'hopeful';
}

export function extractBaselineFallback(text: string, card?: ProductCard): BaselineExtraction {
  const t = norm(text);
  const allowed = card ? new Set(card.dimensions) : null;
  const markers: Omit<Marker, 'id'>[] = [];
  for (const rule of MARKER_RULES) {
    if (allowed && !allowed.has(rule.dimension)) continue;
    if (rule.res.some((r) => r.test(t)) && !markers.some((m) => m.label === rule.label)) {
      markers.push({ dimension: rule.dimension, label: rule.label });
    }
    if (markers.length >= 5) break;
  }
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const hopes = sentences.find((s) => /(hope|want|wish|chahta|chahiye|would like|ummeed)/i.test(s))?.trim() ?? '';
  return { markers, hopes, mood: sentimentOf(t) };
}

export const CATEGORY_WORDS: Record<Category, string> = {
  hair: 'hair',
  beard: 'beard',
  energy: 'energy',
  dandruff: 'scalp',
};
