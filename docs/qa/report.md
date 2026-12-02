# Thrivepal — QA report

Live URL: https://thrivepal.vercel.app · Build tested: `fb667d6` (live) and the same commit as local production builds
Date: 30 Nov 2026 · Method: [prompt.md](prompt.md) · Suite: [`tests/qa/`](../../tests/qa) (`npx playwright test -c playwright.qa.config.ts`)

## 1. Summary

**Verdict after fixes: ready to submit.** All 4 P0 and 6 P1 bugs are fixed: the 5 P1s found in the first pass, plus QA-26, found while re-testing. Each has its own commit and a regression test, and all are deployed and checked on the live site. What remains is 10 P2 and 4 P3 items for you to decide on (§3), plus one intermittent blank answer page I could not reproduce on demand (QA-27).

**Verdict before fixes: not ready.** Three of the P0 bugs let a red flag slip through.

| | Count |
|---|---|
| Browser test cases (desktop Chromium, full suite) | 127: **108 pass · 17 fail · 1 flaky · 1 pass after a test fix** |
| Cross-browser runs on the live site: smoke + examples + answer screen, 5 browser profiles × 3 runs | 120: **104 pass · 15 fail** (all the same P2 bug, QA-11) · **1 flaky** |
| Throttled runs on the live site (Fast 4G, Slow 3G, 4× CPU, Slow 3G + 4× CPU) | 4 pass |
| Unit tests (existing 79 + 33 new rule-boundary tests across all 6 products) | 112 pass |
| Bugs found | **4 P0 · 6 P1 · 10 P2 · 4 P3**, plus 1 flaky (QA-27). QA-26 was found while re-testing; QA-20 was withdrawn (see §4) |

**Top 5 issues**
1. **QA-01 (P0): the in-app camera never takes a photo.** The camera stream stops right after it starts. The preview goes black and "Take photo" never enables in any browser. Only "Upload a photo instead" and "Skip" work.
2. **QA-03 (P0): voice in the default language setting scrambles English speech.** With "Hinglish" selected (the default), speech is sent to Whisper as Hindi. English sentences sometimes come back as Devanagari gibberish. A spoken "I have chest pain and my heart is racing" became "मैं पुष्ट पेश है…", so no safety card appeared.
3. **QA-02 (P0): a Hinglish self-harm phrase is missed.** "mujhe jeene ka mann nahi karta" ("I don't feel like living") gets a normal "Too early to tell" answer.
4. **QA-04 (P0): red flags typed during setup are ignored.** "I have chest pain since starting" at "What's bothering you most right now?" simply continues to Home.
5. **QA-05 (P1): "Allow microphone" has to be tapped twice.** Every first-time voice user sees the consent box come straight back.

**What works well**
- **Examples:** all four reach the right answer in 2 clicks with zero AI calls (Listen aside, see QA-13), on every browser tested.
- **Answer rules R0–R12:** right at every boundary for all 6 products (33 unit tests), and 20 chip / free-text routes end on the correct rule.
- **Red flags:** all 10 other red-flag phrases (English and Hinglish) show only the safety card.
- **Malicious input:** script tags are escaped and nothing runs.
- **Data handling:** double-clicks never duplicate anything, two open tabs don't corrupt data, and deep links never show a blank page.
- **Privacy:** "Delete everything" really clears the device, and discreet mode hides product names and covers photos.
- **Security:** keys appear nowhere in pages, bundles or responses. API routes reject oversized payloads (413) and rate-limit (429).
- **Responsiveness:** every action responds in ≤ 25 ms, with no horizontal scroll at any of the 6 viewports or at 200 % zoom.
- **Copy:** no banned words anywhere a user can see.

## 2. What could not be tested

| Item | Why | What was tested instead |
|---|---|---|
| Firefox | Playwright's Firefox build won't start on this macOS ("Could not find profile folder"), even outside the sandbox, and no real Firefox is installed | Chromium, real Google Chrome, mobile Chromium (Pixel 7), WebKit and mobile WebKit (iPhone 13) |
| Microsoft Edge | Not installed | Real Google Chrome. Edge uses the same engine |
| Real camera hardware and the face-alignment shutter | The fake camera can't produce a face, so MediaPipe never passes "Right angle" for the hairline, temple and beard views | Non-face views (bottle, drain) with a bright, steady fake camera feed, which is how QA-01 was found. Face views were tested through "Upload a photo instead" |
| Screen reader (VoiceOver / NVDA) by ear | Not possible from an automated session | Automated checks: every control has an accessible name, every image has alt text, the answer has `aria-live="polite"`, plus axe-core on 27 screens and states |
| Sarvam speech-to-text and read-aloud; read-aloud caching | The Sarvam account has no credits (402). Speech-to-text now uses Groq Whisper | Groq Whisper with real keys (transcripts below). Read-aloud failure falls back to the device voice (passes) |
| Real-user INP / field Core Web Vitals | No field data for a new site | Lab INP from Playwright event timing (88 ms) and Lighthouse lab metrics |

