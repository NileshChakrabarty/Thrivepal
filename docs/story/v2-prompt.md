# Prompt: rewrite the guided story so it hooks, feels real, and shows the potential

Read first: `content/story.ts`, `components/story/*`, `docs/product/idea.md`, `docs/design/DESIGN.md` (§2a story imagery), `docs/story/v1-prompt.md` (v1).

## 1. What's wrong with v1 (storytelling review)

| Problem | Why it matters | Fix |
|---|---|---|
| **No hook.** It opens with "Meet Kabir. A two-minute story." | You have about 5 seconds before a reviewer decides whether to care. A preamble wastes them | Open **inside the problem**: the night he's about to quit |
| **Too smooth.** Every step works, every answer is good news, it ends with "Kabir keeps going" | Reads like an ad. Real customers are tired, broke, embarrassed, and getting advice from friends and Reddit. Without friction there's no story | Show the real pull to quit: money, a friend saying "switch", the internet. Admit we **don't know** yet if it will work for Kabir |
| **Doesn't feel like a real Man Matters customer** | Generic objects (a calendar, a street at dawn) could be any brand | Use the **real product page** he bought from (screenshot of manmatters.com): ₹998, "Visible results in 6 months", "Use regularly for 6–9 months". The page doesn't mention that the first weeks can look worse, and that gap *is* the problem |
| **Honesty is told, not shown** | "It says so when something isn't working" is one line in a list | Give the honest "no" its own beat: Rohan, week 20, sent to a doctor, not to another brand. It proves this isn't a cheerleader |
| **The potential is abstract** ("fewer avoidable quits") | Reviewers need to feel what's at stake for the business | Make it concrete: the customer who was about to leave at week 5 stays to week 10; Rohan stays with Man Matters through a doctor rather than a competitor; every question shows where people give up. No invented numbers |
| **10 chapters, two of them filler** ("the quiet weeks", "keeps going") | Momentum dies | **8 chapters**, each one beat that moves the story forward |
| **Robotic voices** (device speech, macOS `say` voice notes) | One robotic line breaks the realism of the whole thing | **No robotic voices anywhere in the story or the examples.** Only natural recordings (Groq Orpheus, Gemini or Sarvam); if a line has no natural recording, there's no audio for it, only captions |

## 2. The story (8 beats, about 90 seconds)

Classic shape: **hook → stakes → pressure → choice → honest answer → the honest "no" → what's at stake → your turn.**

| # | id | Title (≤ 8 words) | Line (≤ 15 words) | Visual | Narration (≤ 30 words, spoken) |
|---|---|---|---|---|---|
| 1 | `hook` | 11:40 pm. Kabir is about to quit. | Week 5 of minoxidil. More hair in the drain than ever. | Drain photo (duotone) | "It's 11:40 at night. Kabir is counting hair in the drain again. Five weeks of minoxidil, and it looks worse than when he started." |
| 2 | `stakes` | He paid ₹998. The page said six months. | Nothing on it said the first weeks can look worse. | **Screenshot of the real Man Matters product page** (price, "Visible results in 6 months") | "He's 21 and pays for it himself. The page promised results in six months. Nothing told him it can look worse first." |
| 3 | `noise` | Everyone has an opinion. Nobody knows his. | A friend says switch. The internet says ten things. | Illustration: a phone with a friend's message and a search box (made up, no real brands or people) | "A friend says switch brands. The internet says ten different things. None of them know where he started, or what week he's in." |
| 4 | `asks` | So he asks Thrivepal. In his own words. | Tap See answer, just like Kabir would. | **The real app** (his Home), spotlight on See answer | "So he asks Thrivepal, the way he'd text a friend. Tap See answer." |
| 5 | `answer` | Not a promise. An honest answer for week 5. | Four parts, each there for a reason. | **The real answer**, numbered callouts | "No promises. It tells him this is normal for week five, shows his own words from when he started, and when to check again: week ten." |
| 6 | `honest-no` | And when it isn't working, it says so. | Rohan, week 20, no change. A doctor, not another brand. | Rohan's real answer headline + "Book a free doctor call" | "This isn't a cheerleader. Rohan is at week twenty and nothing has changed. It tells him plainly, and sends him to a doctor with his notes ready." |
| 7 | `stakes-brand` | Most people quit before it can work. | What changes if they don't. Expectations, not results yet. | Illustration + three short points + an honest line | "We don't know yet if it will work for Kabir. Nobody can at week five. But now he stays long enough to find out, and Man Matters keeps him." |
| 8 | `your-turn` | Try it with your own treatment. | Free and private. Delete it any time. | Illustration | "That's Thrivepal. Try it with your own treatment, or look around Kabir's." |

