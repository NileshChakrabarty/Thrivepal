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
| Setup (first visit): your Man Matters product (real catalogue: photos, prices, search, by concern) → when you started → what's bothering you → photo (hair/beard only) | `/` |
| Add another treatment (same steps; each treatment has its own weeks, answers, photos and refill) | `/add` |
| Home: hello, **all your treatments** (tap to switch, or add one), today's three tiles (next check-in, refill, last answer), then “Where you are” beside “How's it going?” | `/` |
| Follow-up, only when it changes the answer: one question, or one photo (camera modal with upload + skip) | `/` |
| Answer: plain headline + icon, Your first day / Today, two-sentence Why, what happens next, Listen | `/answer/:id` |
| Menu, in three groups: this treatment (Past answers · My photos · Refill · I want to stop) · your treatments (switch · add) · you (account · settings & privacy · about) | `/answers` `/photos` `/decide` `/add` `/account` `/privacy` `/about` |
| Refill: “Reorder on Man Matters” opens that exact product page on manmatters.com; “I just got a new pack” logs it | `/decide?mode=refill` |
| Book a free doctor call (notes print to A4) | `/doctor-summary/:id` |
| For Mosaic (linked only from About) | `/insights` |

**Catalogue:** 50 Man Matters treatment products (hair, beard, dandruff, energy), read from manmatters.com's product sitemap on 1 Dec 2026, live in `content/catalog.json` with their own photos in `public/mm/`. Each points to one of eight guidance cards in `content/products/*.json` (what's normal week by week, side effects, when to judge). Skin, fitness and everyday products (body wash, deodorant, creatine) aren't covered. Kits are tracked by their main treatment, and finasteride combinations use the minoxidil card (finasteride's own effects aren't listed yet). **All clinical content is a conservative draft — not yet reviewed by a doctor.** Every card's `sourceStatus` is `to_verify`.

## How it decides

```mermaid
flowchart LR
  subgraph Browser["Browser"]
    UI[Screens] --> V[Answer rules R0–R12<br/>deterministic]
    UI --> CV[MediaPipe<br/>light · steady · angle · hair segmentation]
    UI --> FB[Fallbacks<br/>keyword classifier · templates · Web Speech]
    UI --> IDB[(IndexedDB cache<br/>works offline)]
    IDB -- "outbox: changed records + files" --> SYNC
  end
  UI -- "sign up / sign in" --> AUTH
  UI -- "JSON / images ≤1024px / WAV ≤30s" --> API
  subgraph Server["Next.js on Vercel (every data route checks the session)"]
    AUTH[/api/auth/* — Better Auth/]
    SYNC[/api/sync — pull + push/]
    MEDIA[/api/media — private files/]
    API[/api/ai/* · /api/voice/*/]
  end
  AUTH --> PG[(Neon Postgres<br/>users · sessions · treatments · answers · photos · …)]
  SYNC --> PG
  MEDIA --> BLOB[(Vercel Blob, private<br/>photos · voice notes)]
  MEDIA --> PG
  API --> G[Fallback chain<br/>Gemini Flash-Lite · Groq Qwen · OpenRouter free models]
  API --> W[Groq Whisper<br/>speech-to-text]
```

- **Two kinds of question, two kinds of answer.** *Decisions* (keep going, stop, switch, see a doctor) are made only by the rules below. *How-to questions* (applying, missed doses, skipping on purpose, washing, combining with other things, blood tests) are answered only from that product's guide (`faq` in `content/products/*.json`) by `/api/ai/ask` — the model may only use the guide and must say "not covered" otherwise — with an on-device keyword match as fallback that needs a specific keyword, never a generic one. Anything the guide doesn't cover: "I won't guess" and a free doctor call. Red flags still come first.
- **The answer is never decided by AI.** `lib/answers/verdict.ts` applies rules R0–R12 (first match wins) and records `ruleId` on the answer (`data-rule` in the page, for reviewers). The words come from reviewed templates by default (instant, nothing off-script). Optional AI rewording (`NEXT_PUBLIC_AI_WORDING=on`) writes them under constraints (no promises, no diagnosis, ≤ 2 sentences, quotes verbatim — checked client-side — template used if anything fails).
- **Red flags** (chest pain, palpitations, dizziness, fainting, swelling, breathing trouble, self-harm — in English, and also when typed in Hindi or Hinglish as a safety net) are detected locally *before* any AI call and show only the safety card (112; Tele-MANAS 14416).
- **Past the fair week, his own word counts** (`R7_no_change_reported`): with no photo to compare (energy, dandruff, a skipped or blurry photo), "no change" after the product's judge week routes to a free doctor call instead of "too early" forever.
- **Photos where results can be seen:** every hair, beard and scalp product asks for one starting photo of the spot he picks (hairline / temples / crown, a beard side, or a scalp close-up); energy products never do. Later photos line up against a ghost of the first. *His own eyes come first* (same spot, same angle, side by side); the photo check is labelled "a hint, not a diagnosis" and counts toward a decision only when both photos line up well (alignment ≥ 0.8) — otherwise the decision rests on his week and his own report. It is not validated against clinical assessment. Photos are compared in plain words — less / about the same / more scalp (or skin) showing, with how sure — never a count. During a question, a photo is asked for only when it can change the answer.

