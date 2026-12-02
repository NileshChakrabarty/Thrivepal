# Prompt: turn "See an example" into a guided story

You are working in the Thrivepal repo (Next.js 16.4 App Router, Tailwind v4, Dexie, Better Auth, deployed on Vercel). Read these first: `docs/product/idea.md` (what the product is and why), `docs/design/DESIGN.md` v2 (visual rules), `README.md` (architecture), `AGENTS.md` (read the bundled Next.js docs before writing Next code), and the current example flow in `components/screens/Auth.tsx` (Welcome), `lib/data/journey.ts` (`startSample`), `components/layout/TopBar.tsx` (`ExampleBanner`) and `content/personas/*`.

## 1. Goal

Today, "Just looking? See an example" drops a visitor into Kabir's Home with a banner. People who don't already know the idea are left wondering what they're looking at, what to press, and why it matters.

Replace it with a **guided story**: a short, seamless walkthrough (about 2 minutes, skippable at any point). By the end, anyone, whether a Mosaic reviewer, a customer or an investor, can say in their own words:

1. **The problem:** men quit treatments in months 1–3, at a moment of doubt, before the treatment can work.
2. **What Thrivepal does:** ask any time and get one honest answer that compares you with your own start and your week on the product's timeline.
3. **How it feels to use:** they tap through the real app themselves, with a guide pointing at each step.
4. **Why it matters:** fewer avoidable quits, non-responders routed to a doctor, and doubt turned into insight for the brand.
5. **What to do next:** create an account, or try another example.

The story is told in three ways at once, and each must work on its own:
- **Visual:** big images and illustrations, one idea per screen.
- **Voice:** an optional narrator.
- **Text:** captions, always on screen.

## 2. Non-negotiables

- **Keep the product's rules.** Examples make **zero** AI or voice network calls and never touch the server or the database. Red-flag safety, copy rules and banned words (`npm run check:copy`) all still apply.
- **Copy rules for every string:**
  - one title of about 8 words;
  - at most one supporting line of about 15 words;
  - narration of at most 30 words per chapter;
  - plain words, second person or story voice;
  - no "AI-powered", no "journey", "baseline", "doubt", "verdict", "insight" or "persona";
  - no emoji;
  - buttons say what happens.
- **One primary action per screen.** "Next" is primary; "Back", "Skip story" and "Mute" are quiet.
- **Never auto-advance before someone can read it.** Advance only on the user's tap, or on narration end **if** they turned on "Play automatically" (off by default).
- **Keep the fast path:** "Skip to the answer" goes straight to Kabir's answer, so that path stays at 2 taps.
- **Keep what works:** the existing examples, the example banner ("Try another" / "Exit"), every route and all tests keep working.
- **Accessibility:** WCAG 2.2 AA, full keyboard (←/→ to move, Esc to leave the story), visible focus, captions for all audio, `prefers-reduced-motion` respected, works at 200 % zoom.
- **Responsive:** design desktop first (1440×900), and it must be equally good at 390×844. On mobile, chapters are full-screen cards with swipe left/right.

## 3. Images from the internet: rules (and a docs/design/DESIGN.md update)

docs/design/DESIGN.md §2 bans "stock photos of people" and "before/after transformation imagery". Keep that ban. Add a scoped exception, **§2a Story imagery**, to docs/design/DESIGN.md:

**Allowed:**
- Photos of **objects, places and moments without identifiable people**: a bathroom sink and drain, a fogged mirror, a phone on a bedside table at night, a calendar, a pharmacy-style shelf of unbranded bottles, a quiet street at dawn.
- Hands are fine if no face shows.
- Open-licence illustrated people, for example [Open Peeps](https://www.openpeeps.com) (CC0), recoloured into the brand palette.

**Sources:**
- Only **Unsplash** or **Pexels**, under their free licences, or CC0.
- Download each file and **self-host** it in `public/story/img/`. Never hotlink.
- Record every image in `public/story/CREDITS.md` with its source URL, author, licence and the date you downloaded it, and show a small "Photo credits" link at the end of the story.

**Not allowed:**
- people's faces;
- scalps, hairlines or any body part shown as a condition;
- before/after pairs;
- anything implying a medical result;
- Man Matters or Mosaic products, packaging, logos or website imagery;
- AI-generated photos of people;
- watermarked images.

**Treatment, so photos match the brand:**
- Place each photo inside a solid brand-colour block (marigold, sky, blush, mint, cobalt or teal) with the 2px ink outline and 28px radius.
- Optionally apply a flat **duotone** in brand colours using CSS, a `<filter>` or pre-processing, so the photo sits in the palette.
- No gradients, glows or blur backgrounds (still banned).
- Mix photos with the existing flat SVG illustrations, at least half illustrations, so it stays "Warm. Clear. Alive." rather than stock-photo generic.

**Formats and budget:** WebP or AVIF through `next/image`, 1600px wide at most, **≤ 150 KB each**, **≤ 1.5 MB in total** for the story. Use real `alt` text that describes the scene, not "image".

## 4. Voice guide

- **One narrator line per chapter**, pre-generated at build time and committed to `public/story/audio/<chapter>.mp3`, so the story never needs AI at runtime.
  - Use a calm, warm, Indian-English voice.
  - Before choosing, list the TTS options actually available on the configured keys. This Gemini key lists `gemini-3.8-flash-tts`, but verify the model and its output licence before relying on it.
  - If no service voice is good enough, fall back to the browser's `speechSynthesis` with the same text.
- **Controls:**
  - a single **"Play the guide"** toggle (off by default; audio starts only after a tap);
  - pause/resume;
  - mute;
  - captions always visible, highlighted word by word or line by line (`aria-live="polite"`).
- **Remember the choice:** save the play/mute setting in localStorage.
- **Script file:** write a `scripts/story-audio.mjs` that regenerates the audio from the script in `content/story.ts`, so text and audio never drift.

## 5. Story structure (content lives in `content/story.ts`)

Each chapter has `id`, `title`, `line`, `narration`, `visual` (illustration or photo with credit), and optionally `action`: something the viewer does in the real app, with a spotlight on it.

Draft script below. Tighten the wording, keep the meaning, and keep each chapter to one idea.

| # | Chapter | On screen | Narration (draft) |
|---|---|---|---|
| 0 | **Start** | "Meet Kabir. Watch what happens at week 5." Buttons: **Start the story** (primary) · Skip to the answer · Play the guide | "This is a two-minute story about Kabir, and why men quit hair treatments too early." |
| 1 | **Day one** | Kabir, 21 (illustrated person), a bottle illustration. "Kabir starts minoxidil. He says what bothers him." His real starting quote and voice note | "Kabir is 21. He starts minoxidil and says, in his own words, what worries him. That becomes his starting point." |
| 2 | **The quiet weeks** | Calendar photo (weeks 1 to 4) and the product's phase strip | "Then the app goes quiet. No reminders, no streaks. Minoxidil takes four to six months to show." |
| 3 | **The moment** | Photo of a sink and drain at night (no person). "Week 5. More hair in the drain." | "Week five. There's more hair in the drain. Most men would think it's failing and switch brands right here." |
| 4 | **He asks** | **Live app:** Kabir's Home with his question pre-typed. A spotlight on "See answer". The viewer taps it | "He opens the app and asks, in plain words. Tap See answer, just like he would." |
| 5 | **The answer** | **Live answer card** with 4 numbered callouts appearing one by one: (1) the headline in plain words, (2) Before / Now in his own words, (3) Why, in two sentences, (4) one next step | "One clear answer: this is normal for week five. Next to it, his own words from day one, and one thing to do next." |
| 6 | **What changed** | Illustration: Kabir keeps going; "Check again at week 10" | "Kabir keeps going instead of quitting. He'll check again at week ten, when it's fair to judge." |
| 7 | **Not just hair fall** | 3 quick cards from the other examples, each with its one-line answer: Arjun ("Is it worth ₹1,000?" → "You've improved since you started"), Rohan ("Nothing is changing", week 20 → "Talk to a doctor", with a summary ready), Dev ("My bottle turned yellow" → "Your bottle is fine to use", batch reported). Tap any to open it live | "It works for energy, beard and dandruff too. And when something truly isn't working, it says so, and sends him to a doctor." |
| 8 | **Why it matters** | Three big statements with illustrations: fewer avoidable quits in months 1–3; non-responders reach a doctor, not a competitor; every question shows where customers struggle (link to For Mosaic) | "For the customer, an honest answer. For the brand, fewer avoidable quits, and a clear view of where people struggle." |
| 9 | **Your turn** | **Create a free account** (primary) · Try another example · Explore Kabir's app · Photo credits | "That's Thrivepal. Try it with your own treatment, or look around Kabir's." |

**About numbers:** don't invent statistics. Any figure must come from `docs/product/idea.md` or the PRD, and must be labelled as a hypothesis ("we expect…") unless it has a real source with a link.

## 6. Interaction design

- **Entry:** Welcome's "Just looking? See an example" opens the story at `/story` (chapter 0).
  - Keep `startSample('kabir')` as the state behind the live chapters, so chapters 4–5 use the **real** Home and Answer components, not screenshots.
  - The URL reflects the chapter (`/story#3`), so browser Back and Forward move between chapters.
- **Layout (desktop):** a two-column chapter card with the visual on the left and the words on the right, matching the setup card style (colour panel, ink outline). The live-app chapters show the real screen with a translucent cream scrim and a **spotlight** cut-out around the target, plus a speech-bubble-free caption card. Use a small pointer arrow; chat bubbles stay banned.
- **Progress:** a thin row of 10 segments at the top in brand colours, the current one filled. "Chapter 3 of 9" for screen readers.
- **Navigation:** **Next** (primary), Back, ←/→ keys, swipe on touch. "Skip story" appears on every chapter and goes to chapter 9.
- **Coach marks in the live app:**
  - The spotlight follows the real element, measured with `getBoundingClientRect` and updated on resize.
  - Focus moves to it, and Enter or Space triggers it.
  - If the viewer clicks elsewhere, nothing breaks; the guide just waits.
- **Motion:** chapter change is a 200ms ease-out slide and fade; callouts pop in with an 80ms stagger. Under reduced motion: instant cuts, no slides.
- **Leaving:**
  - Esc or "Exit" from any chapter returns to Welcome and clears the example (fix QA-11 here: Exit must delete the example's records).
  - "Explore Kabir's app" leaves the story but keeps the example banner (Try another / Exit) so they can wander.
- **State:** remember the last chapter in sessionStorage so a reload resumes the story.

## 7. Engineering notes

- **New code:**
  - `app/story/page.tsx` (static shell, client component inside);
  - `components/story/*`: `StoryShell`, `Chapter`, `Spotlight`, `Callouts`, `NarrationPlayer`, `ProgressSegments`;
  - `content/story.ts` (script and assets);
  - `public/story/img/*`, `public/story/audio/*`, `public/story/CREDITS.md`.
- **Images:** `next/image` with explicit width and height (no layout shift), `priority` only for chapter 0, preload the next chapter's image and audio.
- **Audio:** an `<audio preload="none">` element per chapter, loaded on demand. Pause it on chapter change and when the tab is hidden.
- **Analytics (local only, for the For Mosaic page):** record `story_started`, `story_chapter_viewed` (with id), `story_completed` and `story_cta` with `recordInsight`, and add a small "Story drop-off" panel to the For Mosaic page. No external analytics.
- **No new dependencies** unless clearly needed. If you add one (for example a tiny gesture helper), justify it in the README.
- **Fix QA-11 while here:** `exitSample()` must delete the example's journey, answers, photos and shed counts from IndexedDB, with a regression test.

## 8. Done when

1. A first-time viewer can go from Welcome to "Your turn" with only **Next** taps (≤ 10) and see the real answer card along the way. "Skip to the answer" still reaches Kabir's answer in **2 taps**.
2. **5-second test**, written into the QA report: for every chapter, a first-time viewer would know what it says and what to press.
3. With the guide on, every chapter's narration plays and its caption matches word for word. With it off, nothing plays. Muting and pausing work.
4. Examples and the story make **0** `/api/ai/*`, `/api/voice/*`, `/api/sync` or `/api/media` requests (assert in e2e).
5. Every image is self-hosted, licensed, credited in `public/story/CREDITS.md` and linked from the story. No faces, scalps, before/after, brand assets or watermarks (check each image by eye and list the check in the PR).
6. **Accessibility:** axe-core reports 0 violations on every chapter. A keyboard-only run-through passes. Reduced motion works. No horizontal scroll at 200 % zoom.
7. **Performance:** Lighthouse on `/story` reaches ≥ 90 for performance, accessibility and best practices on mobile and desktop. CLS < 0.05. Story images total ≤ 1.5 MB.
8. **Tests:** new Playwright tests (`tests/e2e/story.spec.ts`) cover the full path by mouse and by keyboard, skip, exit (which clears example data), resume after reload, and zero network AI. Everything existing (`npm test`, `npm run test:e2e`, `npm run check:copy`, lint, typecheck) passes.
9. **Screenshots:** every chapter at 1440×900 and 390×844 in `docs/screens/story-*.png`, checked against docs/design/DESIGN.md §1–§3 and the new §2a.
10. **Docs:** docs/design/DESIGN.md has §2a, README describes the story, and docs/product/idea.md §9 points to `/story`.
11. Committed in small steps, deployed, and verified on the live URL.

## 9. Before you start, ask me only if

- no TTS voice you can access sounds natural (send two short samples and I'll pick); or
- you want to use any image source other than Unsplash, Pexels or CC0.

Otherwise, decide sensibly, follow docs/design/DESIGN.md, and keep it calm, clear and honest.
