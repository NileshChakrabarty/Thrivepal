<div align="center">

# thrivepal

### Before you quit or switch, ask.

**A companion for people on Man Matters treatments. When doubt hits, it tells you if what you're seeing is normal for your week — measured against your own first day, not your memory.**

[**Live demo → thrivepal.vercel.app**](https://thrivepal.vercel.app) · [**▶ Watch the video**](https://youtu.be/fda4XThPBmA) · [The idea](docs/product/idea.md) · [Product spec](docs/product/PRD.md) · [Design](docs/design/DESIGN.md)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white) ![Tests](https://img.shields.io/badge/tests-197%20unit%20·%2072%20e2e%20·%20157%20QA-1fa463) ![Deploy](https://img.shields.io/badge/deployed%20on-Vercel-000?logo=vercel)

<img src="docs/readme/welcome.png" alt="Thrivepal welcome page: Before you quit or switch, ask." width="900" />

<sub>A concept built for the Mosaic Fellowship by Nilesh Chakrabarty. Not an official Man Matters product. Not medical advice.</sub>

</div>

---

## ▶ Watch the 7-minute video

<a href="https://youtu.be/fda4XThPBmA"><img src="docs/readme/video.jpg" alt="Watch on YouTube: Why people quit before it works" width="900" /></a>

**Six interviews, three wrong guesses, one gap, and the app that fills it.** Jump to a part:

| | Part | What you'll see |
|---|---|---|
| 🔍 | [**The research** · 0:00](https://youtu.be/fda4XThPBmA?t=0) | The moment people quit, what six friends and two Reddit users said, and why my first three guesses (the price, the product, consistency) were wrong. |
| 📱 | [**The demo** · 3:52](https://youtu.be/fda4XThPBmA?t=232) | Kabir's week-5 shedding scare, Rohan's "nothing is changing", Arjun's "is it worth it?", setting up your own, asking by voice. |
| 💡 | [**Why it matters** · 6:30](https://youtu.be/fda4XThPBmA?t=390) | Why the gap between buying and seeing results matters to Man Matters, and how to try Thrivepal yourself. |

---

## Try it in 30 seconds — no sign-up

1. Open **[thrivepal.vercel.app](https://thrivepal.vercel.app)** and click **Just looking? See how it works**.
2. Pick **Kabir** → **Skip to the end** → **Look around Kabir's app**.
3. His worry is already typed: *"My hair fall has increased a lot. Should I switch?"* Click **See answer →**.
4. Use **Try another** in the yellow bar to meet the others, or **Exit** and **Create a free account** to try it with your own treatment.

| Example | Their worry | What Thrivepal says |
|---|---|---|
| Kabir, 21 · minoxidil · week 5 | "My hair fall has increased a lot. Should I switch?" | **This is normal for week 5.** Keep going — I'll check in at week 10. |
| Rohan, 24 · minoxidil · week 20 | "I've used it every day. Nothing is changing." | **This doesn't seem to be working. Talk to a doctor.** |
| Arjun, 22 · energy capsules · week 8 | "Is this even worth ₹1,000?" | **You've improved since you started.** |
| Dev, 23 · minoxidil · week 3 | "My bottle has turned yellow. Is it safe?" | **Your bottle is fine to use.** |

---

## The problem

Hair, beard and energy treatments take **four to six months** to show results. In conversations with Man Matters customers — friends and people on Reddit — the same pattern came up: **people quit in the first three months**, not because the product failed, but at a **moment of doubt**:

- *"More hair is falling. It's making it worse."* — early shedding is a known, temporary effect.
- *"Barely any change. Not worth ₹1,000 a month."* — visible change isn't expected yet.
- *"Someone on Reddit says another brand works better."* — often the same drug; switching restarts the clock.

They decide **alone, late at night, judging from memory**. And the people who genuinely aren't responding go unnoticed — they quietly cycle through brands instead of seeing a doctor.

## What Thrivepal does

```
 Set up once (≈30 s)            When you're worried               One straight answer
 ─────────────────────          ─────────────────────             ───────────────────────────
 your Man Matters product  →    talk, type, or tap a worry   →    ✅ This is normal for your week
 when you started               ("more hair fall",                ⏳ Too early to tell
 how it is, in your words        "is it worth it?")               🩺 Talk to a doctor
 one guided photo                                                 + your first day next to today
                                                                  + one next step
```

| | |
|---|---|
| <img src="docs/readme/answer-normal.png" alt="This is normal for week 5, with first day next to today" /> | <img src="docs/readme/answer-doctor.png" alt="This doesn't seem to be working. Talk to a doctor." /> |
| **The moment of doubt.** Week 5 is inside the usual shedding window, so it says so — and shows his first day next to today, same spot, same angle. | **The honest no.** Five months, every day, nothing changed. Instead of "keep going" forever, it routes him to a Man Matters doctor with notes ready. |
| <img src="docs/readme/safety.png" alt="Please get medical help now. Call 112." /> | <img src="docs/readme/tour.png" alt="Guided tour: Do this — Ask about any worry here" /> |
| **Safety first.** Serious symptoms skip everything and go straight to medical help (112; Tele-MANAS 14416). No AI in between. | **A first-time tour you understand at a glance.** Five steps, each saying *Do this* or *Look here*, with an arrow, a number and the rest of the screen blurred. |
| <img src="docs/readme/photo-review.jpg" alt="Check your photo: good light, sharp, starting photo" /> | <img src="docs/readme/my-photos.jpg" alt="My photos: compare starting photo with latest" /> |
| **Guided photos, reviewed before saving.** The right camera for the spot, live hints, a faint copy of your starting photo to line up with, and plain-words checks. | **My photos.** Drag or side-by-side comparison per spot, every photo on a timeline, when the next one is due, delete or re-pick the starting photo. |
| <img src="docs/readme/consent.png" alt="What may Thrivepal keep, and do for you?" /> | <img src="docs/readme/for-mosaic.png" alt="For Mosaic: what customers are telling us" /> |
| **Your choice.** One plain consent step: photos, voice, reminders and comparisons stay off until you turn them on. Change any of it later. | **For Mosaic.** Every worry and reason to stop becomes anonymous insight: when doubt hits, why people leave, who stayed, reorders that came back. *(demo data)* |

<p align="center">
  <img src="docs/readme/phone-home.png" alt="Home on a phone" width="260" />
  &nbsp;&nbsp;
  <img src="docs/readme/phone-answer.png" alt="Answer on a phone" width="260" />
</p>

---

## Principles

1. **Rules decide. AI listens and explains.** Whether something is normal, too early, or a doctor's job is decided by fixed rules written from each product's real timeline — never by a model. AI understands how people talk and words the answer; it can't change it.
2. **Your first day is the yardstick.** Every answer sets *Today* against what you said, recorded and photographed when you started.
3. **Honest when it isn't working.** Past the week a product can fairly be judged, "no change" routes to a doctor — not to "keep going" forever.
4. **Safety before everything.** Red flags are caught on the device, before any AI call.
5. **Private by default.** Nothing optional is kept without a yes. Photos are stripped of location data before they're saved. Leaving or deleting is always one tap away.
6. **Every answer leads somewhere real** — a Man Matters doctor, a blood test, the exact product page to reorder, a reminder in your own calendar — and only when it helps, never as an upsell.

---

## How the answer is decided

There are two kinds of question, with two kinds of answer:

- **Decisions** (*is this normal? should I stop? switch?*) → **rules R0–R12** in [`lib/answers/verdict.ts`](lib/answers/verdict.ts). First match wins; the rule id is recorded on every answer (`data-rule` in the page, for reviewers).
- **How-to questions** (*can I apply it after the gym? I missed a dose*) → answered **only from that product's guide** (`faq` in [`content/products/*.json`](content/products)). If the guide doesn't cover it: *"I won't guess"* and a doctor.

| Rule | When | Answer |
|---|---|---|
| R0 | A red flag (chest pain, fainting, breathing trouble, self-harm…) | Safety card only — 112 / Tele-MANAS |
| R1 / R2 | The bottle looks, smells or feels different | Don't use it / it's fine, with the batch and expiry read from a photo |
| R3 / R4 / R5 | More hair fall | Normal in the shedding window · a sudden spike → doctor · outside the window → check again |
| R6 / R7 / R8 | No change | Too early · past the fair week (photo or his own word) → doctor · photos show improvement → keep going |
| R9 | A side effect | Known and manageable (with tips) · or → doctor |
| R10 | "Is it worth the money?" | Measured against his own starting point |
| R11 | Something read online | The rumour, checked against the facts |
| R12 | Anything else | Keep going, check in later |

```mermaid
flowchart LR
  Q[His words · a chip · his voice] --> RF{Red flag?<br/>on the device}
  RF -- yes --> S[Safety card]
  RF -- no --> C[Understand the worry<br/>AI classify · keyword fallback]
  C --> P{Would a photo<br/>change the answer?}
  P -- yes --> PH[Guided photo<br/>compared with his starting photo]
  P -- no --> R
  PH --> R[Rules R0–R12<br/>week · product timeline · his report]
  R --> A[One answer + first day vs today + one next step]
```

## Photos, done properly

Every photo — taken or uploaded — goes through one pipeline ([`lib/photos/`](lib/photos), [`components/photos/`](components/photos)):

- **The right camera for the spot:** selfie for hairline, temples and beard; back camera with a 5-second timer for the crown.
- **Guidance, not gates:** light, steadiness and head angle are live hints with plain advice; the shutter always works.
- **Reviewed before saving:** *Check your photo* → **Use this photo** or **Retake**.
- **Cleaned:** turned upright, resized to ≤ 1600 px and re-saved, which **drops location, phone and time metadata**.
- **Honestly compared:** alignment with the starting photo is *measured* (face landmarks, or a framing print), never assumed. The comparison is labelled *a hint, not a diagnosis* and counts toward a decision only when the photos genuinely line up.

## Privacy, consent and security

- **Consent step** after sign-up: keeping your treatment and answers is required; photos, voice notes, reminders and member comparisons are opt-in and enforced in behaviour. Editable in *Settings & privacy*.
- **Your data, your control:** download everything as a file, delete everything, or delete the account (records and files, on the server and the device). [Privacy policy](https://thrivepal.vercel.app/privacy-policy).
- **Sessions:** signed out after 30 idle minutes (with a warning) and 12 hours at most; sign-out clears the device and every open tab.
- **Server checks:** every data route reads the user from the session and refuses cross-site writes; files are private and served only to their owner; security headers on every response.
- **Examples never leave the device** and need no account.

## For Mosaic and Man Matters

- **Retention it earns:** people stay because the answer is honest and timely, not because they're pushed.
- **Anonymous insight** (*For Mosaic* page): when people worry, why they stop, who stayed after more hair fall, batches reported, reorders.
- **Back to Man Matters:** reorders open the exact product page; doctors, the blood test, the hair test and support are linked where they're the natural next step — all tagged `utm_source=thrivepal`, never with personal data.

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js pages] --> RULES[Rules R0–R12]
    UI --> CV[MediaPipe: face landmarks<br/>hair segmentation]
    UI --> IDB[(IndexedDB<br/>offline cache)]
    IDB -- outbox --> SYNC
  end
  subgraph Vercel["Next.js on Vercel"]
    AUTH[Clerk · sign-in, Google]
    SYNC[/api/sync/]
    MEDIA[/api/media/]
    AI[/api/ai/* · /api/voice/*/]
  end
  AUTH -. user id .-> SYNC
  SYNC --> PG[(Neon Postgres)]
  MEDIA --> BLOB[(Vercel Blob · private)]
  AI --> LLM[Gemini · Groq · OpenRouter<br/>fallback chain, several keys each]
  AI --> STT[Groq Whisper · Sarvam]
```

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Accounts | Clerk (Google, or email + password with an emailed code); our Postgres keyed by the Clerk user id |
| Data | Neon Postgres + Drizzle ORM; Dexie (IndexedDB) offline cache with an outbox sync |
| Files | Vercel Blob (private), served only after an owner check |
| AI | A fallback chain over free tiers (Gemini Flash-Lite, Groq Qwen / GPT-OSS, OpenRouter), JSON-schema outputs re-validated with Zod; several keys per provider with automatic hand-over |
| Voice | Groq Whisper speech-to-text (Sarvam backup); Sarvam read-aloud |
| Vision | MediaPipe Tasks Vision in the browser |
| Tests | Vitest, Playwright, axe-core |

With any AI key missing, the app still works end to end: rules with template wording, the browser's own speech recognition, and typing.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in what you have — examples work with nothing
npm run db:migrate           # with DATABASE_URL set
npm run dev                  # http://localhost:3000
```

| Variable (server only) | What it's for |
|---|---|
| `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` | Data and files |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Accounts (provisioned by the Clerk integration) |
| `GROQ_API_KEY` | Answer wording and speech-to-text |
| `GOOGLE_AI_API_KEY` | Photo reading and comparison |
| `OPENROUTER_API_KEY` | Last-resort backup |
| `SARVAM_API_KEY` | Read-aloud voice, speech-to-text backup |

Each AI variable accepts **several keys, comma-separated**; a rate-limited or out-of-credit key hands over to the next. Check them anytime — it never prints a key:

```bash
node scripts/check-keys.mjs                 # the live site
node scripts/check-keys.mjs http://localhost:3000
```

## Tests and quality gates

```bash
npm test                      # 197 unit tests: rules, classifier, guide answers, photos, keys, transcripts, time/supply…
npm run test:e2e              # 72 Playwright tests on a fresh production build
./scripts/ship-check.sh       # types + copy rules + unit + e2e — nothing is pushed unless all green
```

Beyond the gate: a full QA suite (`tests/qa`, 157 checks on Chrome, Chromium, Safari and mobile), plus live-site tools in `tests/qa/tools/` — account round-trip, behaviours, a measured tour check, a phone photo-flow check, accessibility (WCAG 2.2 AA), layout stability, and AI answers for every product.

## Project structure

```
app/            Pages (App Router) and api/ — ai, voice, sync, media, account, auth, status
components/     layout · screens · home (incl. the guided tour) · answer · photos · products · account · story · ui
lib/            answers (rules, wording, classify) · photos (processing, views, manage) · data · sync · auth
                · server (auth, db, AI chain, keys) · cv (MediaPipe) · voice · calendar · utils
content/        Product guides, the Man Matters catalogue (50 products), example people, stories
tests/          unit · e2e · qa (+ tools for live checks)
scripts/        ship-check · check-keys · copy rules · screenshots
docs/           Idea, PRD, design, story plans, QA report, screenshots
```

## Honest limitations

- **Clinical content is a careful draft, not yet reviewed by a doctor.** Every guide is marked `to_verify`.
- **Photo comparison is a hint, not a diagnosis**, and isn't validated against dermatologist assessment.
- **The For Mosaic numbers are demo data**, clearly labelled as such; real numbers would come from real members.
- **Free AI tiers** have daily limits and may use inputs to improve models — fine for a concept, not for real customer photos.
- **Health data for energy products is simulated** (web apps can't read Health Connect or HealthKit).
- **No ordering inside Thrivepal:** "Reorder" opens the real product page on manmatters.com.
- **Sign-in runs on Clerk's development instance** (it shows a small "Development mode" badge). Moving to production needs a custom domain.

## Credits

Designed and built by **Nilesh Chakrabarty** for the **Mosaic Fellowship**, with [Claude Code](https://claude.com/claude-code). Product photos are Man Matters' own, used only to identify the products. Illustrations are original.

<div align="center"><sub>Made with ♥ — <b>Rules decide. AI listens and explains.</b></sub></div>
