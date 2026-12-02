# PRD — Thrivepal
### A treatment companion for Man Matters customers

> **Design:** Visual and interaction design is specified in **docs/design/DESIGN.md** (same folder). Where docs/design/DESIGN.md and §13 of this PRD differ, **docs/design/DESIGN.md wins.**
Version 1.0 · For: Mosaic Fellowship Builder Challenge (Part 2) · Brand: Man Matters (Mosaic Wellness)

> **For the coding agent:** This document is the complete specification. Build everything described in **Scope (v1)**, in the order given in **Build plan**, and verify each item in **Acceptance criteria** before you call the work done. Where this document is silent, choose the option that keeps the experience calmer, simpler and more honest. Do not add features that are not listed here.

---

## 0. TL;DR

Thrivepal is a mobile-first web app that sits alongside any Man Matters treatment (hair, beard, testosterone/energy, dandruff). It asks for ~90 seconds on day one (scan the pack, guided photos, a 60-second voice note), then stays silent. When the customer feels doubt ("hair fall increased", "is this even working?", "my bottle turned yellow", "is this worth ₹1,000?"), he opens it, talks or points his camera, and gets **one card**: *you then vs now*, *where you are on the product's real timeline*, and *one honest next step* (on track / too early / not working → doctor). Every doubt and quit reason becomes structured, anonymised insight for Mosaic.

The app must be **reviewable in under 60 seconds** by someone with no treatment history, via one-tap sample journeys.

---

## 1. Problem (from customer research)

Customers don't quit at random. They quit at **moments of doubt**, deciding alone and from memory:

- In the mirror: a little density after 20 days, judged "not worth ₹1,000/month".
- In the shower: extra shedding in early weeks read as the product failing → switches to another brand of the *same drug*.
- At a side effect: sticky hair every morning; a shampoo making thin hair dry.
- At a rumour: "Man Matters minoxidil is water-based, alcohol-based penetrates better"; "my bottle turned yellow". Nobody explains.
- At payment: "more energy" weighed against price, called negligible.
- At day 90: used regularly, saw nothing, "nobody ever asked how it was going."

Root causes:
1. **People can't see slow change** and forget their own starting point, so they compare against hope, not baseline.
2. **Nobody is present at the moment of doubt.** The brand is loud at purchase and silent after.
3. **Genuine non-responders go unnoticed.** They quietly cycle brands, convinced nothing works.

Treatments take 4–6 months; quitting decisions happen in months 1–3. Thrivepal lives in that gap.

**Problem statement:** Young men on Man Matters treatments give up in the first 1–3 months, before the treatment can work, because they have no reliable way to tell whether it is working and no one is with them when doubt hits. They judge a slow treatment by memory against price, read normal effects as failure, and leave — often to a competing brand of the same drug — while customers who genuinely aren't responding are never routed to a better plan.

---

## 2. Goals & non-goals

### Goals
- G1. A customer can set a baseline in ≤ 90 seconds with near-zero typing.
- G2. At any moment of doubt, a customer gets a clear, personal, honest answer in ≤ 30 seconds of his effort.
- G3. Works across product categories via data ("product cards"), not code changes.
- G4. Voice-first, with typing always available.
- G5. A reviewer can experience the full value in < 60 seconds via sample journeys.
- G6. Demonstrate the business value to Mosaic (anonymised insights view).
- G7. Beautiful, calm, premium feel. Smooth on mobile, presentable on desktop.

### Non-goals (do NOT build)
- Streaks, daily logs, badges, points, gamified scores.
- A general "ask me anything" chatbot.
- Upsell carousels or product recommendations beyond the honest next step.
- Comparing the user to other people / leaderboards / "hair score out of 100".
- Real authentication, payments, ordering, or real integration with Man Matters systems (simulate these).
- Diagnosis of any medical condition.

---

## 3. Users

- **Primary:** Indian men, 19–32, on a Man Matters product for hair loss, beard, energy/testosterone, or dandruff. Price-sensitive (often students), private about the condition, discovered the brand via Instagram reels, comfortable with WhatsApp voice notes, speak English or Hinglish.
- **Secondary (demo only):** Mosaic team members viewing anonymised insights; a Man Matters doctor receiving a pre-consult summary.
- **Reviewer:** A Mosaic evaluator on a laptop or phone, with no baseline data, who wants to "get it" fast.

---

## 4. Experience principles (psychology → design)

| # | Principle | Human behaviour | Design rule |
|---|---|---|---|
| P1 | Pull, not push | Unrequested reminders are ignored; streaks create guilt; autonomy sustains motivation | No daily tasks. Max 2–3 milestone nudges per course. The main entry is "Something feels off". |
| P2 | Own baseline is the only fair comparison | Change blindness; people forget their starting point | Capture day one once; every answer shows Then vs Now. |
| P3 | People believe themselves most | Self-persuasion beats brand claims | Replay his own day-one voice note and photo inside answers. |
| P4 | Uncertainty hurts more than bad news | Ambiguity drives anxiety and quitting | Every interaction ends in one of three verdicts. |
| P5 | Framing changes experience | Expected shedding feels like progress; unexpected feels like failure | Set expectations on day zero; reframe symptoms against his week. |
| P6 | Visible progress motivates | Goal-gradient effect | Show "Week X of Y" timeline with the current phase. |
| P7 | Temporal landmarks | Milestones invite reflection | Nudges only at product milestones. |
| P8 | Honesty builds trust | Costly honesty is believed | Non-responders get told plainly and routed to a doctor. |
| P9 | Men's health stigma | Privacy, roommates, family | Discreet UI, neutral notification copy, typing always available, local data by default. |
| P10 | One moment, one answer | Stress narrows attention | Every flow ends on a single Answer Card with one next step. |

**Ethical line:** No fear, false urgency, guilt, or hidden cancel. Retention must come from being right.

---

## 5. Scope (v1) — what to build

