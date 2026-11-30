# thrivepal

**Is it working? Ask your day one.**
A quiet companion for Man Matters treatments (hair, beard, energy, dandruff). Concept built for the Mosaic Fellowship — not an official Man Matters product, not medical advice.

> **Live:** https://thrivepal.vercel.app

## Reviewer quick start (≈ 30 seconds)

1. Open the live link (phone or laptop — on a laptop the app sits on a “desk” with notes in the margin).
2. Tap any of the four index cards under **Try a sample journey** — Kabir, Arjun, Rohan or Dev.
3. Watch his words type in, then read the **Answer Card**: his day one beside today, where he is on the product’s real timeline, one honest next step. Tap **Why this answer?** to see which rule fired.

That is one tap, no sign-up, no network AI. Then explore: *← back to your journey*, the ruler of weeks, Rohan’s **doctor summary** (prints to A4), Dev’s **Report this batch**, **For Mosaic** in the landing footer, and **Settings → Demo tools** to move time forward and see milestone nudges.

## The problem

Young men on Man Matters treatments quit in months 1–3 — before slow treatments can work — because they judge change from memory against price, read normal effects (early shedding, a yellow bottle) as failure, and decide alone. Many switch to another brand of the *same drug*. Genuine non-responders are never routed to a better plan.

Thrivepal takes ~90 seconds on day one (pack scan, guided photos, a 30-second voice note), then stays silent. At a moment of doubt the customer talks, taps or points his camera and gets **one card** ending in one of three verdicts: **On track · Too early to tell · Talk to a doctor**. Every doubt and quit reason becomes anonymised insight for Mosaic.

## What’s built (PRD §5)

| | Route |
|---|---|
| Landing with 4 sample journeys + “Start my own” | `/` |
| Day Zero: pack scan → guided photos → voice baseline → expectations → quiet promise | `/start` |
| Journey home: Almanac timeline, “Something feels off?”, last answer, next sensible check, supply | `/journey` |
| Doubt flow: voice / chips / typing → classification → one capture (or none) → thinking → answer | `/doubt` |
| Answer Card (deep-linkable) | `/answer/:id` |
| Refill check and “I want to stop” (six tailored paths) | `/decide?mode=refill \| stop` |
| Honest verdict + doctor summary (print-friendly A4), simulated consult booking | `/doctor-summary/:journeyId` |
| Rumour answers (“ask before you switch”), quality report + batch alert | inside `/doubt` |
| Mosaic Insights (six panels, ~300 seeded events + this session’s) | `/insights` |
| Privacy & settings, delete everything, discreet mode, language, theme, demo time-travel | `/privacy` |
| About, disclaimers, clinical-review status, sources | `/about` |

Six product cards across four categories live in `content/products/*.json` (minoxidil 5%, biotin gummies, beard minoxidil, shilajit + ashwagandha capsules, 1% ketoconazole shampoo, DHT-blocker shampoo). **All clinical content is a conservative draft — “Reviewed by: pending clinical review”.** Every card’s `sourceStatus` is `to_verify`: the linked pages were checked to exist and match the topic, but no claim has been clinically verified.

## How it decides

```mermaid
flowchart LR
  subgraph Browser["Browser (all customer data in IndexedDB)"]
    UI[Screens & primitives] --> V[Verdict engine R0–R12<br/>deterministic]
    UI --> CV[MediaPipe<br/>light · steady · angle · hair segmentation]
    UI --> FB[Fallbacks<br/>keyword classifier · templates · Web Speech]
    V --> UI
  end
  UI -- "JSON / images ≤1024px / WAV ≤30s" --> API
  subgraph Server["Next.js route handlers (stateless, no body logging, rate-limited)"]
    API[/api/ai/* · /api/voice/*/]
  end
  API --> G[Groq<br/>Qwen 3.8 vision · GPT-OSS text fallback · JSON schema + Zod]
  API --> S[Sarvam AI<br/>saaras STT codemix · bulbul TTS]
```

