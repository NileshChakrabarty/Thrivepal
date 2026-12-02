// Data model — PRD §8 / §9. All customer data lives on-device (IndexedDB).

export type Category = 'hair' | 'beard' | 'energy' | 'dandruff';
export type Verdict = 'on_track' | 'too_early' | 'talk_to_doctor';
export type Confidence = 'low' | 'medium' | 'high';
export type DoubtType =
  | 'shedding_increase'
  | 'no_change'
  | 'side_effect'
  | 'worth_it'
  | 'product_issue'
  | 'rumour'
  | 'other'
  | 'question';
export type CaptureNeed = 'drain' | 'aligned_photo' | 'closeup' | 'bottle' | 'none';
export type QuitReason =
  | 'too_early'
  | 'side_effect'
  | 'not_working'
  | 'money'
  | 'need_over'
  | 'switching_brand'
  | 'other';
export type Comparison = 'less_visible_scalp' | 'about_same' | 'more_visible_scalp' | 'unclear';

export interface Journey {
  id: string;
  isSample: boolean;
  personaId?: string;
  productId: string; // the guidance card (what's normal week by week)
  skuId?: string; // the exact Man Matters product (content/catalog.json)
  alsoUsing?: string[]; // other product card ids (e.g. Kabir also takes gummies)
  batch?: string;
  expiry?: string; // YYYY-MM
  startDate: string; // ISO date
  doseFrequency?: 'once' | 'twice';
  packDays: number;
  lastRefillDate?: string;
  refillDates?: string[];
  baseline: Baseline;
  nudgesOn: boolean;
  createdAt: string;
}

export interface Baseline {
  transcript: string;
  audioBlobId?: string;
  audioSrc?: string; // sample journeys: static file
  waveform?: number[]; // 0..1 ticks for the Day 1 play strip
  markers: Marker[];
  photos: PhotoRef[];
  healthSnapshot?: HealthSnapshot;
  /** The week his starting point was written (0 = his first day). Someone who joins at week 8 describes week 8. */
  recordedWeek?: number;
  recordedAt?: string;
}

export interface Marker {
  id: string;
  label: string;
  dimension: string;
}

/** Illustrations stand in for photos in sample journeys (no real faces, ever). */
export interface Illustration {
  kind: 'stipple' | 'drain' | 'bottle';
  view: string;
  density: number; // stipple: 0..1 hair density
  seed: number;
  count?: number; // drain: hairs drawn
  tint?: 'clear' | 'light_yellow' | 'yellow' | 'dark';
}

export interface PhotoRef {
  id: string;
  journeyId?: string;
  blobId?: string;
  illustration?: Illustration;
  view: string;
  takenAt: string;
  week: number;
  /** How it was taken. alignmentScore: for a starting photo, how well it's framed; for a later one, how closely it
   *  matches the starting photo of the spot (alignMethod says how that was measured; 'none' = not measured). */
  capture: { brightness: number; sharpness: number; alignmentScore: number; alignMethod?: 'reference' | 'landmarks' | 'frame' | 'none'; landmarks?: number[]; print?: number[]; source?: 'camera' | 'file' };
  analysis?: PhotoAnalysis;
}

export interface PhotoAnalysis {
  visibleScalpRatio?: number;
  hairlineOffset?: number;
  patchCoverage?: number;
  flakesScore?: number;
  rednessScore?: number;
  /** Set on a later photo: how it compares with the first photo of the same spot. */
  comparedWithFirst?: Comparison;
  notes: string;
  confidence: Confidence;
}

export interface ShedCount {
  id: string;
  journeyId: string;
  week: number;
  count: number;
  range?: [number, number];
  confidence: Confidence;
  blobId?: string;
  takenAt: string;
}

export interface Doubt {
  id: string;
  journeyId: string;
  week: number;
  createdAt: string;
  input: { mode: 'voice' | 'text' | 'chip'; transcript: string; audioBlobId?: string };
  doubtType: DoubtType;
  details: Record<string, unknown>;
  captureIds: string[];
  answerId: string;
}