## The guided stories (`/story`)

"Just looking? See how it works" opens a picker with three stories, one person and one worry each ([docs/story/v4-plan.md](docs/story/v4-plan.md)):

| Story | Worry | What Thrivepal says |
|---|---|---|
| Kabir, 21 · minoxidil · week 5 | "More hair is falling. Is it making it worse?" | This is normal for week 5. Keep going, I'll check in with you at week 10 |
| Rohan, 24 · minoxidil · week 20 | "Five months. Nothing has changed." | This doesn't seem to be working. Talk to a doctor |
| Arjun, 22 · energy capsules · week 8 | "Is this even worth ₹1,000?" | You've improved since you started. A smaller pack is fine |

Each story stays with one person, one idea per step (14–15 steps):
1. His night: what he sees and what he's afraid of.
2. What's at stake (Kabir and Rohan: the real Man Matters product page, a credited screenshot).
3. He texts a friend, who gives confident, wrong advice (a drawn chat, made up).
4. Now he's more confused (a drawn search page, made up).
5. Where Thrivepal comes in: an AI companion he set up on his first day, so it knows where he started.
6. He opens Thrivepal. 7. He types what he'd text a friend. 8. (Hair) It asks for one same-angle photo.
9–12. The **real app**: you tap See answer; Thrivepal's reply; his first day next to today; what happens next (you tap it).
13. What he does next, and what he texts his friend.
14. Without Thrivepal (grey) next to with Thrivepal (bright).
15. Your turn: try it with your own treatment.

- **Navigation:** the place is in the URL (`/story#rohan/7`), so Back, Forward and reload work. Use ←/→ or swipe to move and Esc to leave; "All stories" returns to the picker.
- **No robotic voices:** narration comes only from natural-voice recordings (`npx tsx scripts/story-audio.mjs --engine groq|gemini|sarvam`). Until a story is fully recorded there's no audio button, and the device voice is never used.
- **Local only:** no AI or server calls, and examples never leave the device. The For Mosaic page shows how many people start and finish each story.

## Accounts and data

| Layer | What | Where |
|---|---|---|
| Sign up / sign in | Better Auth, email + password, httpOnly session cookie (7 days, signed cookie cache) | `lib/server/auth.ts`, `app/api/auth/[...all]`, pages `/sign-up`, `/sign-in`, `/account` |
| Database | Neon Postgres (Vercel Marketplace), Drizzle ORM, SQL migrations in `drizzle/` | `lib/server/db/schema.ts` |
| Files | Vercel Blob **private** store `thrivepal-media`; served only through `/api/media/[id]` after an owner check | `app/api/media` |
| Sync | IndexedDB stays the fast, offline cache. Dexie hooks queue every change in an outbox (localStorage); it is pushed to `/api/sync` and files to `/api/media`. On sign-in the account is pulled into the device | `lib/sync/*`, `lib/data/db.ts` |

**Tables.** Auth: `user`, `session`, `account`, `verification`, `rate_limit`. App: `journeys`, `doubts`, `answers`, `photos`, `shed_counts`, `quit_events`, `quality_reports` (each keyed by `(user_id, id)`, the full record in `data jsonb` plus queryable columns such as product, verdict, rule, week), `media` (who owns which file), `user_settings` (language, read-aloud, discreet, theme). Every app row is deleted with its user (`on delete cascade`); files are deleted first.