- **The verdict is never decided by AI.** `lib/verdict.ts` applies rules R0–R12 (first match wins) and records `ruleId`. The language model only writes the words, under constraints (no promises, no diagnosis, quotes must be verbatim — checked client-side — and the template is used if anything fails).
- **Red flags** (chest pain, palpitations, dizziness, fainting, swelling, breathing trouble, self-harm — in English, Hinglish and Devanagari) are detected locally *before* any AI call and show only the safety card (112; Tele-MANAS 14416 for self-harm). Nothing but the event type is logged.
- **Photo analysis** compares the same view only; segmentation and the vision model must agree (±0.03), otherwise “about the same, low confidence”. Never hair counts or Norwood stages for scalp photos. Every measurement states its confidence and “Trends, not a diagnosis.”

## Run it

```bash
npm install
cp .env.example .env.local   # optional — everything works with no keys
npm run dev                  # http://localhost:3000
```

| Env var (server-side only) | Default | Notes |
|---|---|---|
| `GROQ_API_KEY` | — | Reasoning + vision |
| `GROQ_MODEL` | `qwen/qwen3.8-27b` | Confirmed via `GET /openai/v1/models`; the only model on the account that reads images |
| `GROQ_FALLBACK_MODEL` | `openai/gpt-oss-20b` | Text-only calls, tried when the primary is rate-limited or slow |
| `SARVAM_API_KEY` | — | STT + TTS |
| `SARVAM_STT_MODEL` | `saaras:v3` | `mode: codemix`; `saaras:v4` also works |
| `SARVAM_TTS_MODEL` / `SARVAM_TTS_SPEAKER` | `bulbul:v3` / `rahul` | mp3, preprocessing on |
| `THRIVEPAL_DISABLE_AI` | — | `1` forces every fallback (used by e2e) |

With any key missing the app still works end to end, and a subtle “Some AI features are limited” note appears.

### Tests

```bash
npm test            # 79 unit tests: verdict rules R0–R12, week/supply, fallbacks (EN + Hinglish + Devanagari), quality checks, WAV, personas, seed
npm run test:e2e    # Playwright (13): four sample journeys (1 tap, <10 s, zero AI requests), typed Day Zero + doubt with AI disabled,
                    # capture routing + skips, red flags, six stop reasons, refill, discreet mode, time travel, nudges, delete everything
npm run screens     # light + dark screenshots of every screen → docs/screens (needs a running server on :3100)
```

## Design

`Thrivapal_DESIGN.md` overrides PRD §13. The look is paper and ink: warm paper with a faint grain, hairline rules, Instrument Serif for things he should *feel*, Geist for things he should *do*, JetBrains Mono for things he should *check*. Primitives (`components/primitives`): `Sheet`, `Diptych`, `InkLine` (voice — a hairline that becomes a live ink trace; no orb), `Almanac` (ruler of weeks; no progress bars), `VerdictMark` (word + drawn circle / dotted underline / margin bracket — never colour alone), `ContactSheet` frames with wipe compare, `GuideFrame`, `LabelCard`, `MonoLabel`, `SerifQuote`, `InkButton`, `TextChip`, `MarginNote`, `ThenNowMark`. Screenshots: `docs/screens/`.

## AI tools used