1. **Landing / Home** with "Try a sample journey" (4 personas) and "Start my own".
2. **Day Zero flow** (onboarding): pack scan → guided photos (hair/beard only) → voice baseline → expectations → quiet promise.
3. **Home (journey view)**: timeline, current week/phase, the "Something feels off" button, last answer, next sensible check.
4. **Doubt flow**: voice / type / camera input → classification → appropriate capture (drain photo, aligned photo, close-up, bottle photo, or none) → Answer Card.
5. **Answer Card** (the core UI): Then vs Now, Where you are, What it means + one next step, read aloud.
6. **Decision flow**: refill check ("was it worth it?") and "I want to stop" (reason → tailored path).
7. **Honest Verdict + Doctor Summary**: shareable/printable summary page and a simulated "book free consult".
8. **Rumour answers** ("Ask before you switch") within the doubt flow.
9. **Quality report** (bottle/pack photo → batch, expiry, colour → simulated batch alert).
10. **Mosaic Insights** (secondary route): anonymised dashboard from demo data — quit reasons by week, doubt types, batch alerts, non-responders routed.
11. **Settings / Privacy**: what's stored, delete all data, voice on/off, discreet mode.
12. **Product cards** for at least 5 products across 4 categories (Section 9).

---

## 6. Information architecture & routes

```
/                       Landing: value line, "Try a sample journey" (4 cards), "Start my own"
/start                  Day Zero flow (multi-step, one screen per step)
/journey                Home for an active journey (own or sample)
/doubt                  Doubt flow (input → capture → processing → answer)
/answer/:id             Answer Card (deep-linkable)
/decide                 Refill check / "I want to stop"
/doctor-summary/:id     Doctor summary (print-friendly)
/insights               Mosaic Insights (secondary; link in footer "For Mosaic")
/privacy                Privacy & data controls
/about                  What this is, how it was built, disclaimers
```

Global elements:
- Top-left: app mark "Thrivepal". Top-right: discreet-mode toggle (eye icon) and settings.
- Persistent footer on landing/about only: "Concept built for the Mosaic Fellowship. Not an official Man Matters product. Not medical advice."
- When viewing a sample persona: a slim banner "You're viewing a sample journey · Exit sample".

---

## 7. Detailed flows & screens

All copy below is the default; keep it short, warm, plain. Hinglish is allowed in user speech; app replies in clear simple English, with optional Hinglish mode (Settings).

### 7.1 Landing (`/`)
- Headline: **"Is it working? Ask your day one."**
- Sub: "A quiet companion for your Man Matters treatment. 90 seconds to start. Then it waits until you need it."
- Primary: **Try a sample journey** → 4 persona cards (Section 12), each shows: name, product, week, the doubt in quotes. Tap → loads persona and jumps straight into their doubt, ending on the Answer Card (≤ 3 taps).
- Secondary: **Start my own** → `/start`.
- Small "How it works" strip: 3 icons — *Day one* · *Silence* · *Ask when it matters*.

### 7.2 Day Zero (`/start`) — one step per screen, progress dots, back allowed, skip allowed where noted

**Step 1 — Scan your pack**
- Camera view with a rounded rectangle guide: "Point at the front label."
- On capture → AI label reading (Section 10.3) → shows detected product, batch, expiry; user confirms or picks from list ("Not right? Choose your product").
- Fallback: product picker grid (from product cards) + optional batch text field. Also "No camera? Choose instead."
- Also ask (one line, chips): "When did you start?" → *Today* · *This week* · *Pick a date*. Ask dose frequency only if the product card has options (e.g., minoxidil once/twice daily).

**Step 2 — Day-one photos** (only if product card `captureType` includes `scalp` or `beard`)
- Sequence of 2–3 guided shots defined by the product card (e.g., hairline front, left temple, crown).
- Live guidance overlay (Section 10.2): face/head outline, distance and angle indicators, light meter. Shutter enables only when checks pass (green ring). Auto-capture after 1.2 s of stable green.
- Copy: "Same spot, same light, every time. I'll remember the angle for you."
- Skippable: "Skip photos" (verdicts will rely on voice).

**Step 3 — Your voice note**
- Large voice orb. Prompt: "Tell me where you are right now — what bothers you, and what you hope changes. Take up to 30 seconds."
- Hold-to-talk or tap-to-start/tap-to-stop; live transcript; "Type instead" link.
- After stop → AI baseline extraction (Section 10.5) → show **marker chips** ("Thinning at temples", "Lots of hair in drain", "Avoids group photos"). User can remove/edit chips or add one.
- Save original audio blob locally (for playback later) + transcript.

**Step 4 — What to expect**
- Three short lines from the product card: *Early weeks*, *When change usually shows*, *What "working" means*.
- A mini timeline graphic with phases.
- Copy (button): "Got it".

**Step 5 — Quiet promise**
- "That's it. I'll stay quiet. Open me whenever something feels off."
- Optional toggle: "Allow up to 3 milestone nudges" (default on; simulated notifications in-app).
- Button: "Go to my journey".

### 7.3 Journey home (`/journey`)
- Header: product name + "Week 6 of 24" (computed from start date and card `courseWeeks`).
- **Timeline**: horizontal phased bar (e.g., *Shedding window · Settling · Visible change · Judge results*), with a "you are here" marker. Tap a phase → one-line explanation.
- **Primary button (big, centred): "Something feels off"** → `/doubt`.
- Secondary row (small): "Compare then & now" · "Refill check" · "I want to stop".
- "Last answer" mini-card (if any) with date and verdict chip.
- "Next sensible check: Week 10 (in 4 weeks)" — informational, not a task.
- Supply indicator: "About 9 days of supply left" (from start date, pack size, dose) with "Refill early — deliveries to your area can take longer" when within threshold (simulate courier delay by a setting, default 6 days).

### 7.4 Doubt flow (`/doubt`)

**Screen A — Tell me**
- Voice orb + prompt "What's on your mind?" + quick chips for one-tap: *Hair fall increased* · *Nothing's changing* · *Feels sticky/dry/itchy* · *Is this worth it?* · *Something about the bottle* · *I read something online*.
- Type field always visible below.

**Screen B — Classify** (AI, Section 10.6) → `doubtType` + extracted details. Routes to capture:

