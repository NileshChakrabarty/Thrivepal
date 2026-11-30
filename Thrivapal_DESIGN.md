# DESIGN.md — Thrivepal
### Visual & interaction design direction (overrides PRD §13 where they differ)

> **For the coding agent:** Read this after PRD.md. Your job is to make Thrivepal feel like a carefully made object, not an "AI app". Before building any screen, re-read **§2 (What we are not)**. If a choice makes the product look like a generic AI startup, choose differently.

---

## 1. The idea behind the look

Thrivepal is about **time and memory**: who you were on day one, who you are today, and the slow distance between them. The design borrows from things people already trust to hold time — **a well-kept journal, an almanac, a pharmacist's label, a contact sheet of photographs** — and renders them with modern precision.

Three words guide every decision: **Quiet. Honest. Personal.**

- **Quiet:** few elements, lots of air, nothing shouting. The app waits; it never performs.
- **Honest:** data shown plainly, with its uncertainty. No glossy promises.
- **Personal:** his words, his photos, his voice are the hero — not the brand, not the AI.

The feeling we want when someone opens it at 11pm after seeing hair in the drain: *"Okay. Someone sensible is here."*

---

## 2. What we are NOT (hard bans)

Do not use any of these. They signal "generic AI product":

- Purple/violet/blue-to-pink gradients, neon glows, aurora/blob backgrounds, mesh gradients.
- Glassmorphism, frosted cards, heavy drop shadows, floating 3D shapes.
- Sparkle ✨ icons, "AI-powered" badges, robot/brain icons, "magic" wording.
- A pulsing gradient orb for voice. (We have our own voice element — §6.2.)
- Chat-bubble conversation layouts as the main UI. Thrivepal answers in **cards and pages**, not chat threads.
- Typing-dots "assistant is thinking" indicators.
- Dashboard-y stat tiles with big percentages on the customer side.
- Stock photos of smiling models, before/after transformation photos, gym-bro imagery.
- Emoji in UI copy. Exclamation marks in system copy.
- Default Tailwind/shadcn look left untouched (slate greys, `rounded-lg` everything, Inter everywhere).
- Centered hero + gradient headline + two buttons + "Trusted by" logo strip.

---

## 3. Visual language

### 3.1 Material: paper and ink
- The base is **warm paper**, not white. Very subtle paper grain texture (a 2–3% opacity noise PNG/SVG overlay, tiled; must not affect text contrast).
- Lines are **ink**: thin (1px), precise, slightly warm black. Dividers, ticks and outlines do most of the visual work instead of filled boxes.
- Cards are **sheets**: flat, paper-coloured, a hairline border, at most a 1px soft shadow, and a gentle 14px radius. Some sheets (Day 1 side of the diptych) are a shade more aged/toned.

### 3.2 Colour

Light ("Day") — default:
| Token | Hex | Use |
|---|---|---|
| `paper` | `#F4EFE6` | App background |
| `sheet` | `#FBF8F2` | Cards/sheets |
| `sheet-aged` | `#EFE7D8` | "Day 1" side, archived items |
| `ink` | `#1B1A17` | Primary text, lines |
| `ink-soft` | `#5E5A52` | Secondary text |
| `rule` | `#DDD4C4` | Hairlines, ticks |
| `kohl` | `#1E3A4C` | Signature accent: deep blue-black ink (links, focus, "you are here", primary actions) |
| `saffron` | `#C9822B` | Rare highlight (current-week marker, recording state). Use sparingly — max one saffron element per screen |
| `moss` | `#3F6B4E` | Verdict: On track |
| `ochre` | `#A47A1E` | Verdict: Too early to tell |
| `indigo-ink` | `#2C3F73` | Verdict: Talk to a doctor (calm, never alarming) |
| `alert` | `#A23B2A` | **Only** the safety card |

Dark ("Night ink"): `paper #121211`, `sheet #1A1917`, `sheet-aged #22201C`, `ink #EDE7DA`, `ink-soft #A39C8E`, `rule #34312B`, `kohl #8FB3C9`, `saffron #E0A35A`; verdict colours lightened to keep AA contrast. Paper grain reduced to 1.5%.

Rules: colour carries meaning, never decoration. Verdicts always pair colour with a word and a shape (see §6.4), never colour alone.