**Rules.**
- Examples never leave the device and need no account.
- Every data route reads the user from the session; ids from the browser are never trusted, and one user can't read or overwrite another's rows or files (tested).
- Sign out clears the device. Signing in as someone else on the same device clears the previous person's data first. The first sign-in on a device uploads anything made there before.
- "Delete everything" removes the account's records and files on the server and this device; "Delete my account" also removes the account.
- AI and voice routes require a signed-in user, are rate-limited per device, and validate input size and shape.
- Sync refuses treatments without a valid start date; aggregates parse dates in code, so one bad row can't break a page for everyone.
- **Sessions:** signed out after 30 minutes without activity (a one-minute "Still there?" warning first; coming back to a closed tab or laptop counts too); the server session also ends after 12 hours without use. Any sign-out — chosen, timed out or expired — clears this device's data, signs out every open tab, and lands on the sign-in page saying why. Account-only pages (Your account, Add a treatment) redirect to sign-in and back. Cookies: httpOnly, SameSite=Lax, Secure in production.
- **CSRF:** every data route refuses writes whose Origin isn't this site (checked where the signed-in user is read).
- Every response carries security headers: no framing (`X-Frame-Options`, `frame-ancestors 'none'`), `nosniff`, strict referrer, camera/mic for this site only, HSTS.

**For Man Matters.** "Reorder on Man Matters" opens that exact product page tagged `utm_source=thrivepal&utm_medium=refill&utm_campaign=<guide>` (no personal data), so reorders Thrivepal brings back appear in Man Matters' analytics; For Mosaic shows reorders and how many came before a gap.

**Google (optional).** With `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` set: "Continue with Google" on sign-up and sign-in, asking only for name and email (non-sensitive scopes, so no Google review and no test-user list). Reminders never need Google permission: "Remind me" opens Google Calendar with the event filled in (he taps Save), or downloads a calendar file for Apple/Outlook. Without the keys, everything works except the Google button.

**Every answer leads to an action.** "Talk to a doctor" → his notes → Man Matters' verified doctors (`/pages/experts-landing`, tagged); product photos → that product on manmatters.com (tagged); check-ins → "Remind me"; refill → reorder the exact product.

**Reminders without nagging.** Check-ins and reorder dates can be added to his own calendar (`.ics`, 9 am alert) with titles that never name the product. The bell lists only what needs him: a due check-in, a pack running low, the week a treatment can be fairly judged.

**Run locally with the database.** `vercel env pull .env.local` (or copy `.env.example` and fill it), then `npm run db:migrate` and `npm run dev`. Schema changes: edit `lib/server/db/schema.ts`, `npm run db:generate`, commit the SQL, `npm run db:migrate`.

**Not built yet** (needs an email provider): email verification and "forgot password". Sign-in with Google can be added as a Better Auth social provider.

## Project structure

```
app/                    Routes (Next.js App Router) — one folder per page, plus api/
  api/                  ai/* · voice/* · sync · media · account/* · status · auth/[...all]
components/
  layout/               AppFrame (page frame) · TopBar (header, menu, bell) · Splash · SessionGuard · SyncBoot
  screens/              One component per page: Welcome, Home, Progress, Decide (refill/stop), Account, …
  home/                 HomeTop (week bar, coming up) · StartingPoint · Tour (first-time guide)
  answer/               AnswerCard · Diptych (first day vs today)
  photos/               GuidedCamera · TakePhoto (spot picker, saving, comparison)
  products/             ProductPicker (Man Matters catalogue) · ProductThumb
  account/              Avatar (+ picker)
  ui/                   Shared building blocks: buttons, cards, PageHeader, TalkBox, media, Thinking, AddToCalendar
  story/                The guided stories ("See how it works")
  illustrations/        Original SVG art: Spots (incl. the growing plant), brand, product art
  insights/             Charts for the For Mosaic page
lib/
  answers/              The decision engine: verdict (rules R0–R12) · copy (templates) · classify · resolve
                        (worry → answer) · chips · faq + ask (guide-grounded how-to answers) · analyze (photos)
  data/                 On-device data: db (IndexedDB) · journey · settings · notifications · boot scripts
  auth/                 client (Better Auth) · session (idle timeout, sign-out everywhere)
  sync/                 Outbox + pull/push with the server
  ai/ · voice/ · cv/    AI client and schemas · speech-to-text/read-aloud · in-browser vision
  server/               Server-only: auth, database, LLM chain, rate limits, session/CSRF checks
  utils/                time · supply · wave
  calendar/             Google Calendar reminders (with his permission) · ics files (fallback)
  types.ts              Shared types
content/                Product guides (products/*.json), Man Matters catalogue, example people, stories
public/                 Product photos (mm/), icons
drizzle/                Database migrations
tests/
  unit/                 Vitest: rules, classifier, guide answers, time/supply, …
  e2e/                  Playwright: every flow (npm run test:e2e)
  qa/                   Full QA pass + tools/ (audit, a11y, probes, timing, live checks)
scripts/                ship-check.sh (all checks before a push) · banned-words · screens · story-audio
docs/                   Product spec, design, story plans, QA report, screenshots — see docs/README.md
```