| doubtType | Capture step | Analysis |
|---|---|---|
| `shedding_increase` | Drain / pillow / comb photo (guide: "Hairs on a plain surface, phone straight above") | Shed-hair count estimate (10.4), compare to prior counts & expected for week |
| `no_change` | Aligned photo vs day one (ghost overlay of day-one photo at 35% opacity) | Then vs Now comparison (10.4) |
| `side_effect` | Optional close-up (scalp/skin) | Match to card `commonEffects`; flakes/redness check |
| `worth_it` | None (optional health data) | Baseline replay + any measurable changes + honest value framing |
| `product_issue` | Bottle/pack photo | Label read (batch/expiry) + colour/appearance + 2 quick questions (smell? texture?) |
| `rumour` | None | Evidence answer from card `rumours` + switching cost |
| `other` | None | Best-effort answer; if unsure → doctor route |

Each capture step has: "Skip — just answer from what I said".

**Screen C — Thinking** (≤ 6 s target): calm animation, copy rotates: "Looking at your day one…", "Checking your week…". Show what is actually happening (labour illusion, honestly).

**Screen D — Answer Card** (7.5).

### 7.5 Answer Card (core component)
Layout (top to bottom), max one screen on a 390×844 phone without scroll for the first two blocks:

1. **Verdict chip** at top: `On track` (calm green) · `Too early to tell` (amber/neutral) · `Talk to a doctor` (deep blue — NOT red; never alarming).
2. **You, then & now**
   - Left: "Day 1" — his marker chips or quote from transcript + thumbnail photo (if any) + ▶ play original voice note.
   - Right: "Today (Week N)" — today's quote/finding + today's photo/measurement.
   - If measurement exists: a one-line delta, e.g., "Visible scalp at temples: about the same as day one" or "Shed hairs: ~60 (week 2: ~40)", with confidence label (*low / medium / high*).
3. **Where you are**: mini timeline with marker + one line: "Week 5 is inside the usual shedding window (weeks 2–8)."
4. **What it means**: 2–3 sentences max, plain, specific to him.
5. **One next step**: a single primary action button (e.g., "Keep going — check again at week 10", "See what helps with stickiness", "Prepare doctor summary", "Report this batch").
6. Footer line: "Not a diagnosis. If something feels very wrong, talk to a doctor." + "I'm here if anything changes."
- Auto read-aloud (TTS) the verdict + what it means + next step, unless voice is off or discreet mode is on. Show a small speaker control.
- Saved to history.

### 7.6 Decision flow (`/decide`)
**Refill check:** "30 seconds before you reorder." Shows Then vs Now summary (latest measurements + baseline replay) and asks "Worth continuing?" → *Yes, reorder* (simulated) · *Not sure* (→ doubt flow) · *No* (→ stop path).

**I want to stop:** one question "What's making you stop?" voice or chips:
- *Too early / not seeing results* → if week < card.judgeAtWeek: timeline + "what's normal" + next check date; if ≥ judgeAtWeek and no change → honest verdict.
- *Side effect* → practical tips from card + doctor option + "alternative formula exists — ask a doctor".
- *Not working* → honest verdict + doctor summary.
- *Money* → honest essentials note from card (`essentials`), smaller pack (simulated), pause option. Never guilt.
- *Need is over* → "Glad it helped. Come back any time." + optional one-tap "What worked for you?" (feeds insights).
- *Something else* → free text → best effort.
Record `quitReason` for insights in all cases.

### 7.7 Honest Verdict & Doctor Summary (`/doctor-summary/:id`)
Trigger: verdict `talk_to_doctor` (from rules) or user request.
- Copy: "This doesn't look like it's working for you yet. That's not your fault, and it doesn't mean nothing will. Here's a summary a doctor can use."
- Summary page (print-friendly, A4, clean): product, batch, start date, weeks on treatment, estimated adherence (from supply/refill gaps), baseline markers + quote, aligned photo pairs (day 1 vs latest), shed counts over time, symptoms reported with dates, previous answers, his own words today, questions he wants to ask (editable).
- Buttons: "Book free consult" (simulated confirmation: "Requested. A Man Matters doctor will see this summary before your call."), "Download PDF" (use browser print to PDF), "Share" (Web Share API if available; otherwise copy link note).

### 7.8 Quality report
From `product_issue`: show detected batch & expiry; check expiry vs today; colour check result (normal / unusual — low confidence); storage advice from card; two chips questions (smell changed? texture changed?). Then: "Thanks — we've flagged batch GX2611 for checking." In demo data, show "2 similar reports this week" to illustrate clustering. Add entry to insights store.

### 7.9 Mosaic Insights (`/insights`)
Header: "What customers are telling us (anonymised demo data)."
Panels:
- **Where doubt happens:** doubts by week (bar chart, weeks 0–24), coloured by type.
- **Why people leave:** quit reasons (bar), and "switched to same-drug competitor" share.
- **Moments saved:** customers who reported shedding in weeks 2–8 and continued (demo metric).
- **Non-responders routed to doctors:** count + median week.
- **Batch alerts:** table — batch, product, reports, first seen, status.
- **Treatment gap days** from late refills (simple stat).
Seed with ~300 synthetic events (generated deterministically). Also include events created during the session.

### 7.10 Privacy (`/privacy`)
- Plain list of what's stored (on this device only): product, start date, transcripts, audio, photos, measurements, answers.
- "Delete everything" (confirm dialog) → clears IndexedDB.
- Toggles: Voice replies on/off · Discreet mode (blurs photos until tapped, hides condition words in UI headers and nudges) · Hinglish replies.

### 7.11 Milestone nudges (simulated)
In-app toast/notification centre (bell icon) showing at most 3 per course, at weeks defined in card `nudges`. Neutral copy, no condition words (e.g., "Week 8 — a good moment to look at then & now."). Provide a dev/demo control to "advance time" by N weeks (in Settings → Demo tools) so reviewers can see nudges and timeline changes.

---

## 8. Data model (local, IndexedDB via Dexie)

