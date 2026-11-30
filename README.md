# thrivepal

**Is your Man Matters treatment working? Ask, and get a straight answer.**
Concept built for the Mosaic Fellowship — not an official Man Matters product, not medical advice.

> **Live:** https://thrivepal.vercel.app

## Reviewer quick start (≈ 20 seconds)

1. Open the live link on a laptop.
2. Click **Just looking? See an example**. You land on the real Home screen as Kabir (21, week 5 of minoxidil), with his question already filled in.
3. Click **See answer**. That's it — two clicks, no sign-up, no network AI.
4. Use **Try another** in the marigold bar to cycle Kabir → Arjun → Rohan → Dev, and **Exit** to start your own (4 short questions).

| Example | Their question | Answer |
|---|---|---|
| Kabir, 21 · minoxidil wk 5 | “Hair fall has increased. Should I switch?” | This is normal for week 5. |
| Arjun, 22 · energy capsules wk 8 | “Is this even worth ₹1,000?” | You’ve improved since you started. |
| Rohan, 24 · minoxidil wk 20 | “I’ve used it every day. Nothing is changing.” | This doesn’t seem to be working. Talk to a doctor. |
| Dev, 23 · minoxidil wk 3 | “My bottle has turned yellow. Is it safe?” | Your bottle is fine to use. |

## The problem

Young men on Man Matters treatments quit in months 1–3 — before slow treatments can work — because they judge change from memory against price, read normal effects (early shedding, a yellow bottle) as failure, and decide alone. Many switch to another brand of the *same drug*. Genuine non-responders are never routed to a better plan.

Thrivepal asks four short questions once (product, when you started, what bothers you, an optional photo), then stays out of the way. When he's worried he talks, taps or types, and gets **one answer** in plain words: *This is normal* · *Too early to tell* · *Talk to a doctor*. What people ask and why they stop becomes anonymous data for Mosaic.

## The flow

| Screen | Route |
|---|---|
| Setup (first visit): product → when you started → what's bothering you → photo (hair/beard only) | `/` |
| Home: “Where you are” (week, progress strip, one plain line) beside “How's it going?” (Tap to talk, text box, chips) | `/` |
| Follow-up, only when it changes the answer: one question, or one photo (camera modal with upload + skip) | `/` |
| Answer: plain headline + icon, Before / Now, two-sentence Why, one button, Listen | `/answer/:id` |
| Menu: My photos · Past answers · Refill · I want to stop · Settings & privacy · About | `/photos` `/answers` `/decide` `/privacy` `/about` |
| Book a free doctor call (notes print to A4) | `/doctor-summary/:id` |
| For Mosaic (linked only from About) | `/insights` |

Six product cards across four categories live in `content/products/*.json`. **All clinical content is a conservative draft — not yet reviewed by a doctor.** Every card's `sourceStatus` is `to_verify`.

## How it decides

```mermaid
flowchart LR
  subgraph Browser["Browser (all customer data in IndexedDB)"]
    UI[Screens] --> V[Answer rules R0–R12<br/>deterministic]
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

- **The answer is never decided by AI.** `lib/verdict.ts` applies rules R0–R12 (first match wins) and records `ruleId` on the answer (`data-rule` in the page, for reviewers). The language model only writes the words, under constraints (no promises, no diagnosis, ≤ 2 sentences, quotes verbatim — checked client-side — template used if anything fails).
- **Red flags** (chest pain, palpitations, dizziness, fainting, swelling, breathing trouble, self-harm — in English, Hinglish and Devanagari) are detected locally *before* any AI call and show only the safety card (112; Tele-MANAS 14416).
- **Photos are asked for only when they can change the answer** (e.g. no hair-fall photo in weeks 2–8, where more hair fall is normal whatever the count).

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
| `SARVAM_STT_MODEL` | `saaras:v3` | `mode: codemix` |
| `SARVAM_TTS_MODEL` / `SARVAM_TTS_SPEAKER` | `bulbul:v3` / `rahul` | mp3, preprocessing on |
| `THRIVEPAL_DISABLE_AI` | — | `1` forces every fallback (used by e2e) |

With any key missing the app still works end to end, and a small “Some features are limited” note appears in the footer.

### Tests

```bash
npm test            # 79 unit tests: answer rules R0–R12, week/supply, fallbacks (EN + Hinglish + Devanagari), quality checks, WAV, examples, seed
npm run test:e2e    # 15 Playwright tests: each example in ≤ 3 clicks with zero AI requests, desktop two-column layout, own setup typed-only,
                    # photo only when it helps, red flags, six stop reasons, refill, discreet mode, time travel, delete everything
npm run check:copy  # fails if a banned concept word ("journey", "doubt", "day one", "verdict", …) appears in any user-facing string
npm run screens     # every screen at 1440×900 and 390×844 → docs/screens (needs a running server on :3100)
```

## Design

`DESIGN.md` (v2) overrides PRD §13: **website first, warm and vibrant.** Cream page, flat solid colour blocks (marigold, tomato, teal, cobalt, lime, blush, sky, mint), Bricolage Grotesque headings, Plus Jakarta Sans body with tabular numbers, 28px rounded cards, pill buttons, a 4px ink “sticker” shadow only on the question and answer cards, flat bold SVG illustrations with 2.5px ink outlines. Answer colours: normal `#1FA463`, too early `#E89B00`, doctor `#2F5BFF`, safety `#D92D20` — always with a heading and an icon, never colour alone. Light is the default; dark exists only as a setting. No gradients, glass, sparkles, chat bubbles or emoji.