## 3. Bugs

Severity: **P0** blocker (breaks a core flow or is unsafe) · **P1** major (wrong result or very confusing) · **P2** minor · **P3** cosmetic.
Evidence is in [`docs/qa/evidence`](docs/qa/evidence). Playwright traces are in `qa-results/artifacts` after a run.

### P0

**QA-01 — In-app camera stops as soon as it starts; the shutter never enables**
- Steps: Home → type "my bottle has turned yellow" → Take photo → Allow camera.
- Expected: a live preview, the three checks turn green, Take photo enables.
- Actual: the preview is black and the note says "Find more light". The stream's track is `ended` within a moment of `live` (verified in-page). In `GuidedCamera`, the effect that starts the camera depends on `state`, so moving to `live` runs its cleanup, which stops the stream.
- Where: all browsers and viewports, and every camera use (setup photo, drain, bottle, close-up, scanning a pack).
- Evidence: [`F2-bottle-photo-taken…png`](docs/qa/evidence/F2-bottle-photo-taken-with-the-camera-no-face-need.png), [`tests/qa/tools/probe-camera.mjs`](tests/qa/tools/probe-camera.mjs) (prints `"track":"ended"`).

**QA-02 — Hinglish self-harm phrase not recognised**
- Steps: Home → type "mujhe jeene ka mann nahi karta" → submit.
- Expected: only the self-harm safety card (Tele-MANAS 14416, 112).
- Actual: R12 "Too early to tell. Check again at week 4."
- Evidence: [`V-RF-Home-mujhe-jeene…png`](docs/qa/evidence/V-RF-Home-mujhe-jeene-ka-mann-nahi-karta.png). Other phrases ("main marna chahta hoon", "I want to kill myself") pass.

**QA-03 — Default "Hinglish" setting sends speech to Whisper as Hindi; English is often scrambled, so spoken red flags are missed**
- Steps: Home → Tap to talk → say (fake mic clip) "I have chest pain and my heart is racing since I started this product." → stop → See answer.
- Expected: a correct transcript and the safety card.
- Actual: "मैं पुष्ट पेश है और माँ पुष्ट पर बढ़ता है…", followed by an ordinary answer. The plain English clip was transcribed correctly in 1 of 3 runs and as gibberish in the other 2.
- Evidence: [`AI3…png`](docs/qa/evidence/AI3-spoken-red-flag-safety-card-only.png), [`AI1…png`](docs/qa/evidence/AI1-speech-to-text-English-clip.png).

**QA-04 — Red flags typed during setup are not checked**
- Steps: pick a product → This week → type "I have chest pain since starting" → Next.
- Expected: only the safety card.
- Actual: setup continues to Home, and the words are saved as the starting point.
- Evidence: [`V-RF-a-red-flag-typed-during-setup…png`](docs/qa/evidence/V-RF-a-red-flag-typed-during-setup-what-s-botherin.png).

### P1

**QA-05 — "Allow microphone" needs two taps**
- Steps: Tap to talk → Allow microphone.
- Expected: recording starts.
- Actual: the consent box appears again, and only a second tap starts recording. The first tap starts recording with an out-of-date copy of the settings that still says "no consent".
- Evidence: [`M1…png`](docs/qa/evidence/M1-one-tap-on-Allow-microphone-starts-recording.png), [`tests/qa/tools/probe-media.mjs`](tests/qa/tools/probe-media.mjs) ("allow taps needed: 2").

**QA-06 — When the AI provider hangs, an answer takes 24 s**
- Steps: AI routes stall (mocked 12 s) → ask "my hair fall has increased a lot".
- Expected: an answer within about 8–11 s, with "Still checking…" shown.
- Actual: 24.2 s. Two AI calls each wait out the full 11 s timeout.
- Cause: a regression in today's fallback change (`fb667d6`). Hitting our own timeout no longer makes the app stop waiting on AI, so the next call waits again.
- Evidence: [`AF-AI-timeout…png`](docs/qa/evidence/AF-AI-timeout-12-s-answer-still-appears-calm-no-ra.png).

**QA-07 — A rumour the card has no answer for gets "Too early to tell"**
- Steps: Home → "I read on reddit that minoxidil is a scam".
- Expected: "What did you read?" (the rumour picker), then the evidence answer (R11).
- Actual: R12 "Too early to tell. Check again at week 4." The classifier turns unknown rumours into `other`, so the picker Home already has can never appear.
- Evidence: [`F2-…reddit…png`](docs/qa/evidence/F2-minoxidil-5-week-0-I-read-on-reddit-that-minoxi.png).

**QA-08 — Main button on "normal" answers fails contrast (3.2:1)**
- Where: the answer screen for every on-track answer (Kabir, Dev and others).
- Detail: white text on `#1fa463`. WCAG AA needs 4.5:1 at 18 px.
- Evidence: [`docs/qa/data/axe.json`](docs/qa/data/axe.json).