```ts
type Category = 'hair' | 'beard' | 'energy' | 'dandruff';
type Verdict = 'on_track' | 'too_early' | 'talk_to_doctor';
type Confidence = 'low' | 'medium' | 'high';

interface Journey {
  id: string;
  isSample: boolean;
  personaId?: string;
  productId: string;          // references ProductCard.id
  batch?: string;
  expiry?: string;            // YYYY-MM
  startDate: string;          // ISO date
  doseFrequency?: 'once' | 'twice';
  packDays: number;           // days of supply per pack
  lastRefillDate?: string;
  baseline: Baseline;
  createdAt: string;
}

interface Baseline {
  transcript: string;
  audioBlobId?: string;       // stored in a blobs table
  markers: Marker[];          // extracted, user-editable
  photos: PhotoRef[];         // day-one guided photos
  healthSnapshot?: HealthSnapshot; // optional/simulated
}

interface Marker { id: string; label: string; dimension: string; } // e.g. dimension 'temples', 'shedding', 'energy_afternoon'

interface PhotoRef {
  id: string; blobId: string; view: string;   // 'hairline' | 'left_temple' | 'crown' | 'beard_left' ...
  takenAt: string; week: number;
  capture: { brightness: number; sharpness: number; alignmentScore: number };
  analysis?: PhotoAnalysis;
}

interface PhotoAnalysis {
  visibleScalpRatio?: number;     // 0..1 within hair ROI (from segmentation)
  hairlineOffset?: number;        // normalised vs face landmarks
  patchCoverage?: number;         // beard
  flakesScore?: number; rednessScore?: number;
  notes: string; confidence: Confidence;
}

interface ShedCount { id: string; week: number; count: number; confidence: Confidence; blobId: string; takenAt: string; }

interface Doubt {
  id: string; journeyId: string; week: number; createdAt: string;
  input: { mode: 'voice' | 'text' | 'chip'; transcript: string; audioBlobId?: string };
  doubtType: 'shedding_increase'|'no_change'|'side_effect'|'worth_it'|'product_issue'|'rumour'|'other';
  details: Record<string, unknown>;
  captureIds: string[];
  answerId: string;
}

interface Answer {
  id: string; journeyId: string; doubtId?: string; week: number; createdAt: string;
  verdict: Verdict; ruleId: string;          // which rule fired (for transparency)
  then: { quote?: string; markers: string[]; photoId?: string; audioBlobId?: string };
  now:  { quote?: string; finding?: string; photoId?: string; measurementLine?: string; confidence?: Confidence };
  whereYouAre: string; whatItMeans: string;
  nextStep: { label: string; action: 'keep_going'|'tips'|'doctor_summary'|'report_batch'|'refill'|'none'; checkAtWeek?: number };
}

interface QuitEvent { id: string; journeyId: string; week: number; reason: 'too_early'|'side_effect'|'not_working'|'money'|'need_over'|'switching_brand'|'other'; text?: string; createdAt: string; }
interface QualityReport { id: string; productId: string; batch?: string; expiry?: string; colour: 'normal'|'unusual'|'unknown'; smellChanged?: boolean; textureChanged?: boolean; createdAt: string; }
interface HealthSnapshot { avgSteps: number; sleepHours: number; workoutsPer2Weeks: number; }
```

Tables: `journeys`, `doubts`, `answers`, `photos`, `shedCounts`, `quitEvents`, `qualityReports`, `blobs`, `settings`, `insightEvents` (synthetic + session).

---

## 9. Product cards (content as data)

Store as typed JSON in `/content/products/*.json`. **All clinical content is a draft to be reviewed by a doctor; display a "Reviewed by: pending clinical review" note on /about.** Include a `sources` array for each card with URLs; the agent must only include sources it has actually verified, or mark `"sourceStatus": "to_verify"`.

Card schema:
```ts
interface ProductCard {
  id: string; name: string; brandLine: string; category: Category;
  isRx: boolean;                    // prescription item (show "doctor-prescribed" note)
  courseWeeks: number;              // e.g. 24
  judgeAtWeek: number;              // earliest fair week to judge results
  packOptions: { label: string; days: number }[];
  doseOptions?: ('once'|'twice')[];
  captureType: ('scalp'|'beard'|'closeup'|'none')[];
  photoViews: string[];             // ordered guided shots
  phases: { fromWeek: number; toWeek: number; name: string; whatsNormal: string }[];
  expectations: { early: string; whenChangeShows: string; whatWorkingMeans: string };
  signalsOfWorking: string[];
  commonEffects: { key: string; label: string; normalWindow?: [number, number]; tips: string[]; seeDoctorIf: string[] }[];
  redFlags: string[];               // always → doctor (e.g. chest pain, dizziness, palpitations, severe rash)
  rumours: { claim: string; answer: string; switchingCost?: string }[];
  storage: string[];
  essentials?: string;              // honest note for money-constrained users
  nudges: { week: number; text: string }[];   // max 3, neutral copy
  evidenceNote?: string;            // for supplements: honest about evidence strength
  sources: { title: string; url: string }[]; sourceStatus: 'verified'|'to_verify';
}
```

Minimum cards (draft content; agent fills from the guidance below, keeping claims conservative):