- **Coding agent:** Claude Code (Claude Opus 5.5) built the app from the PRD and design spec.
- **Groq** (OpenAI-compatible API, plain `fetch`): label reading, photo comparison, shed-hair estimate, close-ups, baseline markers, doubt classification, answer wording. `qwen/qwen3.8-27b` for everything (it is the account's only vision model), `openai/gpt-oss-20b` as the text fallback. JSON-schema output from Zod schemas, re-validated with Zod, one corrective retry, then fallback. Typical call ≈ 0.3–0.7 s.
- **Sarvam AI**: speech-to-text (`saaras`, codemix, Hinglish) and text-to-speech (`bulbul`). Endpoints and field names taken from docs.sarvam.ai API reference.
- **MediaPipe Tasks Vision** (in-browser): face landmarker for head pose/distance/alignment, multiclass selfie segmenter for hair vs scalp.

## Decisions made where the spec was ambiguous (calmer, simpler, more honest)

1. **Voice replies default off.** PRD §7.5 says auto read-aloud; DESIGN §5 (which wins) says “no sound by default”. A `▶ LISTEN` control is on every answer; turning on *Voice replies* in Settings makes answers read themselves.
2. **Settings live in `localStorage`** (theme, discreet, language, demo offset), not the Dexie `settings` table, so theme and discreet mode apply before first paint. *Delete everything* clears both.
3. **Sample audio**: the Sarvam account had no credits at build time, so the fictional personas’ day-one notes and read-aloud answers were generated offline with system voices and are labelled “sample voice”. Sample answers are fully precomputed; their verdicts still come from the rule engine (unit-tested against PRD §12).
4. **AI provider**: the app was first built on Google Gemini and then switched to Groq at the owner’s request. Photos that only need a visual trend (scalp/beard comparison, drain, close-up) are sent at 512 px to fit Groq’s free-tier token limit; pack labels stay at 1024 px so batch and expiry print is legible. A rate-limited call (429) falls back for that one call only, rather than switching AI off for the session.
5. **R10 “worth it”** needs to know whether things improved. For products without photos it asks one question (“Compared with your day one…”) and, for the energy card, offers clearly labelled demo health data.
6. **R9 side effects** ask “Is any of this happening?” using the card’s `seeDoctorIf` list, so the rule can be applied honestly.
7. **Pack size** defaults to the card’s first pack option (one fewer question). Dose is asked only when the card has two options.
8. **“Use a saved photo”** is offered for pack, bottle, drain and close-up shots, never for aligned scalp/beard photos, where the shutter only enables after light, steadiness and angle checks pass.
9. **Switching brand** is detected from the free-text “Something else” stop reason rather than adding a seventh option.
10. **Live partial transcripts** appear only with the browser’s speech recognition. With Sarvam the line shows “listening…” and then the final, editable transcript (allowed by PRD §10.9).
11. **Doctor summary “Share”** uses the Web Share API. Since data is on-device only, the fallback tells you to use *Download PDF* for a doctor.
12. **Framer Motion was replaced with CSS animations** (same ink-draw, stamp and sheet-reveal motions) to keep mobile Lighthouse ≥ 90.

## Limitations

- **Groq free tier:** about 7,000 input tokens per minute for `qwen/qwen3.8-27b`. A doubt that compares two photos uses roughly half of that, so two photo doubts within the same minute make the second one use the on-device fallback (“about the same, low confidence” and template wording). A paid Groq tier removes this.
- **Sarvam:** the provided key returns *402 / no credits*. The proxies are implemented against the documented API and fail gracefully (browser speech recognition and `speechSynthesis` take over), but Hinglish transcription and Sarvam voice could not be verified live. Add credits and they switch on with no code change.
- **Web Speech fallback** varies: Chrome sends audio to Google, Safari iOS support is partial, and Firefox has none (typing always works).
- **Photo analysis** is a trend signal, not validated against dermatologist assessment (PRD §19). MediaPipe models load from Google’s CDN on camera screens only.
- **Health data** is simulated (web apps can’t read Health Connect / HealthKit).
- **Lighthouse (mobile, local production build):** accessibility 100 and best practices 100 everywhere; performance 92–96 on landing, journey, answer, doctor summary, decide, start, privacy and about. `/insights` scores ≈ 87 because its report is computed client-side and charts are heavy.
- Rate limiting is in-memory per serverless instance (fine for a demo, not for abuse at scale).
- No real auth, ordering, payments or Man Matters integration — all simulated and labelled.

## Deployment

Live at **https://thrivepal.vercel.app** — Vercel (Next.js 16, Node runtime), connected to this GitHub repo so every push to `main` redeploys. Keys are set as Vercel environment variables and read only in route handlers; a search of the build output finds no key material.