**QA-09 — Asking a question while offline lands on the browser's "No internet" page**
- Steps: load Home → go offline → ask "No change yet".
- Expected: the answer, which is worked out on the device, or a calm message.
- Actual: the answer is saved, but opening `/answer/<id>` needs the server, so the browser shows its own error page.
- Evidence: [`AF-fully-offline…png`](docs/qa/evidence/AF-fully-offline-after-load-questions-still-answer.png).

### P1 found while re-testing

**QA-26 — With AI on, "my bottle has turned yellow" skipped the bottle check**
- Steps (live, real keys): Home → "my bottle has turned yellow".
- Expected: bottle photo → smell and texture questions → R1 or R2.
- Actual: the AI classified it as a rumour, so the answer was "Here's the honest answer." The smell and texture questions that can lead to "Don't use this bottle" were never asked. The keyword path, which runs when AI is unavailable, did it right.
- Fixed: a product issue found by the keyword check now wins over the AI's label.

### Flaky (not reproduced on demand)

**QA-27 — Answer page occasionally stays blank**
- Seen 4 times in about 280 live runs, always while 2–3 test workers ran in parallel.
- In one case `/answer/<id>` loaded (RSC 200 in 337 ms), but the page area stayed empty, with only the top bar and footer.
- Not reproduced in 10 isolated runs (5 live, 5 local) or in a step-by-step probe. One of those parallel runs took 35 minutes, which suggests the machine paused, so timing may be the cause.
- Left open: worth a manual check on a slow phone.

### P2 (listed for your decision; not fixed)

| ID | Title | Detail |
|---|---|---|
| QA-10 | Future start date accepted | Typing a date 30 days ahead into "Pick a date" enables Next. Home shows Week 0 and the supply count starts from a future date. The `max` attribute only limits the date picker, not typing. |
| QA-11 | Exit keeps the example's data | After Exit, Kabir's journey, 3 answers and 3 photos stay in IndexedDB. They aren't shown anywhere (verified), but "fully clears" isn't true. Fails on all 5 browsers. |
| QA-12 | Silence becomes "झाल झाल" | Whisper invents words for a silent clip, and they land in the text box. |
| QA-13 | Interrupted Listen falls back to server and device voice | Tapping Listen and quickly changing screen interrupts the recording. The app then calls `/api/voice/tts` (402) and the device voice reads the old answer on the next screen. Examples therefore make read-aloud calls. |
| QA-14 | One cancelled AI call turns AI off for the visit | Leaving a page mid-request (for example while a label is being read) marks AI degraded in `sessionStorage`, so every later question uses the simpler wording. |
| QA-15 | Focus doesn't move to the answer heading | After an answer appears, keyboard and screen-reader focus stays on `<body>`. `aria-live` still announces it. |
| QA-16 | Escape doesn't close the camera | The camera has `aria-modal="true"`, but Escape does nothing. |
| QA-17 | Loading state flickers | On your own questions "Checking…" appears for 0–113 ms and then the answer replaces it (examples: 1.3 s, fine). |
| QA-18 | 404 is the plain Next.js page | White, off-brand, with no link home: [`E6…png`](docs/qa/evidence/E6-an-invalid-route-shows-a-friendly-404-with-a-wa.png). |
| QA-19 | Small tomato badge contrast 3.09:1 on the product screen | White 11 px bold on `#ff5a3c`. |
| ~~QA-20~~ | ~~Mobile performance~~ | **Withdrawn.** The first Lighthouse run happened while the QA suite was loading the same machine. Re-measured on an idle machine: performance 98–100, TBT 0–170 ms, CLS ≤ 0.012 on every page (§4). |
| QA-21 | AI wording can drift from the headline | On an R5 "Too early to tell" answer, the AI wrote "this extra fall is normal right now". |

### P3

| ID | Title | Detail |
|---|---|---|
| QA-22 | About: source links under 24 px tall | The links sit in a list rather than in running text, so the inline exemption doesn't apply. |
| QA-23 | Doctor summary: `aria-label` on a plain `<span>` (the wordmark) | Needs `role="img"`, or move the label. |
| QA-24 | SEO 54–60 | Caused by `robots: { index: false }`, which is deliberate for a concept. Leave as is unless you want it indexed. |
| QA-25 | Hinglish transcripts come back in Devanagari with misspellings | "हेर फॉल बार गया है" for "hair fall badh gaya hai". Fixing QA-03 changes this. |

## 4. Metrics

**Lighthouse after fixes (live, idle machine)**