1. **Minoxidil 5% topical solution (alcohol-free)** — hair, Rx, courseWeeks 24, judgeAtWeek 16. Phases: wk 0–2 *Starting*; wk 2–8 *Shedding window* (extra shedding commonly reported, often a sign follicles are cycling); wk 8–16 *Settling*; wk 16–24 *Visible change for many*; 24+ *Maintenance* (results depend on continued use; stopping usually reverses gains within months). Effects: shedding (normal window 2–8), sticky/greasy residue (tips: apply at night on dry scalp, allow it to dry fully, use the recommended amount; ask a doctor about a foam formulation if it persists), itch/dryness/flaking, unwanted facial hair (keep away from face, wash hands). Red flags: chest pain, fast heartbeat, dizziness, fainting, swelling → stop and seek medical help. Rumours: "Water/alcohol-free formula penetrates less than alcohol-based" → answer: Small studies in Indian men comparing alcohol-free and alcohol-based 5% minoxidil found similar improvement and fewer side effects with alcohol-free; evidence is limited, but there's no good evidence alcohol-free works worse. Switching cost: switching formula can restart irritation or the shedding phase; talk to a doctor before switching. "Bottle turned yellow" → minoxidil solutions can vary in tint; check expiry and storage (cool, away from sunlight, cap closed); if colour, smell or texture changed suddenly, stop using that bottle and report the batch.
2. **Biotin hair gummies** — hair (supplement), not Rx, courseWeeks 12, judgeAtWeek 12. evidenceNote: biotin mainly helps people with a deficiency; it's a support, not a regrowth treatment. Signals: less breakage, nail strength (subjective). Essentials note: if money is tight, the topical treatment matters more than gummies for pattern hair loss — ask a doctor.
3. **Minoxidil beard solution / beard kit** — beard, courseWeeks 24, judgeAtWeek 16, photoViews beard_left, beard_right, chin. Effects: dryness, irritation; red flags as minoxidil.
4. **Testosterone booster (Shilajit + Ashwagandha capsules or gummies)** — energy, not Rx, courseWeeks 12, judgeAtWeek 8, captureType none, signals: afternoon energy, workouts, sleep quality, mood (self-reported + optional health data). evidenceNote: honest — herbal ingredients; effects vary and are modest for many; the app reflects *his* change, not promises. Effects: stomach upset; red flags: if diabetic or on medication, talk to a doctor; palpitations.
5. **Anti-dandruff shampoo (1% ketoconazole)** — dandruff, not Rx, courseWeeks 6, judgeAtWeek 4, captureType closeup. Phases: wk 0–2 *Relief starting*; wk 2–4 *Clearer*; 4+ *Maintenance* (often 1–2×/week; dandruff can return with season/sweat). Effects: dryness (tips: condition lengths, don't over-wash, use as directed), irritation. "Need over" path is normal and celebrated.
6. *(Optional)* **DHT-blocker anti-hair-fall shampoo** — hair, supportive; effects: dryness on thin hair (tips), evidenceNote: supportive, not a treatment on its own.

---

## 10. Intelligence & computer vision

### 10.1 Architecture
- **Client:** Next.js (App Router) + TypeScript, React, Tailwind CSS, Framer Motion, Dexie (IndexedDB), Recharts (insights), MediaPipe Tasks Vision (in-browser), MediaRecorder + Web Audio (voice capture and level meter).
- **Server:** Next.js Route Handlers as a thin proxy to Gemini and Sarvam (keeps both API keys server-side; never expose them to the browser). Stateless — no customer data persisted server-side; do not log request bodies. Rate limit per IP (simple in-memory token bucket) and request size limits (images downscaled client-side to ≤ 1024 px longest side, JPEG q≈0.8; audio ≤ 30 s per request).
- **Reasoning + vision: Google Gemini** via the official `@google/genai` SDK (`new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })`, `ai.models.generateContent`). Model from env `GEMINI_MODEL`; default to the alias `gemini-flash-latest`, and **before coding, call `ai.models.list()` once to confirm the current Flash model name and that it supports image input + structured output**. Use Gemini for: label reading, photo comparison, shed-hair counting, close-up analysis, baseline marker extraction, doubt classification and answer copywriting. Use **structured output** (`config.responseMimeType: "application/json"` + `responseSchema`) for every call, and validate again with Zod; on failure retry once with the validation error, then fall back. Images are sent as inline base64 parts (`inlineData: { mimeType: "image/jpeg", data }`). Temperature ≤ 0.3 for classification/vision, ≤ 0.6 for copy.
- **Voice: Sarvam AI** (built for Indian languages, accents and code-mixed Hinglish).
  - **Speech-to-text:** Sarvam STT REST endpoint (model from env `SARVAM_STT_MODEL`, default `saaras:v3`) with `mode: "codemix"` so English words stay in English inside Hindi speech, and `language_code` `hi-IN` (Hinglish) or `en-IN` per Settings (or auto-detect if the API supports it). **Sync requests accept ~30 s per clip** — cap each recording at 30 s (the baseline prompt becomes "take up to 30 seconds"), or split longer audio into ≤ 28 s chunks and join transcripts. Record with MediaRecorder; if the browser records `webm/opus` and the endpoint rejects it, convert to 16 kHz mono WAV in the browser (Web Audio → PCM → WAV encoder) before upload.
  - **Text-to-speech:** Sarvam TTS (model from env `SARVAM_TTS_MODEL`, default `bulbul:v3`; try `bulbul:v4-flash` if available on the key), a calm male or neutral speaker configurable via `SARVAM_TTS_SPEAKER`, `language_code` matching the reply language, preprocessing enabled for numbers (₹, weeks), output mp3. Cache generated audio per answer in IndexedDB so replays are instant and free.
  - Auth header and exact field names: **verify against https://docs.sarvam.ai (API reference / llms.txt) or the official `sarvamai` JS SDK before implementing**; do not guess.
  - Optional: Sarvam translation (Mayura) to render answers in Hindi when "Hindi replies" is on.
- **Fallbacks (mandatory):** Browser Web Speech API (`webkitSpeechRecognition`, `en-IN`) for STT and `speechSynthesis` for TTS when `SARVAM_API_KEY` is missing or Sarvam fails; typing always available. When `GEMINI_API_KEY` is missing or a call fails/times out (8 s): keyword classifier for doubts (English + Hinglish), product picker instead of label reading, segmentation-only metrics for photos, template copy for answers. **Sample journeys are fully precomputed (including pre-generated Sarvam audio committed to `/public/audio/` if a key is available at build time; otherwise browser TTS) and never require network AI.**

### 10.2 Guided capture (in-browser)
- `getUserMedia` with rear camera for drain/bottle/closeups; front or rear for scalp (user choice; default rear with "flip").
- **Face Landmarker** (MediaPipe) for hairline/temple views: estimate head pose (yaw/pitch/roll) and face box size → distance. Targets: |yaw| < 10°, |pitch| within the view's target ±10°, face box height 45–60% of frame.
- **Light meter:** mean luminance of ROI (target 0.35–0.75) and highlight clipping < 5%.
- **Sharpness:** variance of Laplacian on downscaled grey frame above threshold; prompt "Hold still".
- **Ghost overlay:** for repeat photos, overlay the day-one photo for the same view at 35% opacity; compute alignment score from landmark distance; require ≥ 0.8 to enable shutter.
- Crown view: no face → use guide circle and sharpness/light only; instruct "ask someone, or use a mirror"; allow manual capture.
- Store capture metrics with each photo.

### 10.3 Label reading (pack/bottle)
- Vision LLM prompt → JSON `{ productGuess, productIdFromList | null, batch | null, expiry (YYYY-MM) | null, liquidColour: 'clear'|'light_yellow'|'yellow'|'dark'|'unknown', confidence }`. Pass the list of known product card names/ids.
- Fallback: product picker.

### 10.4 Photo analysis
- **Hair segmentation (in-browser):** MediaPipe Image Segmenter with the multiclass selfie model (has a hair class). Within a scalp ROI (from landmarks or guide), compute `visibleScalpRatio = skinPixels / (skinPixels + hairPixels)`. Compare day-one vs latest **same view only** and only when both alignment scores ≥ 0.8 and brightness within ±15%; otherwise confidence `low`.
- **Hairline offset:** distance between hairline boundary (top of segmented hair at mid-forehead columns) and eyebrow landmarks, normalised by inter-ocular distance.
- **Vision LLM second opinion:** send both aligned images + metrics → JSON `{ comparison: 'less_visible_scalp'|'about_same'|'more_visible_scalp'|'unclear', notes, confidence }`. Final finding = agreement of segmentation delta (threshold ±0.03) and LLM; disagreement → `about_same` with `low` confidence. **Never output hair counts or Norwood stages for scalp photos.**
- **Shed-hair count (drain/comb/pillow):** vision LLM → `{ estimatedCount, range: [lo, hi], surfaceOk: boolean, confidence }`. Show as "about N (range lo–hi)". Compare with previous counts and card phase.
- **Close-ups:** vision LLM → `{ flakes: 0-3, redness: 0-3, notes, confidence }`.
- **Beard:** segmentation of hair class within lower-face ROI → `patchCoverage`.
- All image analysis must state confidence and the line "Trends, not a diagnosis."

### 10.5 Baseline extraction (voice/text → markers)
LLM → JSON `{ markers: [{label (≤ 4 words), dimension}], hopes: string, mood: 'worried'|'neutral'|'hopeful' }`. Max 5 markers. Dimensions per category (card-defined), e.g., hair: `temples`, `crown`, `hairline`, `shedding`, `confidence_social`; energy: `energy_afternoon`, `gym`, `sleep`, `mood`, `intimacy`.
Fallback: keyword rules.

### 10.6 Doubt classification
LLM → JSON `{ doubtType, details: { symptomKeys?: string[], rumourClaim?: string, mentionsRedFlag: boolean, sentiment }, needsCapture: 'drain'|'aligned_photo'|'closeup'|'bottle'|'none' }`. Must detect red flags (chest pain, palpitations, dizziness, fainting, severe rash/swelling, suicidal statements) → **immediate safety card** (see 11) regardless of other logic.
Fallback keyword map (English + common Hinglish: "baal jhad rahe", "hair fall badh gaya", "kuch farak nahi", "chipchipa", "sticky", "worth", "paisa", "yellow", "reddit").

### 10.7 Verdict engine (deterministic; AI only writes copy)
Inputs: `week`, `card`, `doubtType`, measurements, history, red flags.

Rules (first match wins; record `ruleId`):
- R0 `red_flag` → `talk_to_doctor` + safety card (urgent copy, no other content).
- R1 `product_issue` with expiry passed OR colour 'dark' OR smell/texture changed → `talk_to_doctor`(label "Don't use this bottle") + report batch.
- R2 `product_issue` otherwise → `on_track` + storage advice + report batch (optional).
- R3 `shedding_increase` and week within an effect `normalWindow` → `on_track`, check at window end.
- R4 `shedding_increase` outside normal window and count > 1.5× previous median → `talk_to_doctor`.
- R5 `shedding_increase` outside window otherwise → `too_early`, check in 4 weeks.
- R6 `no_change` and week < judgeAtWeek → `too_early`, check at judgeAtWeek.
- R7 `no_change` and week ≥ judgeAtWeek and comparison ∈ {about_same, more_visible_scalp} with confidence ≥ medium (or two consecutive about_same) → `talk_to_doctor` (honest verdict).
- R8 `no_change` and week ≥ judgeAtWeek and comparison = less_visible_scalp → `on_track` ("You may not see it in the mirror, but compared with day one…").
- R9 `side_effect` matching a card effect with no `seeDoctorIf` triggers → `on_track` + tips; else `talk_to_doctor`.
- R10 `worth_it` → verdict from latest measurements (`on_track` if improved, `too_early` if week < judgeAtWeek, else follow R7/R8); copy includes baseline replay + honest value note + `essentials` if money mentioned.
- R11 `rumour` → `on_track` (or `too_early`) + evidence answer + switching cost.
- R12 default → `too_early` + suggest doctor if concern persists.

### 10.8 Answer copywriting
LLM receives: verdict, ruleId, card excerpts (phase, whatsNormal, tips, rumour answer), baseline markers + quote, today's input, measurement lines. Returns JSON `{ whereYouAre (≤ 20 words), whatItMeans (≤ 45 words), nextStepLabel (≤ 8 words), thenQuote (≤ 15 words, verbatim from baseline transcript), nowQuote (≤ 15 words, verbatim from today) }`.
System prompt constraints: warm, plain, second person; never promise results; never diagnose; never contradict the verdict; never mention other customers; no fear or guilt; no product upsell; if Hinglish mode, light Hinglish allowed. Fallback: templates per ruleId.

### 10.9 Voice
- **Input:** VoiceOrb records with MediaRecorder (and shows a live level meter via Web Audio). On stop → upload to `/api/voice/stt` → Sarvam STT (codemix) → transcript shown in an editable field before submit. Max 30 s per clip with a gentle countdown ring in the last 5 s. Live partial transcript: if Sarvam streaming (WebSocket) is straightforward to proxy, use it; otherwise show "Listening…" then the final transcript (acceptable).
- Keep the raw audio blob locally for the baseline (for "play your day one").
- **Output:** `/api/voice/tts` → Sarvam TTS → mp3 → play. Speak only verdict + whatItMeans + next step. Respect voice-off and discreet mode. Show a small speaker control and captions (the text is always on screen).
- **Language setting:** English · Hinglish (default) · Hindi. Hinglish = STT `codemix`, replies in simple English with light Hinglish; Hindi = replies translated (Mayura or Gemini) and spoken in `hi-IN`.
- **Fallback:** Web Speech API / speechSynthesis; if neither is supported, hide the orb and show typing with a one-line note.

### 10.10 Health data (simulated in v1)
Web apps can't read Apple Health/Health Connect directly. In v1, offer "Connect health data (demo)" which loads a simulated snapshot for the energy card, clearly labelled "Demo data". Document the real integration path (native app or Health Connect via Android app) in /about.

---

## 11. Safety, privacy & compliance

- Persistent "Not a diagnosis" line on Answer Cards; full disclaimer on /about.
- **Safety card** for red flags: "Please stop using the product and get medical help now. If it's an emergency, call 112." No other content. For self-harm statements: compassionate message + Tele-MANAS 14416 (India) + 112. Log nothing beyond the event type.
- Data: all customer data in IndexedDB on device. Server proxy is stateless; do not log request bodies. Show this on /privacy.
- Consent screen before first camera/microphone use (one line each, plain).
- Discreet mode: blur photos until tapped; neutral headers ("Your journey"), neutral nudges.
- No real customer names, phone numbers or personal data anywhere. Personas are fictional.
- Branding: use "Man Matters" as the brand context; no official logos. Footer: "Concept — not an official Man Matters product."

---

## 12. Sample journeys (precomputed, no network needed)

Each persona = a complete `Journey` + history + one prepared doubt. Use **illustrated, non-photographic** visuals (generated SVG head/scalp illustrations or abstract density patterns) instead of real people's photos. Tapping a persona plays the doubt with a typing animation of the user's words (and pre-generated Sarvam audio if available), then reveals the Answer Card.

| Persona | Product | Week | Doubt (user words) | Expected verdict |
|---|---|---|---|---|
| **Kabir, 21** | Minoxidil 5% + biotin gummies | 5 | "Bhai, hair fall has increased. Should I switch?" | On track (R3) — shed count ~60 vs ~40 at wk 2; inside shedding window; check at week 10 |
| **Arjun, 22** | Testosterone booster | 8 | "Is this even worth ₹1,000? I don't know if it's doing anything." | On track (R10) — baseline replay "wiped out by 4pm, no gym for a month" vs now; steps +30%, 11 workouts; honest value note + smaller-pack option |
| **Rohan, 24** | Minoxidil 5% | 20 | "I've used it every day. Nothing is changing." | Talk to a doctor (R7) — aligned photos show about the same; honest verdict; doctor summary ready |
| **Dev, 23** | Minoxidil 5% | 3 | "My bottle has turned yellow. Is it safe?" | Too early/On track + report (R2) — batch read, expiry ok, storage advice, "2 similar reports this week", batch flagged |

Each persona journey page must also be explorable (timeline, history of 2–4 past answers, doctor summary for Rohan, insights event added).

---

## 13. Visual & interaction design

> Superseded by **docs/design/DESIGN.md** where they conflict. Keep this section as a fallback summary only.


**Feel:** calm, premium, masculine-neutral, trustworthy — closer to a well-designed health app than a supplement ad. Generous whitespace, one idea per screen.

- **Palette (light theme default; dark theme supported):**
  - Background `#F6F4EF` (warm off-white), Surface `#FFFFFF`, Ink `#14161A`, Muted `#6B6F76`, Hairline `#E6E2D9`.
  - Primary (brand-neutral deep teal) `#0F5C5A`; Primary-soft `#DCEBEA`.
  - Verdicts: On track `#2E7D5B` / soft `#E3F1EA`; Too early `#A06A12` / soft `#F6ECD9`; Doctor `#1F4E8C` / soft `#E1E9F5`. Never use alarm red except the safety card.
  - Dark: Background `#0E1012`, Surface `#171A1D`, Ink `#F2F2EF`.
- **Type:** Headings "Fraunces" (or similar refined serif) for warmth; body "Inter". Sizes: H1 32/38, H2 24/30, body 16/24, small 13/18. Use `next/font`.
- **Shape:** radius 20 cards, 999 chips/buttons; soft shadows (`0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.06)`).
- **Voice orb:** 120 px circle, primary gradient; idle slow breathe (scale 1→1.04, 3 s); listening — reactive to mic level (Web Audio analyser) with soft rings; processing — gentle rotation shimmer.
- **Then & Now block:** two columns with a thin vertical divider; "Day 1" in muted small caps; "Today" in ink; play button on Day 1 with waveform mini-bars.
- **Timeline:** rounded segmented bar, phase labels below, "you are here" dot with subtle pulse.
- **Motion:** Framer Motion, 180–280 ms, ease-out; card reveal: fade + 8 px rise; respect `prefers-reduced-motion`.
- **Layout:** mobile-first (390 px). On desktop ≥ 1024 px, centre the app in a device-like frame (max-width 420 px) on a soft background with a side panel: "What you're seeing" (one-paragraph explanation per screen) to help reviewers.
- **Icons:** Lucide.
- **Accessibility:** WCAG AA contrast; all actions keyboard-accessible; aria-live for transcripts and answers; captions for audio; tap targets ≥ 44 px; text alternative for every voice/camera step.

---

## 14. Copy guidelines

- Second person, short sentences, ≤ 20 words where possible.
- Specific beats generic: "Week 5 is inside the usual shedding window" not "This is normal."
- Never: "guaranteed", "miracle", "scam", fear, shame, guilt, "don't give up!" pressure.
- Always offer a human path (doctor) without making it sound scary.
- Hinglish mode: light touches only ("Bhai, week 5 mein ye normal hai").

---

## 15. Tech stack & project setup

- Next.js 14+ (App Router), TypeScript strict, Tailwind CSS, Framer Motion, Dexie, Zod, Recharts, Lucide, `@mediapipe/tasks-vision`, `@google/genai`, `sarvamai` (official JS SDK, if it fits the server runtime; otherwise plain `fetch`).
- Package manager: pnpm (npm acceptable).
- Env (all server-side except NEXT_PUBLIC_*): `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-flash-latest`), `SARVAM_API_KEY`, `SARVAM_STT_MODEL` (default `saaras:v3`), `SARVAM_TTS_MODEL` (default `bulbul:v3`), `SARVAM_TTS_SPEAKER`, `NEXT_PUBLIC_APP_NAME="Thrivepal"`. The app must run with any or all keys missing. Provide `.env.example`.
- Structure:
```
/app            routes (see §6), /api/ai/{label,compare,shed,closeup,baseline,classify,answer}/route.ts (Gemini), /api/voice/{stt,tts}/route.ts (Sarvam)
/components     AnswerCard, VoiceOrb, Timeline, ThenNow, GuidedCamera, ChipGroup, VerdictChip, PersonaCard, DeviceFrame, ...
/lib            db.ts (Dexie), verdict.ts (rules), cv/ (segmentation, landmarks, quality checks), ai/ (client calls + zod schemas + fallbacks), time.ts (week calc), supply.ts
/content        products/*.json, personas/*.json, insights-seed.ts
/public         illustrations (SVG), MediaPipe model files (or load from CDN with fallback)
/tests          unit (verdict rules, week/supply calc, fallbacks), e2e (Playwright: sample journeys, day zero with typing)
```
- Deploy: Vercel. Provide `README.md` with: what it is, problem, how to run, env vars, how to deploy, architecture diagram (Mermaid), AI tools used (coding agent, Gemini, Sarvam, MediaPipe), limitations, and a "Reviewer quick start" (open link → tap a sample journey).