Key pieces: `TopBar` + `ExampleBanner` (`components/ChromeLive.tsx`), `TreatmentShell` / `WhereYouAre` / `ProgressStrip` (`components/screens/Shell.tsx`), `TalkBox` (round marigold Tap to talk → tomato with pulsing ring and live sound bars), `AnswerBanner` + `Diptych` (Before / Now), `GuidedCamera` (modal), `ProductArt` / `StepArt` (`components/illustrations/brand.tsx`). Screenshots: `docs/screens/` (`*-desktop.png`, `*-mobile.png`).

## Copy rules

Every screen: one question or statement as the title (≈ 8 words) plus at most one short line, one primary button, plain words, second person — never describing the app. Banned in the UI: quiet companion, day one, journey, moment, doubt, baseline, signal, nudge, insight, verdict, persona, sample journey, almanac, then & now (enforced by `npm run check:copy`). Loading text is just “Checking…” / “Comparing your photos…”.

## AI tools used

- **Coding agent:** Claude Code (Claude Opus 5.5) built the app from the PRD and design spec.
- **Groq** (OpenAI-compatible API, plain `fetch`): label reading, photo comparison, shed-hair estimate, close-ups, starting-point markers, question classification, answer wording. JSON-schema output from Zod schemas, re-validated with Zod, one corrective retry, then fallback. Typical call ≈ 0.3–0.7 s.
- **Sarvam AI**: speech-to-text (`saaras`, codemix, Hinglish) and text-to-speech (`bulbul`).
- **MediaPipe Tasks Vision** (in-browser): face landmarker for head pose/distance/alignment, multiclass selfie segmenter for hair vs scalp.

## Decisions made where the spec was ambiguous (simpler, calmer, more honest)

1. **Spoken answers don't auto-play.** Every answer has a **Listen** button; *Read answers out loud* in Settings makes them read themselves (off by default, never in discreet mode).
2. **Dose and pack size aren't asked.** Setup is four questions; dose defaults to the product's standard dose and pack to its first option (used only for the refill estimate).
3. **The starting point is step 3** (“What's bothering you most right now?”) — saved silently, with markers extracted in the background.
4. **One photo at setup** (the product's first view), not three. Photos later are asked for only when they can change the answer; **Upload a photo instead** is always offered (laptops).
5. **Home chips** vary by category (no “More hair fall” for energy or dandruff; the side-effect chip uses the product's own wording). The bottle and rumour paths are reached by typing (“my bottle turned yellow”).
6. **Primary button on a “normal / too early” answer** reads “Check again at week N” (DESIGN §6.4) and returns Home.
7. **Milestone reminders and the in-app bell were removed** — Home shows nothing but “Where you are” and “How's it going?”.
8. **Examples** are the same Home screen with the question pre-filled; their answers are precomputed (no network) and their answer audio was regenerated offline with system voices, labelled “Example voice”.
9. **AI provider:** first built on Gemini, switched to Groq at the owner's request. Trend photos go at 512 px to fit Groq's free tier; a rate-limited call falls back for that one call only.
10. **Settings live in `localStorage`** so theme and discreet mode apply before first paint. *Delete everything* clears both.
11. **Doctor call** is simulated (“Demo — no call was booked”); the notes print cleanly to A4.

## Limitations

- **Groq free tier:** about 7,000 input tokens per minute for `qwen/qwen3.8-27b`. A question that compares two photos uses roughly half of that, so two photo questions within the same minute make the second one use the on-device fallback (“about the same, low confidence” and template wording). A paid Groq tier removes this.
- **Sarvam:** the provided key returns *402 / no credits*. The proxies are implemented against the documented API and fail gracefully (browser speech recognition and `speechSynthesis` take over), but Hinglish transcription and Sarvam voice could not be verified live. Add credits and they switch on with no code change.
- **Web Speech fallback** varies: Chrome sends audio to Google, Safari iOS support is partial, and Firefox has none (typing always works).
- **Photo analysis** is a trend signal, not validated against dermatologist assessment (PRD §19). MediaPipe models load from Google’s CDN on camera screens only.
- **Health data** is simulated (web apps can’t read Health Connect / HealthKit).
- **Lighthouse** was measured on the earlier paper-and-ink version (performance 92–96, accessibility and best practices 100). The v2 redesign adds two web fonts and has not been re-measured.
- **Answer in place:** on desktop the answer replaces the right column while “Where you are” stays put, but it is technically a new route (`/answer/:id`) so answers stay linkable; the left column re-renders identically.
- **Safari / iOS** and real-camera capture were checked by hand only; the e2e suite runs headless Chromium.
- Rate limiting is in-memory per serverless instance (fine for a demo, not for abuse at scale).
- No real auth, ordering, payments or Man Matters integration — all simulated and labelled.

## Deployment

Live at **https://thrivepal.vercel.app** — Vercel (Next.js 16, Node runtime), connected to this GitHub repo so every push to `main` redeploys. Keys are set as Vercel environment variables and read only in route handlers; a search of the build output finds no key material.