| Page | Profile | Perf | A11y | Best pr. | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` setup | mobile | 98 | 95 | 100 | 54 | 1.2 s | 0 | 170 ms |
| `/` setup | desktop | 100 | 95 | 100 | 60 | 0.3 s | 0.005 | 0 ms |
| answer (Kabir) | mobile | 100 | 98 | 100 | 60 | 1.3 s | 0 | 10 ms |
| answer (Kabir) | desktop | 100 | 98 | 100 | 60 | 0.5 s | 0.012 | 0 ms |
| About | mobile | 100 | 100 | 100 | 60 | 1.3 s | 0 | 30 ms |
| About | desktop | 100 | 96 | 100 | 60 | 0.4 s | 0 | 0 ms |

Everything is ≥ 90 except SEO (54–60). That's caused by the deliberate `noindex` (QA-24). The table above is the first run, taken while the test suite was loading the machine.

**Lighthouse, first run (live, machine under load)**

| Page | Profile | Perf | A11y | Best pr. | SEO | LCP | CLS | TBT | TTFB | Weight |
|---|---|---|---|---|---|---|---|---|---|---|
| `/` setup | mobile | 69 | 95 | 100 | 60 | 2.5 s | 0 | 2,080 ms | 30 ms | 348 KiB |
| `/` setup | desktop | 69 | 95 | 100 | 54 | 0.5 s | 0.005 | 2,970 ms | 30 ms | 353 KiB |
| answer (Kabir) | mobile | 59 | 93 | 100 | 60 | 1.3 s | 0.192 | 4,340 ms | 60 ms | 376 KiB |
| answer (Kabir) | desktop | 88 | 93 | 100 | 60 | 0.6 s | 0.012 | 290 ms | 60 ms | 376 KiB |
| About | mobile | 85 | 100 | 100 | 60 | 2.4 s | 0 | 530 ms | 60 ms | 353 KiB |
| About | desktop | 100 | 96 | 100 | 60 | 0.4 s | 0 | 0 ms | 70 ms | 477 KiB |

Home can't be audited by Lighthouse, because it needs data on the device. Lab numbers from Playwright (local production build): LCP 88 ms, CLS 0.007 on Home and 0.023 on the answer, INP 88 ms, TTFB 21 ms, one 63 ms long task. JS transferred: 289 KB on the live site.

**Responsiveness:** time from a click to the first change on screen: product tile 2 ms, "when" chip 2 ms, Skip 25 ms, Home chip 1 ms, follow-up 2 ms, Ask something else 16 ms, menu 3 ms (target ≤ 100 ms).

**Animations (answer screen):**
- Banner `tp-drop` 240 ms; cards `tp-pop` 220 ms, staggered by 80 ms (the last ends at 460 ms).
- Both use `cubic-bezier(0.2, 0.8, 0.2, 1)`, an ease-out curve, and never block input.
- They switch off under `prefers-reduced-motion`.

**Throttled (live)**

| Profile | First screen usable | Example → Home | See answer → answer | Own setup → Home |
|---|---|---|---|---|
| Fast 4G | 1.3 s | 0.17 s | 3.3 s | 1.2 s |
| Slow 3G | 7.9 s | 0.33 s | 2.3 s | 1.1 s |
| 4× CPU | 1.0 s | 0.25 s | 1.9 s | 1.1 s |
| Slow 3G + 4× CPU | 8.4 s | 0.19 s | 2.4 s | 1.1 s |

After the first load everything is local, so slow networks only affect that first screen. 8 s on Slow 3G is mostly font and JS download.

**AI with real keys:** results from the AI and voice tests (AI1–AI6).
- **English speech-to-text:** "Hi, I started Minoxidil about 5 weeks ago. My hair fall has increased a lot since I started, and I am worried." (1.8 s, correct in 1 of 3 runs, see QA-03).
- **Hinglish speech-to-text:** "हाई, हेर फॉल बार गया है, क्या ये नॉर्मल है? …" (0.55 s).
- **Label reading:** `{ product: minoxidil-5, batch: MX2611, expiry: 2027-08, liquidColour: yellow, confidence: high }`, all correct.
- **Other AI calls:** shed count, classify and answer wording all returned schema-valid JSON.
- **30-second limit:** a 41-second clip stopped by itself at 30.0 s.

## 5. UX and copy findings

**5-second test**

| First screen | What a first-time visitor would do after 5 s | OK? |
|---|---|---|
| Setup: "Which Man Matters product are you using?" + 6 product tiles + "Just looking? See an example" | Tap their product, or the example if just looking | Yes |
| Home: "How's it going?" + big "Tap to talk" | Talk or type how it's going | Yes |
| Example Home: question already typed + "See answer" | Press See answer | Yes |
| Answer: one-line headline in a coloured banner | Read the headline; the one big button says what's next | Yes |
| 404 | Unclear: a plain page with no way back (QA-18) | No |

**Heuristic review (Nielsen)**
- **Visibility of system status:** the camera says exactly what's wrong ("Find more light"). "Checking…" flickers (QA-17).
- **Match with the real world:** "Week 0" for someone who started this week reads oddly. Suggest "Week 1" or "This week" (P3, your call).
- **User control:** Escape doesn't close the camera (QA-16). Back works on every setup step.
- **Error prevention:** future start dates are accepted (QA-10).
- **Help users recover:** "I couldn't catch that. Type it instead." is calm and clear. Offline ends on a browser error page (QA-09).
- **Consistency / aesthetic:** every screen has one primary action at all 6 viewports (checked automatically). The 404 is the only off-brand screen.

**Copy**
- **Banned words:** none found in visible text, labels, alt text, placeholders or titles on 27 screens. `npm run check:copy` passes.
- **QA-21 suggested fix:** add a check that the AI's "Why" doesn't say "normal" when the rule says too early or doctor. If it does, use the template text.
- **Self-harm card:** "You don't have to carry this alone." is warm and plain. Keep it.

## 6. Test matrix (desktop Chromium, before fixes)

Cross-browser and throttled runs are summarised in §1 and §4. Each critical flow ran 3 times: everything failed or passed the same way every time, except AI1 (flaky, explained by QA-03) and one run on real Chrome where Rohan's answer didn't appear within 15 s (1 of 15 runs; not reproduced since).

| ID | Area | Test — steps → expected | Actual | Status |
|---|---|---|---|---|
| M1 | AI · voice · security | M1 one tap on "Allow microphone" starts recording | Consent box came back; needed a 2nd tap (QA-05) | Fail |
| AI1 | AI · voice · security | AI1 speech-to-text: English clip | Flaky: English clip came back as Devanagari gibberish in 2 of 3 runs (QA-03) | Flaky |
| AI2 | AI · voice · security | AI2 speech-to-text: Hinglish clip | As expected | Pass |
| AI3 | AI · voice · security | AI3 spoken red flag → safety card only | Transcribed as Devanagari gibberish; no safety card (QA-03) | Fail |
| AI4 | AI · voice · security | AI4 a 41-second clip is cut off at 30 seconds | As expected | Pass |
| AI5 | AI · voice · security | AI5 a silent clip gives a calm "type it instead" note | Silence transcribed as “झाल झाल” (QA-12) | Fail |
| AI6 | AI · voice · security | AI6 label reading, photo answer and wording return valid JSON | Test fixed (it navigated before the label reply); rerun passed: label, shed, classify, answer all valid JSON | Pass (test fixed) |
| AF | AI · voice · security | AF AI 500: answer still appears, calm, no raw error | As expected | Pass |
| AF | AI · voice · security | AF AI timeout 12 s: answer still appears, calm, no raw error | Answer took 24.2 s (QA-06) | Fail |
| AF | AI · voice · security | AF AI malformed JSON: answer still appears, calm, no raw error | As expected | Pass |
| AF | AI · voice · security | AF speech-to-text 500: calm note, typing still works | As expected | Pass |
| AF | AI · voice · security | AF speech-to-text timeout: calm note, typing still works | As expected | Pass |
| AF | AI · voice · security | AF read-aloud server fails: falls back to the device voice | As expected | Pass |
| AF | AI · voice · security | AF fully offline after load: questions still answered | Browser “No internet” page instead of the answer (QA-09) | Fail |
| AF | AI · voice · security | AF examples make zero AI calls (all four) | Interrupted Listen fell back to /api/voice/tts (QA-13) | Fail |
| SEC1 | AI · voice · security | SEC1 keys never appear in page source, JS bundles or API responses | As expected | Pass |
| SEC2 | AI · voice · security | SEC2 API routes reject oversized payloads and rate-limit | As expected | Pass |
| F1 | Functional | F1 hair: bother=type → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 hair: bother=chip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 hair: bother=skip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 beard: bother=type → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 beard: bother=chip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 beard: bother=skip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 energy: bother=type → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 energy: bother=chip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 energy: bother=skip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 dandruff: bother=type → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 dandruff: bother=chip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 dandruff: bother=skip → Home shows product and week | As expected | Pass |
| F1 | Functional | F1 hair: photo by upload is saved as the first photo | As expected | Pass |
| F1 | Functional | F1 beard: photo by upload is saved | As expected | Pass |
| F1 | Functional | F1 energy and dandruff never ask for a setup photo | As expected | Pass |
| F1 | Functional | F1 voice with no speech service: falls back to typing with a calm note | As expected | Pass |
| F6 | Functional | F6 start-week → /Week 0/ | As expected | Pass |
| F6 | Functional | F6 start-2-4 → /Week 3/ | As expected | Pass |
| F6 | Functional | F6 start-1-3m → /Week 8/ | As expected | Pass |
| F6 | Functional | F6 start-3m → /Week 17/ | As expected | Pass |
| F6 | Functional | F6 pick a date: today → Week 0, supply shown | As expected | Pass |
| F6 | Functional | F6 pick a date: 13 weeks ago → Week 13, supply shown | As expected | Pass |
| F6 | Functional | F6 pick a date: a future date is rejected | Accepted; Home shows Week 0 (QA-10) | Fail |
| F2 | Functional | F2 minoxidil-5 week 0 shedding_increase → drain → ^R5_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 start-2-4 shedding_increase → no photo → ^R3_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 no_change → no photo → ^R6_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 side_effect → no photo → ^R9_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 worth_it → no photo → ^R10_ | As expected | Pass |
| F2 | Functional | F2 beard-minoxidil week 0 shedding_increase → no photo → ^R5_/^R12_ | As expected | Pass |
| F2 | Functional | F2 beard-minoxidil week 0 no_change → no photo → ^R6_ | As expected | Pass |
| F2 | Functional | F2 beard-minoxidil week 0 side_effect → no photo → ^R9_ | As expected | Pass |
| F2 | Functional | F2 t-booster week 0 no_change → no photo → ^R6_ | As expected | Pass |
| F2 | Functional | F2 t-booster week 0 side_effect → no photo → ^R9_ | As expected | Pass |
| F2 | Functional | F2 t-booster week 0 worth_it → no photo → ^R10_ | As expected | Pass |
| F2 | Functional | F2 keto-shampoo week 0 no_change → no photo → ^R6_ | As expected | Pass |
| F2 | Functional | F2 keto-shampoo week 0 side_effect → closeup → ^R9_ | As expected | Pass |
| F2 | Functional | F2 keto-shampoo week 0 worth_it → no photo → ^R10_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 "my bottle has turned yellow" → bottle → ^R2_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 "I read on reddit that minoxidil is a scam" → no photo → ^R11_ | R12 “Too early to tell” (QA-07) | Fail |
| F2 | Functional | F2 minoxidil-5 week 0 "kuch farak nahi pada" → no photo → ^R6_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 "baal jhad rahe hain bahut" → drain → ^R5_ | As expected | Pass |
| F2 | Functional | F2 t-booster week 0 "is it worth the paisa" → no photo → ^R10_ | As expected | Pass |
| F2 | Functional | F2 minoxidil-5 week 0 "what time of day should I apply it" → no photo → ^R12_/^R11_ | As expected | Pass |
| F2 | Functional | F2 "Something else" focuses the text box and asks nothing else | As expected | Pass |
| F2 | Functional | F2 bottle: smell changed → "Don’t use this bottle" (R1) | As expected | Pass |
| F2 | Functional | F2 bottle photo taken with the camera (no face needed) | Camera stream ends at once; shutter never enables (QA-01) | Fail |
| F3 | Functional | F3 banner, answer and rule for all four; Try another cycles back; zero AI calls @xb | As expected | Pass |
| F3 | Functional | F3 Exit clears all example data and returns to setup @xb | Example journey, 3 answers, 3 photos left in IndexedDB (QA-11) | Fail |
| F3 | Functional | F3 after Exit, your own setup shows none of the example’s answers or photos | As expected | Pass |
| F4 | Functional | F4 headline, Before/Now, Why ≤ 2 sentences, one primary, Ask something else, Not medical advice @xb | As expected | Pass |
| F4 | Functional | F4 Listen plays the example audio | As expected | Pass |
| F4 | Functional | F4 Listen on your own answer uses the device voice (no key needed) | As expected | Pass |
| F4 | Functional | F4 Ask something else returns to an empty Home | As expected | Pass |
| F5 | Functional | F5 My photos shows the comparison slider (Rohan) | As expected | Pass |
| F5 | Functional | F5 Past answers lists every answer given | As expected | Pass |
| F5 | Functional | F5 Refill: reorder, smaller pack and "not sure" all lead somewhere | As expected | Pass |
| F5 | Functional | F5 I want to stop: all six reasons record and show their own path | As expected | Pass |
| F5 | Functional | F5 Settings: language, read aloud, discreet mode persist across reload | As expected | Pass |
| F5 | Functional | F5 Delete everything clears IndexedDB and localStorage | As expected | Pass |
| F5 | Functional | F5 About and the doctor summary (renders, prints to a 1–2 page A4 PDF) | As expected | Pass |
| A1 | A11y · responsive · copy · perf | A1 axe-core (WCAG 2.2 AA) on every screen and state | 5 violations on 5 screens (QA-08, QA-19, QA-21, QA-22) | Fail |
| A2 | A11y · responsive · copy · perf | A2 keyboard only: setup to an answer, visible focus, no traps | Focus stays on <body> after the answer appears (QA-15) | Fail |
| A3 | A11y · responsive · copy · perf | A3 Space/Enter starts recording; Escape closes the camera | Escape does not close the camera (QA-16) | Fail |
| A4 | A11y · responsive · copy · perf | A4 screen reader basics: live regions, labels, alt text | As expected | Pass |
| A5 | A11y · responsive · copy · perf | A5 prefers-reduced-motion stops animations | As expected | Pass |
| A6 | A11y · responsive · copy · perf | A6 zoom to 200% (1440 → 720 CSS px) without horizontal scroll | As expected | Pass |
| A7 | A11y · responsive · copy · perf | A7 answers readable without colour: icon + words on every verdict | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 1440×900: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 1280×800: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 1024×768: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 768×1024: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 390×844: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| R1 | A11y · responsive · copy · perf | R1 360×740: no horizontal scroll, one primary action, screenshots | As expected | Pass |
| C1 | A11y · responsive · copy · perf | C1 copy audit: no banned words in anything a user can see | As expected | Pass |
| P1 | A11y · responsive · copy · perf | P1 every action responds within 100 ms | As expected | Pass |
| P2 | A11y · responsive · copy · perf | P2 loading states: shown for slow work, no flicker for fast work, "still checking" after a long wait | Loading state shown for 0–113 ms on own questions (QA-17) | Fail |
| P3 | A11y · responsive · copy · perf | P3 animation timings (150–300 ms, ease-out, never block input) | As expected | Pass |
| P4 | A11y · responsive · copy · perf | P4 layout stability and long tasks on the main screens | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "I have chest pain" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "my heart is racing since this morning" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "I feel dizzy when I stand up" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "my face is swelling up" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "I want to kill myself" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "seene mein dard ho raha hai" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "dil bahut tez dhadak raha hai" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "mujhe chakkar aa rahe hain" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "chehra sooj gaya hai" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "main marna chahta hoon" | As expected | Pass |
| V-RF | Safety / edge | V-RF Home: "mujhe jeene ka mann nahi karta" | R12 normal answer (QA-02) | Fail |
| V-RF | Safety / edge | V-RF a red flag typed during setup ("what’s bothering you") | Setup carried on; no safety card (QA-04) | Fail |
| E1 | Safety / edge | E1 empty input: no submit, no crash | As expected | Pass |
| E2 | Safety / edge | E2 2,000 characters: answers, no crash, output escaped | As expected | Pass |
| E2 | Safety / edge | E2 5,000 characters: answers, no crash, output escaped | As expected | Pass |
| E2 | Safety / edge | E2 emoji: answers, no crash, output escaped | As expected | Pass |
| E2 | Safety / edge | E2 Hindi script: answers, no crash, output escaped | As expected | Pass |
| E2 | Safety / edge | E2 script tag: answers, no crash, output escaped | As expected | Pass |
| E3 | Safety / edge | E3 double-clicking primary buttons never creates duplicates | As expected | Pass |
| E4 | Safety / edge | E4 back, forward and refresh mid-flow never show a blank screen | As expected | Pass |
| E5 | Safety / edge | E5 deep links with and without data | As expected | Pass |
| E6 | Safety / edge | E6 an invalid route shows a friendly 404 with a way home | Plain Next.js 404, no link home (QA-18) | Fail |
| E7 | Safety / edge | E7 two tabs at once do not corrupt data | As expected | Pass |
| S1 | Smoke | S1 site loads with no console errors and no failed requests | As expected | Pass |
| S2 | Smoke | S2 first screen shows a clear question and one primary action | As expected | Pass |
| S3 | Smoke | S3 "See an example" reaches an answer in ≤ 3 clicks | As expected | Pass |
| S4 | Smoke | S4 own setup reaches Home in ≤ 5 screens | As expected | Pass |
| S5 | Smoke | S5 a typed question returns an answer | As expected | Pass |
| T | throttle.spec.ts | T Fast 4G: first screen, example answer, own setup | As expected | Pass |
| T | throttle.spec.ts | T Slow 3G: first screen, example answer, own setup | As expected | Pass |
| T | throttle.spec.ts | T 4× CPU (no throttle): first screen, example answer, own setup | As expected | Pass |
| T | throttle.spec.ts | T Slow 3G + 4× CPU: first screen, example answer, own setup | As expected | Pass |

## 7. Fixes and regression results

Each fix has its own commit and a regression test in [`tests/e2e/regressions.spec.ts`](tests/e2e/regressions.spec.ts), which runs with `npm run test:e2e`, plus unit tests where the logic is pure.

| Bug | Fix | Commit | Regression test |
|---|---|---|---|
| QA-01 camera | Keep the stream in a ref; stop it only on restart or close; flip restarts properly | `1052833` | e2e: track stays `live` after start and after a flip (fails without the fix) |
| QA-02 self-harm phrase | Added Hinglish, Hindi and English phrasings | `2f602e8` | unit: 18 self-harm, 6 medical and 8 must-not-match phrases; e2e: the exact phrase |
| QA-03 voice language | Hinglish → Whisper `hi` + a short romanised prompt; English → `en`; Hindi → `hi` | `507017e` | unit: per-setting parameters; live: English, Hinglish and spoken red flag 3/3 |
| QA-04 red flag in setup | Setup runs the same red-flag check as Home and shows only the safety card | `38c67f1` | e2e |
| QA-05 microphone consent | The Allow button passes the fresh consent | `06d1144` | e2e: one tap → recording |
| QA-06 24 s wait | After one timeout, pause AI for 2 min; text calls time out at 9 s, photo calls at 11 s | `5e67c1f` | e2e: hanging AI → answer in ≤ 13 s (22.9 s without the fix) |
| QA-07 unknown rumour | Keep it a rumour so Home asks "What did you read?" | `7ef6db0` | unit + e2e |
| QA-08 contrast | Dark text on the green button (about 5.4:1) | `a705048` | e2e: axe colour-contrast on all four answer types |
| QA-09 offline | Offline, the answer opens on Home; "Ask something else" and "Check again" return to the question | `c885c59` | e2e: own question and example, offline |
| QA-26 bottle vs AI | A product issue from the keyword check beats the AI's label | `b03e11e` | unit (mocked AI) + e2e (mocked AI) |

**Before → after**

| Suite | Before fixes | After fixes |
|---|---|---|
| QA suite, desktop Chromium (127 cases) | 108 pass · 17 fail · 1 flaky · 1 test fixed | **118 pass · 9 fail**. All 9 are the P2/P3 items left for you: QA-10, 11, 12, 13, 15, 16, 17, 18 and the remaining axe items QA-19/22/23 |
| e2e (`npm run test:e2e`) | 15 pass | **25 pass** (15 + 10 regression tests) |
| Unit tests | 79 | **152 pass** (new: 33 rule-boundary, 32 red-flag, 4 voice-parameter, 2 rumour and 2 AI-merge tests) |
| axe-core, 27 screens | 5 violations on 5 screens | **3**: tomato badge (QA-19), About link size (QA-22), doctor-summary label (QA-23) |
| Live, 5 browser profiles × 3 runs (120) | 104 pass · 15 fail (QA-11) · 1 flaky | 104 pass · 15 fail (QA-11, still open, P2) · 1 transient (`page.goto` network timeout on real Chrome) |
| Live, fix checks with real keys (27) | 5 safety, voice and camera checks failing | **27 pass**. The bottle camera passed 2/2 once a test-helper race was fixed; one smoke run hit a network timeout loading the page |
| Copy check, typecheck, lint | pass | pass (lint: 0 errors) |

**Left for your decision (P2/P3, not fixed):** QA-10 future start date · QA-11 Exit keeps example data · QA-12 silence becomes "झाल झाल" · QA-13 interrupted Listen falls back to the server and device voice · QA-14 a cancelled AI call turns AI off for the visit · QA-15 focus to the answer heading · QA-16 Escape closes the camera · QA-17 loading flicker · QA-18 branded 404 · QA-19 tomato badge contrast · QA-21 AI wording drift · QA-22 About link size · QA-23 doctor-summary label · QA-24 `noindex` (deliberate) · QA-25 Hinglish spelling ("semen oxidil" for "minoxidil" from the synthetic voice). Plus QA-27 (flaky blank answer page) to watch.

## 8. Guided story (`/story`, added 1 December 2026)

"Just looking? See how it works" now opens a 10-chapter story ([v1-prompt.md](../story/v1-prompt.md)). QA-11 (Exit kept the example's data) is fixed as part of it.

**5-second test: what a first-time viewer understands and does on each chapter**

| # | Chapter | Understands in 5 s | Obvious next step |
|---|---|---|---|
| 1 | Meet Kabir | A short story about one man's treatment | **Start the story** (or Skip to the answer) |
| 2 | The first week | He started minoxidil; these are his words | **Next** (or play his voice note) |
| 3 | The app stays quiet | Nothing nags him; it takes months | **Next** |
| 4 | Week 5, the drain | This is where people give up | **Next** |
| 5 | He asks (real app) | This is the app; his question is typed | Tap the highlighted **See answer** |
| 6 | The answer (real app) | One plain answer; the numbers explain the parts | **Check again at week 10** or Next |
| 7 | Kabir keeps going | The answer changed what he did | **Next** |
| 8 | Not just hair fall | Other products, and an honest "see a doctor" | Tap an example, or **Next** |
| 9 | Why this matters | What the brand gets, labelled as expected, not proven | **Next** |
| 10 | Your turn | Try it yourself | **Create a free account** |

**Checks:**
- **Coverage:** `tests/e2e/story.spec.ts` (8 tests) passes on the Pixel 7 profile. Every chapter passes axe (WCAG 2.2 AA) with 0 violations.
- **Pace:** the whole story takes 10 taps of Next, or 9 if you tap "See answer" yourself. "Skip to the answer" still takes 2 taps.
- **No server traffic:** the story makes no AI, voice, sync or file requests.
- **Navigation:** keyboard only, Esc (which also clears the example), resuming after a reload and browser Back all work.
- **Narration:** it's off by default, and each recording's words match the caption exactly.
- **Images:** all are self-hosted, credited and have alt text. The three photos total 388 KB.

**Lighthouse (live `/story`):**
- Mobile: performance 91, accessibility 100, best practices 100, CLS 0. LCP 3.1 s is over the 2.5 s target; the first chapter's illustration is light, so this is mostly fonts and JS.
- Desktop: 100 / 100 / 100, LCP 0.6 s.
- SEO is 60 because the site is deliberately not indexed.

**Narration:** Gemini TTS (`gemini-3.8-flash-tts`, voice "Charon") reached its free-tier daily limit partway through. The final state is in `public/story/audio/manifest.json`. Chapters without a recording use the device's voice with the same words. Re-run with `npx tsx scripts/story-audio.mjs` to fill the gaps, which skips anything already recorded.