---

## 16. Build plan (execute in order; commit after each milestone)

1. **M1 Foundations:** project setup, design tokens, fonts, DeviceFrame layout, routes skeleton, Dexie schema, product cards + personas content, week/supply utilities with unit tests.
2. **M2 Answer Card + verdict engine:** deterministic rules with full unit tests (every rule R0–R12), template copy fallbacks, AnswerCard component with the Then & Now block, Timeline, VerdictChip, TTS.
3. **M3 Sample journeys:** landing page with 4 persona cards; precomputed data and SVG illustrations; ≤ 3 taps to Answer Card; journey pages explorable; doctor summary for Rohan.
4. **M4 Voice:** VoiceOrb with MediaRecorder, Sarvam STT (codemix) + TTS proxies, WAV conversion if needed, audio caching, Web Speech fallback, typing fallback, Hinglish keyword fallback classifier.
5. **M5 Day Zero:** pack scan (camera + picker fallback), guided photos with MediaPipe quality checks and auto-capture, baseline extraction (AI + fallback), expectations, quiet promise.
6. **M6 Doubt flow live:** classification → capture routing → analyses (segmentation + LLM) → verdict → AI copy → Answer Card; red-flag safety card.
7. **M7 Decision flow, quality report, doctor summary (print), nudges + demo time-travel.**
8. **M8 Insights dashboard** with seeded synthetic data + session events.
9. **M9 Privacy, discreet mode, dark mode, accessibility pass, reduced motion.**
10. **M10 Polish & verification:** Playwright e2e for all four personas and a typed Day Zero + doubt with AI disabled; Lighthouse ≥ 90 (performance, accessibility, best practices) on mobile; README; deploy to Vercel; final screenshot set in `/docs/screens`.