## Run it

```bash
npm install
cp .env.example .env.local   # database + auth keys needed for accounts; examples work without
npm run dev                  # http://localhost:3000
```

| Env var (server-side only) | Default | Notes |
|---|---|---|
| `GOOGLE_AI_API_KEY` | — | Gemini (AI Studio, free tier): first choice for photos |
| `GROQ_API_KEY` | — | First choice for answer wording; Whisper speech-to-text; photo backup |
| `OPENROUTER_API_KEY` | — | Free `:free` models as the last backup (about 50 requests a day on the free tier) |
| `GROQ_STT_MODEL` | `whisper-large-v3` | Speech-to-text model |
| `SARVAM_API_KEY` | — | Speech-to-text backup + read-aloud voice |
| `SARVAM_STT_MODEL` | `saaras:v3` | `mode: codemix` |
| `SARVAM_TTS_MODEL` / `SARVAM_TTS_SPEAKER` | `bulbul:v3` / `rahul` | mp3, preprocessing on |
| `THRIVEPAL_DISABLE_AI` | — | `1` forces every fallback (used by e2e) |

With any key missing the app still works end to end, and a small “Some features are limited” note appears in the footer.

### Tests

```bash
npm test            # 170 unit tests: answer rules R0–R12 (incl. R7 reported), week/supply, fallbacks, red flags, quality checks, WAV, examples, seed
npm run test:e2e    # 56 Playwright tests: examples in ≤ 3 clicks with zero AI requests, setup per product, photos per product and per spot,
                    # data per account (another account can't read, see or overwrite it), delete everything incl. files, stop reasons,
                    # refill links, calendar reminders, menu height + keyboard focus, dark-mode axe, security headers
./scripts/ship-check.sh        # types + copy rules + unit + e2e (fresh build); nothing is pushed unless all green
node tests/qa/tools/audit.mjs  # every screen, phone + laptop, light/dark/discreet: screenshots + sideways-scroll check
node tests/qa/tools/a11y.mjs   # WCAG 2.2 AA (axe) on 14 screens × light/dark × phone/laptop
node tests/qa/tools/probe-products.mjs  # every product × every worry chip → the answer each gives
npm run check:copy  # fails if a banned concept word ("journey", "doubt", "day one", "verdict", …) appears in any user-facing string
npm run screens     # every screen at 1440×900 and 390×844 → docs/screens (needs a running server on :3100)
```

## Design

**Current (v3):** a website — one top bar with the week, a bell and a menu; every page opens with a small label, one headline, one line and at most one action; soft cards, a dark primary button, colour only where it means something (marigold = action, category colour = treatment, answer colours = verdict); real Man Matters product photos to show which product, and original illustrations (a plant that grows one stage per phase of the treatment). English only.

`docs/design/DESIGN.md` (v2) overrides PRD §13: **website first, warm and vibrant.** Cream page, flat solid colour blocks (marigold, tomato, teal, cobalt, lime, blush, sky, mint), Bricolage Grotesque headings, Plus Jakarta Sans body with tabular numbers, 28px rounded cards, pill buttons, a 4px ink “sticker” shadow only on the question and answer cards, flat bold SVG illustrations with 2.5px ink outlines. Answer colours: normal `#1FA463`, too early `#E89B00`, doctor `#2F5BFF`, safety `#D92D20` — always with a heading and an icon, never colour alone. Light is the default; dark exists only as a setting. No gradients, glass, sparkles, chat bubbles or emoji.

Key pieces: `TopBar` + `ExampleBanner` (`components/layout/TopBar.tsx`), `TreatmentShell` / `WhereYouAre` / `ProgressStrip` (`components/screens/Shell.tsx`), `TalkBox` (round marigold Tap to talk → tomato with pulsing ring and live sound bars), `AnswerBanner` + `Diptych` (Before / Now), `GuidedCamera` (modal), `ProductArt` / `StepArt` (`components/illustrations/brand.tsx`). Screenshots: `docs/screens/` (`*-desktop.png`, `*-mobile.png`).

## Copy rules

Every screen: one question or statement as the title (≈ 8 words) plus at most one short line, one primary button, plain words, second person — never describing the app. Banned in the UI: quiet companion, day one, journey, moment, doubt, baseline, signal, nudge, insight, verdict, persona, sample journey, almanac, then & now (enforced by `npm run check:copy`). Loading text is just “Checking…” / “Comparing your photos…”.

## AI tools used