export type NextAction = 'keep_going' | 'tips' | 'doctor_summary' | 'report_batch' | 'refill' | 'none';

export interface Answer {
  id: string;
  journeyId: string;
  doubtId?: string;
  week: number;
  createdAt: string;
  verdict: Verdict;
  verdictLabel?: string; // e.g. "Don't use this bottle"
  ruleId: string;
  safety?: 'medical' | 'self_harm';
  then: { quote?: string; markers: string[]; photoId?: string; audioBlobId?: string };
  now: {
    quote?: string;
    finding?: string;
    photoId?: string;
    measurementLine?: string;
    confidence?: Confidence;
  };
  whereYouAre: string;
  whatItMeans: string;
  nextStep: { label: string; action: NextAction; checkAtWeek?: number };
  tips?: string[];
  batch?: string;
  copySource: 'ai' | 'template' | 'precomputed';
  spoken?: string;
}

export interface QuitEvent {
  id: string;
  journeyId: string;
  week: number;
  reason: QuitReason;
  text?: string;
  createdAt: string;
}

export interface QualityReport {
  id: string;
  journeyId?: string;
  productId: string;
  batch?: string;
  expiry?: string;
  colour: 'normal' | 'unusual' | 'unknown';
  smellChanged?: boolean;
  textureChanged?: boolean;
  createdAt: string;
}

export interface HealthSnapshot {
  avgSteps: number;
  sleepHours: number;
  workoutsPer2Weeks: number;
}

export interface BlobRow {
  id: string;
  blob: Blob;
  type: string;
  createdAt: string;
}

/** Anonymised events feeding /insights (synthetic seed + this session). */
export type InsightEvent =
  | { id: string; kind: 'doubt'; week: number; doubtType: DoubtType; at: string; session?: boolean }
  | { id: string; kind: 'quit'; week: number; reason: QuitReason; switchedSameDrug: boolean; at: string; session?: boolean }
  | { id: string; kind: 'saved'; week: number; at: string; session?: boolean }
  | { id: string; kind: 'routed'; week: number; at: string; session?: boolean }
  | { id: string; kind: 'batch'; batch: string; productId: string; at: string; session?: boolean }
  | { id: string; kind: 'gap'; days: number; at: string; session?: boolean }
  | { id: string; kind: 'reorder'; productId: string; daysLeft: number; at: string; session?: boolean }
  | { id: string; kind: 'story'; step: string; at: string; session?: boolean };

// ---- Product cards (content as data) ----

export interface Phase {
  fromWeek: number;
  toWeek: number;
  name: string;
  whatsNormal: string;
}

export interface CommonEffect {
  key: string;
  label: string;
  normalWindow?: [number, number];
  tips: string[];
  seeDoctorIf: string[];
}

export interface Rumour {
  key: string;
  claim: string;
  answer: string;
  switchingCost?: string;
}

export interface FaqItem { q: string; a: string; keywords: string[] }

export interface ProductCard {
  /** How to use it: grounded answers for information questions (never decisions). */
  faq?: FaqItem[];
  id: string;
  name: string;
  shortName: string;
  brandLine: string;
  category: Category;
  isRx: boolean;
  courseWeeks: number;
  judgeAtWeek: number;
  packOptions: { label: string; days: number }[];
  doseOptions?: ('once' | 'twice')[];
  captureType: ('scalp' | 'beard' | 'closeup' | 'none')[];
  photoViews: string[];
  dimensions: string[];
  phases: Phase[];
  expectations: { early: string; whenChangeShows: string; whatWorkingMeans: string };
  signalsOfWorking: string[];
  commonEffects: CommonEffect[];
  redFlags: string[];
  rumours: Rumour[];
  storage: string[];
  essentials?: string;
  sideEffectChip?: string; // Home chip label for this product's side effects
  smallerPack?: string;
  nudges: { week: number; text: string }[];
  evidenceNote?: string;
  sources: { title: string; url: string }[];
  sourceStatus: 'verified' | 'to_verify';
}