### 3.3 Typography
- **Display / headings:** a characterful editorial serif — *Instrument Serif* (preferred) or *Newsreader* / *Fraunces* (opsz). Used large and sparingly: screen titles, the verdict word, "Day 1" / "Today".
- **Body / UI:** a humanist or neo-grotesk with personality — *Geist* or *Inter Tight* (not plain Inter). 16/24 body.
- **Data / labels:** a mono — *JetBrains Mono* or *IBM Plex Mono* — for week numbers, batch codes, dates, counts, confidence labels. Small caps / uppercase with +6% tracking for labels ("DAY 1 · WEEK 0").
- **Devanagari** (Hindi replies): *Tiro Devanagari Hindi* (headings) + *Mukta* (body).
- Scale (mobile): Display 40/44 serif · H1 30/36 serif · H2 22/28 serif · Body 16/24 · Small 13/18 · Label 11/14 mono uppercase.
- Load via `next/font`; subset Latin + Devanagari; `font-display: swap`.
- Use real typographic details: proper quotes (“ ”), en dashes for ranges (weeks 2–8), ₹ with a thin space, tabular numbers for data.

### 3.4 Layout & grid
- Mobile-first 390px. 20px side margins. 4px base spacing; generous vertical rhythm (24/32/48).
- **One idea per screen.** If a screen needs scrolling to understand, split it.
- Left-aligned text. Avoid centred paragraphs (centre only the single primary action when it's alone).
- Use a visible **margin column** feel: small mono labels hang to the left of content on wider screens (like annotations in a notebook).

### 3.5 Iconography & illustration
- Icons: Lucide at 1.5px stroke, ink colour, 20px. Use few.
- Illustrations: **single-weight ink line drawings** (1.5px), hand-drawn feel but clean — heads in profile/three-quarter for photo guides, a drain, a comb, a bottle, a pack. Personas are drawn as **simple line portraits with no facial detail beyond a few strokes** (no real faces, no photos). Generate as inline SVG components.
- Scalp/density visuals in sample journeys: abstract **stipple patterns** (dots = hair density) inside a head silhouette, so "then vs now" is legible without photos.

### 3.6 Texture of time
Recurring motif: **ticks**. Weeks are drawn as ruler ticks; the timeline, loaders and the voice element all reuse this tick/line vocabulary so the product feels like one system.

---

## 4. Brand

- **Name:** Thrivepal, set in the display serif, lowercase: **thrivepal**.
- **Mark:** two small circles side by side, the left outlined (then), the right filled in `kohl` (now), joined by a thin line — "then → now". Works at 16px (favicon) and as a loading glyph (the line draws from left to right).
- **Tagline options** (landing): "Is it working? Ask your day one." / "The quiet friend for slow results."
- Man Matters appears as context ("for your Man Matters treatment"), never as a logo. Footer note per PRD.

---

## 5. Motion & feel

- Motion is **ink and paper**, not bounce: lines draw, sheets slide like paper on a desk, text fades in by line.
- Durations 160–320ms, easing `cubic-bezier(.2,.7,.2,1)`. No spring overshoot.
- Signature motions:
  1. **Line draw:** timelines, the then→now connector and dividers draw left to right on first view (stroke-dashoffset).
  2. **Sheet reveal:** the Answer Card rises 12px and fades, then the Today side slides in beside Day 1 like laying a new photo next to an old one.
  3. **Stamp settle:** the verdict mark scales from 1.04 to 1 with a tiny ink-spread (blur 1px→0) — subtle, 200ms.
- Haptics (where supported, `navigator.vibrate`): 8ms tick on record start/stop and on verdict reveal. Nothing else.
- `prefers-reduced-motion`: replace all with simple fades.
- Sound: none by default (privacy). Spoken replies only when voice is on.

---

## 6. Signature components

### 6.1 The Diptych (Answer Card's "Then & Now")
Two sheets side by side like an open notebook spread:
- **Left — "DAY 1"** on `sheet-aged`, slightly lower contrast. His day-one quote in the serif, italic, in proper quotes. Below: marker chips as **handwritten-style tags** (mono text in thin outlined pills), a thumbnail (photo or stipple illustration), and a **play strip**: his day-one waveform drawn as ink ticks with a small ▶. Playing his own voice is the emotional peak — give it room.
- **Right — "TODAY · WEEK 5"** on `sheet`, full contrast. Today's quote or finding, today's thumbnail, and one measurement line in mono ("Shed hairs ≈ 60 (40 in week 2) · confidence: medium").
- A thin ink connector with the then→now mark between the two sheets.
- On narrow screens the spread stacks vertically with "DAY 1" above, but keep the notebook spine (a hairline) between.

### 6.2 The Ink Line (voice input) — replaces any "orb"
- A full-width horizontal hairline across the lower third of the screen, with a single **record seal** button (64px circle, `kohl` outline, small filled dot) at its left.
- Hold or tap the seal → the hairline becomes a **live ink trace** of his voice (like a seismograph/oscilloscope drawn in ink), moving right to left. A small mono counter shows 0:12 / 0:30; the last 5 seconds draw the counter in `saffron`.
- On stop, the trace freezes, compresses into a compact **waveform of ticks**, and slides up to sit beside his transcript — this exact waveform becomes his Day 1 play strip later. (One element, one story.)
- Transcript appears line by line in the body font, editable (tap to edit). Below: "Type instead" as a text link, always visible.

### 6.3 The Almanac (timeline)
- A horizontal ruler: one tick per week, longer ticks every 4 weeks with mono numbers.
- Phases are labelled **above** the ruler in small serif italic ("shedding window", "settling", "visible change", "judge results"), separated by thin vertical rules.
- "You are here": a `saffron` notch on the ruler with "WEEK 5" in mono, and a short serif line beneath ("Inside the usual shedding window").
- Past check-ins are tiny ink dots on the ruler; tap one to open that answer.
- Never a progress bar fill, never percentages.

### 6.4 Verdict marks
Each verdict is a **word set in the serif + a simple drawn shape**, like a mark a careful doctor makes in a margin:
- **On track** — `moss`, a hand-drawn circle around the word.
- **Too early to tell** — `ochre`, a dotted underline.
- **Talk to a doctor** — `indigo-ink`, a single bracket/margin line on the left of the card, word in serif.
Shapes are SVG strokes that draw on reveal. Never use red, never use ✓/✗ icons.

### 6.5 Contact sheet (photos)
- Photos are shown as a **contact sheet**: small frames with mono captions under each ("HAIRLINE · WK 0", "HAIRLINE · WK 12").
- Comparison view: two frames side by side with a **vertical wipe slider** (drag to reveal then/now). Day-one ghost overlay during capture uses the same frame style.
- In discreet mode, frames show a paper-textured cover with "tap to view".

### 6.6 Guided capture
- Full-bleed camera with a **drawn ink guide** (head outline / rectangle / drain circle) instead of a generic box.
- Three tiny mono indicators along the bottom: `LIGHT ●` `STEADY ●` `ANGLE ●` — each dot turns from `rule` to `moss` when satisfied. When all three are green, the guide outline thickens slightly and the shutter seal fills; auto-capture after 1.2s with a quiet tick.
- Copy above the frame in serif: "Same spot, same light. I'll remember the angle."

### 6.7 Pack scan
- Camera with a **label-shaped frame** (like a pharmacy label with corner ticks). On read, the detected fields typeset themselves onto a paper "label" card: PRODUCT, BATCH, EXPIRY in mono, confirmed with one button. It should feel like the app just wrote a prescription label for him.

### 6.8 "Something feels off" (the main entry)
- The journey home's centre of gravity: a large serif line "Something feels off?" with the record seal beside it, and a row of quiet text chips beneath ("hair fall increased", "nothing's changing", "sticky / dry / itchy", "is it worth it?", "the bottle looks different", "read something online").
- It must feel like opening a notebook to the next blank page, not opening a support chat.

### 6.9 Thinking state
- No spinners, no dots. The then→now mark's connecting line draws slowly, while one honest line of serif text changes in place: "Looking at your day one…" → "Checking week 5…" → "Comparing the photos…". Max 6s; if longer, show "Taking a little longer — still here."

### 6.10 Doctor summary
- Designed like a **clinical letter**: letterhead with the thrivepal mark, mono metadata block (product, batch, start date, weeks, adherence estimate), contact-sheet photo pairs, a small table of shed counts by week, his own words quoted, and "Questions I want to ask" as ruled lines. Prints beautifully on A4 (print stylesheet: no paper texture, black ink, 11pt body).

### 6.11 Safety card
- The only place `alert` colour appears. Plain sheet, a thick left rule in `alert`, serif heading "Please get medical help now.", body text, and large tap-to-call buttons (112, and Tele-MANAS 14416 where relevant). No illustration, no other content.

---

## 7. Screen-by-screen notes

- **Landing:** Paper background, the mark, the serif headline set large and left-aligned over two lines. Below: "Try a sample journey" as **four index cards** fanned slightly (2–3° rotations, straightening on hover/press), each with a line portrait, mono label ("HAIR · WEEK 5"), and the doubt in serif italic quotes. A plain text link "Start my own →". A three-step strip drawn as ticks: *day one — silence — ask when it matters*. No hero image, no gradient.
- **Day Zero steps:** each step is a single sheet, step count in mono ("02 / 05"), one serif instruction, one action. Progress shown as five ticks, not dots.
- **Journey home:** Top: product name in serif, "WEEK 5 OF 24" in mono. Middle: the Almanac. Centre: "Something feels off?" (6.8). Bottom: quiet text links (compare then & now · refill check · I want to stop) and the supply line in mono ("≈ 9 DAYS OF SUPPLY LEFT").
- **Answer Card:** verdict mark at top → Diptych → "Where you are" (mini Almanac) → "What it means" (serif, 2–3 sentences) → one primary action as a full-width ink-outlined button with serif label → footer note in small text. Speaker control as a small mono "▶ LISTEN".
- **Stop flow:** one serif question "What's making you stop?" with large text options as ruled lines (like a form on paper). The "need is over" ending is warm: a small line drawing and "Glad it helped. Come back any time."
- **Insights (Mosaic):** this is the one place charts appear. Make it look like a **printed research report**: serif section titles, mono axis labels, thin ink bars in `kohl` with `rule` gridlines, annotations written in the margin ("most doubt clusters in weeks 3–6"). No dashboard tiles, no donut charts.
- **Privacy:** reads like a short, plainly written letter with toggles set as ruled rows.

---

## 8. Desktop presentation (for reviewers)

On screens ≥ 1024px, show the app inside a **phone-sized sheet resting on a desk-coloured background** (`#E8E1D3`), centred, max-width 400px, with a hairline border — no fake device bezel. To its right, a **margin notes column** (max 320px) in serif italic and mono labels that explains the current screen in one or two sentences, like a designer's annotations ("Why this screen exists: people quit at moments of doubt. This is the only button that matters."). Update the note per route. To the left, a small vertical list of the four sample journeys for quick switching.

---

## 9. Copy & voice in the interface

- Calm, plain, second person, short. Serif for things he should *feel* (questions, verdicts, quotes); sans for things he should *do*; mono for things he should *check* (numbers, dates, batches).
- Speak like a sensible older brother who happens to know the medicine. Never salesy, never clinical-cold.
- Examples: "Something feels off?" · "Same spot, same light." · "You've changed more than you remember." · "This doesn't look like it's working for you yet. That's not your fault." · "Come back any time."
- Never: "Oops!", "Awesome!", "Let's go!", "Your AI assistant", "powered by".

---

## 10. Accessibility & quality bar

- WCAG AA contrast on paper backgrounds (check `ink-soft` on `sheet-aged`). Grain overlay must not reduce contrast.
- All verdicts readable without colour (word + shape). All audio has on-screen text.
- Tap targets ≥ 44px; the record seal ≥ 64px; full keyboard support with visible `kohl` focus rings (2px offset).
- Respect reduced motion, dynamic type up to 130% without breaking layouts.
- Test at 360px, 390px, 430px widths and at 1440px desktop presentation.
- Before finishing, take screenshots of every screen (light + dark) into `/docs/screens` and review them against §2. Fix anything that looks generic.

---

## 11. Implementation notes

- Tailwind with a custom theme (colour tokens above as CSS variables for light/dark). Remove default greys from use.
- Build primitives first: `Sheet`, `Diptych`, `InkLine` (voice), `Almanac`, `VerdictMark`, `ContactSheet`, `GuideFrame`, `LabelCard`, `MonoLabel`, `SerifQuote`, `InkButton`, `TextChip`, `MarginNote`, `ThenNowMark`.
- SVG for all marks, ticks, verdict shapes and illustrations; animate with stroke-dashoffset via Framer Motion.
- Paper grain: one small tiled noise asset in `/public/textures/`, applied on `body` via a pseudo-element with `pointer-events: none`.
- Keep the JS light: lazy-load MediaPipe only on camera screens; lazy-load Recharts only on /insights.