- **Coding agent:** Claude Code (Claude Opus 5.5) built the app from the PRD and design spec.
- **AI fallback chain** (`lib/server/llm.ts`, OpenAI-compatible APIs, plain `fetch`): label reading, photo comparison, close-ups, starting-point markers, question classification, answer wording.
  - Photos: Gemini 3.5 Flash-Lite → Gemini 3.1 Flash-Lite → Groq Qwen 3.8 → OpenRouter Nemotron VL (free) → OpenRouter Particle-1 (free).
  - Wording: Groq Qwen 3.8 → Gemini 3.5 Flash-Lite → Groq GPT-OSS 20B → Gemini 3.1 Flash-Lite → OpenRouter Nemotron VL (free).
  - A route that is rate-limited, overloaded or failing is skipped for 30 s–1 h, so the next request goes straight to one that works. Each route gets at most ~40% of the time budget (10 s for photos, 8 s for text). Output is JSON-schema, re-validated with Zod, one corrective retry, then the next route; if all fail, the on-device fallback. Server logs record which route answered (never the content).
  - Typical call: photos ≈ 1.3–2.5 s (Gemini), text ≈ 0.3–0.9 s (Groq).
- **Speech-to-text**: Groq Whisper (`whisper-large-v3`, ≈ 0.4 s) → Sarvam (`saaras`, codemix) → browser speech recognition → typing.
- **Read aloud**: Sarvam (`bulbul`) → browser `speechSynthesis`.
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
9. **AI providers:** first built on Gemini, then Groq, now a chain of free tiers (Gemini, Groq, OpenRouter) so no single rate limit decides whether a user gets an AI-read photo. Trend photos go at 512 px to keep every call small.
10. **Settings live in `localStorage`** so theme and discreet mode apply before first paint. *Delete everything* clears both.
11. **Doctor call** is simulated (“Demo — no call was booked”); the notes print cleanly to A4.

## Limitations

- **Free tiers:** each provider has its own limits (Groq ≈ 7,000 tokens/min on Qwen; OpenRouter 50 free requests/day; Gemini daily caps). The chain spreads load across them; only if all are exhausted does a question use the on-device fallback. The full Gemini Flash models were too slow on the free tier (10–26 s) and are not used.
- **Privacy of free tiers:** Google's and some OpenRouter providers' free tiers may use inputs to improve their models. Fine for a concept with sample data; real customer photos need paid, no-training tiers.
- **Sarvam:** the provided key returns *402 / no credits*. Speech-to-text now uses Groq Whisper first; read-aloud falls back to the browser's `speechSynthesis`. Add Sarvam credits and its voice switches on with no code change.
- **Web Speech fallback** varies: Chrome sends audio to Google, Safari iOS support is partial, and Firefox has none (typing always works).
- **Photo analysis** is a trend signal, not validated against dermatologist assessment (PRD §19). MediaPipe models load from Google’s CDN on camera screens only.
- **Health data** is simulated (web apps can’t read Health Connect / HealthKit).
- **Lighthouse** was measured on the earlier paper-and-ink version (performance 92–96, accessibility and best practices 100). The v2 redesign adds two web fonts and has not been re-measured.
- **Answer in place:** on desktop the answer replaces the right column while “Where you are” stays put, but it is technically a new route (`/answer/:id`) so answers stay linkable; the left column re-renders identically.
- **Safari / iOS** and real-camera capture were checked by hand only; the e2e suite runs headless Chromium.
- Rate limiting is in-memory per serverless instance (fine for a demo, not for abuse at scale).
- No ordering, payments or Man Matters integration: “Reorder” opens the real product page, and nothing is bought inside Thrivepal.
- **Account standing** (“top X% of Thrivepal members for sticking with a treatment”) is computed from Thrivepal's own members only, and shown only once there are 20+; it is never a claim about Man Matters' customers.
- **Sync conflicts:** last write wins per record. Most records are written once (answers, photos, events); a treatment edited on two offline devices keeps whichever syncs last.
- **Rate limits:** AI and voice routes use an in-memory token bucket per instance, plus Better Auth's database-backed limit on sign-in/sign-up. Enough for a concept; a shared store (e.g. Redis) would make limits global.
- **Check-ins** (“I'll check in with you at week 10”) wait on Home and in the bell when that week comes, and can be added to his calendar; there are no push notifications.

## Deployment

Live at **https://thrivepal.vercel.app** — Vercel (Next.js 16, Node runtime), connected to this GitHub repo so every push to `main` redeploys. Keys are set as Vercel environment variables and read only in route handlers; a search of the build output finds no key material.
