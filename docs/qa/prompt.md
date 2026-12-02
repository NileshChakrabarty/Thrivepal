# QA prompt for Thrivepal: full end-to-end test pass

You are a senior QA engineer and UX reviewer. Run a complete, careful test pass of my web app and write a clear report. Live URL: **<PASTE YOUR VERCEL URL HERE>** (also run locally with `pnpm dev` if you need to read code or logs).

Read PRD.md and docs/design/DESIGN.md first so you know what "correct" means. Don't change any code until the report is written (see Phase 5).

---

## How to test (pacing and reliability)

- Use **Playwright** (Chromium, Firefox, WebKit) for end-to-end tests, plus manual exploratory passes in a headed browser so you see what a human sees.
- **Move at the speed of the page, never faster.** Use **explicit waits** (wait for an element to be visible/enabled, for a specific network response, or for `networkidle` after navigation). **Do not use fixed `sleep`/`waitForTimeout` calls** except to measure animation timing. Never click something before it's visible, stable and enabled.
- Act like a real user: real clicks, typing with a small per-key delay (~40ms), scrolling, Tab key navigation. No setting state through JS shortcuts unless a test needs a precondition.
- Every test must be **deterministic and isolated**: a fresh browser context, cleared IndexedDB/localStorage, and seeded data only where required.
- Run each critical flow **3 times**. If a result changes between runs, report it as **flaky** with the cause (race condition, missing wait, timing-dependent UI).
- Capture **evidence** for every finding: screenshot, short video/trace (Playwright trace viewer), console log and network log.