---

## 17. Acceptance criteria

- [ ] From `/`, each sample persona reaches its Answer Card in ≤ 3 taps and ≤ 10 seconds, with no network AI calls.
- [ ] Each persona's verdict matches §12 and shows the `ruleId` in a small "Why this answer?" disclosure.
- [ ] Day Zero can be completed with camera + voice, and also with **typing only and no camera** (product picker), in ≤ 90 seconds.
- [ ] Guided capture only enables the shutter when light, sharpness and alignment checks pass; repeat photos show the day-one ghost overlay.
- [ ] Doubt flow works by voice, chips and typing; each `doubtType` routes to the correct capture step and can be skipped.
- [ ] Red-flag phrases always show the safety card and nothing else.
- [ ] The app fully works with `GEMINI_API_KEY` and/or `SARVAM_API_KEY` unset (fallbacks), with a subtle "Some AI features are limited" note.
- [ ] With keys set: Hinglish speech (e.g., "bhai hair fall badh gaya hai") is transcribed correctly via Sarvam codemix, and answers are spoken with Sarvam TTS.
- [ ] API keys never appear in client bundles or network responses (verify by searching the built `.next` output).
- [ ] Doctor summary renders cleanly and prints to a one- or two-page A4 PDF.
- [ ] Stop flow records a quit reason and shows the tailored path for all six reasons.
- [ ] Insights page shows the six panels with seeded data and reflects new session events.
- [ ] No customer names/phone numbers anywhere; personas fictional; disclaimers present.
- [ ] Privacy page "Delete everything" clears all local data.
- [ ] Discreet mode blurs photos and neutralises headers/nudges.
- [ ] Mobile Lighthouse ≥ 90 for performance, accessibility, best practices; no console errors.
- [ ] Unit tests for verdict rules, week/supply calculation and fallbacks pass; Playwright e2e passes.
- [ ] Deployed URL works on Chrome (Android/desktop) and Safari (iOS) — voice degrades gracefully where unsupported.

---

## 18. Submission explanation (draft for the application)

> **Thrivepal** is a quiet companion for Man Matters treatments. My interviews showed customers don't quit because products fail — they quit at moments of doubt (more hair in the shower, a sticky scalp, a Reddit rumour, the refill payment), judging slow change from memory. Thrivepal takes 90 seconds on day one (scan the pack, guided photos, a voice note), then stays silent. When doubt hits, the customer talks or points his camera and gets one card: his own day one next to today, where he is on the product's real timeline, and one honest next step — keep going, too early to tell, or talk to a doctor (with a summary ready). It works across hair, beard, energy and dandruff products through simple product cards. For Mosaic, every doubt and quit reason becomes anonymised insight: where customers drop off, which batches draw complaints, and which non-responders need a doctor. Try a sample journey on the home page to see it in 30 seconds.

---

## 19. Open questions (do not block the build)

- Clinical review of all product-card content by a Man Matters doctor.
- Real integrations: QR on packs, WhatsApp delivery link, consult booking API, order history for supply prediction.
- Native app for Health Connect / Apple Health and better camera control.
- Validation study: accuracy of shed-count and segmentation trends vs dermatologist assessment.