Beat 7 shows three points:
- **Kabir stays to week 10.** The customer who was leaving at week 5 is still here.
- **Rohan reaches a doctor, not a competitor.** Honesty keeps him with the brand.
- **Every question shows where people give up.** Which weeks, products and batches (link to the For Mosaic view).

Then the honest line: "We don't know yet if it will work for Kabir. Nobody can at week 5. Now he'll find out."

**Rules:**
- **Copy:** no banned words; one primary action per screen; captions always visible; "Skip to the answer" still reaches Kabir's answer in 2 taps.
- **Numbers:** the only ones allowed are on the real product page (₹998, 6 months, 6–9 months) or in the app's own data (week 5, week 10, week 20). Don't invent statistics.
- **Fiction:** the friend's message and the search box are made up and generic: no real brand names, no real people, no real Reddit posts.

## 3. Using Man Matters' real page

- Take a fresh screenshot of the public product page Kabir would buy (`/dp/minoxidil-5-procapil-60ml/…`) at mobile width. Crop it to the product image, name and price, removing the app-download banner, and save it to `public/story/img/mm-product.jpg` (≤ 150 KB).
- Caption it in the story as "Screenshot of manmatters.com, 1 Dec 2026", and list it in `public/story/CREDITS.md`. Keep the site footer "Concept built for the Mosaic Fellowship, not an official Man Matters product" visible on `/story`.
- Use it **only** as a picture of where he bought it. Don't restyle the app with Man Matters branding.
- Don't use their marketing model photos, customer reviews or any customer's words.
- Update docs/design/DESIGN.md §2a: Man Matters product-page screenshots are allowed in the story only, credited, unedited apart from cropping.

## 4. Voices: natural or none

- **Remove device speech** (`speechSynthesis`) from the story. If a chapter has no natural recording, it has no audio, only captions. Hide "Play the guide" until all chapters are recorded.
- **Remove the robotic macOS `say` voice notes** from the examples (`public/audio/*.m4a`) and the code that plays them. The example voice-note players and the pre-recorded Listen audio come back only with natural recordings.
- **`scripts/story-audio.mjs`** supports three engines:
  - `--engine groq`: Orpheus `canopylabs/orpheus-v1-english`, most expressive. The Groq org must accept the model's terms once.
  - `--engine gemini`: `gemini-3.8-flash-tts`, free tier of 10 requests a day.
  - `--engine sarvam`: Bulbul, natural Indian English. Needs Sarvam credits.

  It skips lines already recorded with the same words, and writes the manifest after each file.
- **Kabir gets his own voice** (younger, tired) for his words: his question and his first voice note. The narrator is calm.

## 5. Done when

- 8 chapters, reachable from start to end with ≤ 8 taps; the real app appears in beats 4 and 5.
- No robotic audio anywhere: no `speechSynthesis` in the story and no `say` files.
- The Man Matters screenshot is self-hosted, cropped, credited and ≤ 150 KB.
- Story tests are updated and pass: full path, keyboard, skip-to-answer, exit clears the example, resume, axe with 0 violations on every chapter, zero AI or server calls. The full e2e suite, unit tests, copy check and lint pass.
- Screenshots of every chapter at 1440×900 and 390×844 are in `docs/screens/story-*.png` and have been checked by eye.
- Deployed and checked on the live URL.
- The audio pipeline is ready. If no natural voice engine is available today, say so plainly, and say which one-click step unlocks it.