### Mic, camera and uploads
- Chromium flags: `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, plus `--use-file-for-fake-audio-capture=<wav>` and `--use-file-for-fake-video-capture=<y4m/mjpeg>`.
- Prepare test fixtures: a 10-second English clip, a 10-second Hinglish clip ("bhai hair fall badh gaya hai, kya ye normal hai?"), a 35-second clip (over the 30-second limit), a silent clip, a plain image, a blurry image, a dark image, a "hair in drain" style image (a drawn or generated placeholder is fine), and a bottle label image.
- Also test **permission denied** for mic and camera, and the **upload photo** and **type instead** fallbacks.

---

## Phase 1: Smoke test (stop and report immediately if any fail)
- Site loads over HTTPS with no console errors and no failed requests (4xx/5xx).
- First screen shows a clear question and one primary action.
- "See an example" reaches an answer in ≤ 3 clicks.
- Own setup reaches Home in ≤ 5 screens.
- One question asked by typing returns an answer.

## Phase 2: Functional end-to-end tests

**Happy paths**
1. First visit setup for each product category (hair, beard, energy, dandruff): product → start date → "what's bothering you" (voice, type, chip, skip) → photo (take, upload, skip; hair/beard only) → Home shows the correct product and week.
2. Every Home chip and free-text question routes to the right capture step (or none) and ends on the correct answer type.
3. All 4 examples: banner text correct, "Try another" cycles, "Exit" fully clears example data, and each answer matches the expected result in PRD §12.
4. Answer screen: headline, Before/Now, Why, one primary button, "Ask something else", Listen (audio plays), "Not medical advice".
5. Menu items: My photos (comparison slider), Past answers, Refill, I want to stop (all six reasons), Settings & privacy (language, voice on/off, discreet mode, delete everything), About, doctor summary (renders and prints to PDF).
6. Week calculation and supply estimate are correct for several start dates, including today, 13 weeks ago, and a future date (should be rejected).

**Verdict logic (rules R0–R12 in PRD §10.7)**
- Write a test case for every rule with inputs that should trigger it, and confirm the right answer appears. Include boundary values (the first and last week of each normal window, exactly at `judgeAtWeek`).
- **Red-flag safety:** typed and spoken phrases like "chest pain", "heart racing", "I feel dizzy", "my face is swelling", plus a self-harm phrase must show ONLY the safety card. Test Hinglish variants too.

**Negative and edge cases**
- Empty input, a 2,000-character input, emoji, Hindi script, script tags (`<script>alert(1)</script>`) → no crash, no XSS, output escaped.
- Double-clicking every primary button → no duplicate submissions (idempotency).
- Browser back/forward and page refresh mid-flow → state is preserved or recovers gracefully; no blank screens.
- Opening deep links directly (`/answer/<id>`, `/doctor-summary/<id>`) with and without data.
- Invalid route → a friendly 404 with a way home.
- Two tabs open at once → no corrupted data.

## Phase 3: AI, voice and fallback behaviour
- **With keys:** Sarvam STT transcribes English and Hinglish accurately (report the transcripts). TTS plays, replay is cached (no second network call). Gemini label reading, photo comparison, shed count and answers return valid JSON (check responses in the network tab).
- **Failure simulation** (use Playwright `page.route` to mock): Gemini 500, Gemini timeout (>8s), Sarvam 500, Sarvam timeout, malformed JSON, and fully offline. The app must fall back gracefully (browser speech, keyword classifier, templates) with a calm message, never a crash, a spinner forever or a raw error.
- Clip over 30 seconds is handled (cut off or chunked) as the PRD says.
- Sample examples make **zero** AI network calls (verify in the network log).
- **Security:** API keys never appear in the client bundle, page source or any network response (search the built JS and HAR files for the key prefixes). API routes reject oversized payloads and are rate-limited.

## Phase 4: Non-functional testing

**Perceived performance and motion timing** (the app should feel calm, neither jumpy nor sluggish)
- Every action gives **immediate feedback within 100ms** (pressed state, focus, or loading state).
- Anything that takes > 400ms shows a **loading state**; anything > 8s shows a "taking a little longer" message. No **flash of loading state** for fast operations (loading UI shouldn't flicker in and out for under ~300ms).
- Transitions and animations run **150–300ms**, use ease-out, and never block input. Measure a few with the Performance panel and report the values.
- No **layout shift** when content, images, fonts or answers load (CLS). No **jank**: animations hold ~60fps (check the Performance trace for long tasks > 50ms).
- No content appears before its data is ready (no flash of wrong or empty content), and no screen auto-advances before the user can read it.
- Run with **network throttling (Fast 4G and Slow 3G)** and **4× CPU slowdown**, and report how the main flows feel.

**Core Web Vitals and Lighthouse** (desktop and mobile, home + Home screen + answer screen)
- Report LCP (target < 2.5s), INP (< 200ms), CLS (< 0.1), TTFB, total JS size, and Lighthouse scores for Performance, Accessibility, Best Practices and SEO (target ≥ 90).

**Accessibility (WCAG 2.2 AA)**
- Run **axe-core** (`@axe-core/playwright`) on every screen and state, and list all violations.
- Full **keyboard-only** pass: logical tab order, visible focus, no keyboard traps, Space/Enter starts recording, Escape closes modals, and focus moves to the answer heading when an answer appears.
- Screen-reader check (VoiceOver or NVDA): labels on buttons, `aria-live` announcements for transcripts and answers, alt text on images.
- Colour contrast on every text-on-colour pair; answers readable without colour; `prefers-reduced-motion` respected; zoom to 200% without breaking layout.

**Responsive and cross-browser**
- Viewports: 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 360×740.
- Browsers: Chrome, Edge, Firefox, Safari (WebKit). Note where voice degrades (e.g. Web Speech not available) and confirm the fallback works.
- Take **visual snapshots** of every screen at 1440×900 and 390×844 and compare them with docs/design/DESIGN.md v2: palette, fonts, one dominant colour per screen, no dark default, no banned styles.

**Content and UX review**
- **Copy audit:** grep all user-facing strings for the banned words (companion, journey, day one, baseline, doubt, moment, signal, nudge, insight, verdict, persona, almanac, then & now) and list any found. Flag any sentence that describes the product instead of talking to the user.
- **Heuristic review** (Nielsen's 10 usability heuristics): for each screen, note anything confusing, any screen with more than one primary action, and any text a first-time visitor wouldn't understand.
- **5-second test:** for each first screen, write down what a first-time visitor would think they should do after 5 seconds. If it's not obvious, flag it.
- Privacy: "Delete everything" really clears IndexedDB/localStorage; discreet mode blurs photos and hides condition words; no customer names or phone numbers anywhere.

## Phase 5: Report, then fix

1. Write `docs/qa/report.md` with:
   - **Summary:** overall verdict (ready / not ready to submit), pass/fail counts, and the top 5 issues.
   - **Test matrix:** every test case with ID, area, steps, expected, actual, and status (Pass / Fail / Flaky / Blocked).
   - **Bugs:** each with ID, title, **severity** (P0 blocker: breaks a core flow or is unsafe · P1 major: wrong result or very confusing · P2 minor: polish or inconsistency · P3 cosmetic), steps to reproduce, expected vs actual, browser/viewport, and evidence links.
   - **Metrics:** Core Web Vitals, Lighthouse scores, animation timings and bundle size.
   - **UX and copy findings** with suggested rewrites.
2. Then **fix all P0 and P1 bugs**, one at a time, with a small commit each. Add a regression test for every fix.
3. **Re-run the full suite** (regression testing), update the report with before/after results, redeploy, and send me the URL plus the summary. List P2/P3 items for me to decide on. Don't fix those without asking.

Rules: test what the user actually experiences, not what the code intends. Don't mark anything as passing unless you saw it work in a browser. If something can't be tested (for example, real camera hardware), say so plainly and say what you tested instead.
