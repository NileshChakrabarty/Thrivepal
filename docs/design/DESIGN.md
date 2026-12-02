# docs/design/DESIGN.md v2 — Thrivepal
### Replaces the previous docs/design/DESIGN.md entirely. Where this conflicts with PRD.md §13 or earlier instructions, this wins.

> **For the coding agent:** Two changes from v1. (1) **Website first:** design for a laptop screen (1280–1600px wide) first, then make it responsive down to mobile. No phone frame on desktop. (2) **Colourful and vibrant:** replace the paper/ink look and any dark default with a bright, warm, confident palette. Keep everything simple: one question per screen, one primary action, plain words (see the copy rules already given).

---

## 1. Feeling

Bright, warm and encouraging, like a good friend who's genuinely glad you showed up. Confident colour, big friendly type, soft rounded shapes, playful but never childish. A worried man opening it at night should feel *lighter*, not lectured.

Three words: **Warm. Clear. Alive.**

## 2. Still banned (so it doesn't look like a generic AI product)

- Purple/violet/blue-to-pink gradients, neon glows, aurora/blob backgrounds, glassmorphism.
- Sparkle icons, "AI-powered" badges, robot/brain icons, chat-bubble layouts, typing dots.
- Dark mode as the default. (Light is the default. Dark mode can exist as a setting, nothing more.)
- Grey-on-grey default Tailwind/shadcn styling.
- Stock photos of people. Before/after transformation imagery.
- Emoji in UI copy.

Vibrant ≠ gradients. Use **flat, solid colour blocks** with confident contrast.

## 2a. Story imagery (the guided example at `/story` only)

The bans above stay. The story may also use:
- **Photos of objects, places and moments without identifiable people** (a drain, a calendar, a street at dawn). Hands are fine if no face shows. Open-licence illustrated people (CC0) are fine.
- **Sources:** Unsplash, Pexels or CC0 only; downloaded and self-hosted in `public/story/img/`, never hotlinked; every image listed in `public/story/CREDITS.md` and in the story's "Photo credits".
- **Never:** faces, scalps or hairlines as a condition, before/after pairs, anything implying a medical result, Man Matters or Mosaic products/logos/website imagery, AI-generated people, watermarks.
- **Treatment:** each photo sits in a solid brand-colour block with the 2px ink outline and 28px radius, as a flat duotone (greyscale multiplied onto the block colour). No gradients, glows or blur. At least half the chapters use flat SVG illustrations instead of photos.
- **Budget:** ≤ 1400 px wide, ≤ 150 KB each, ≤ 1.5 MB for the story; real `alt` text.
- **Man Matters' own product page** may appear as a screenshot (cropped only, full colour, not restyled) to show where the customer bought the product, credited as "Screenshot of manmatters.com, <date>". Never their model photos, customer reviews or anyone's words; never Man Matters branding on Thrivepal's own UI.

## 3. Colour

Base:
| Token | Hex | Use |
|---|---|---|
| `cream` | `#FFF8EE` | Page background |
| `white` | `#FFFFFF` | Cards |
| `ink` | `#1C1A26` | Text |
| `ink-soft` | `#5C5870` | Secondary text |
| `line` | `#EFE6D8` | Borders |

Brand colours (use as solid blocks, illustrations, chips, section backgrounds):
| Token | Hex | Role |
|---|---|---|
| `marigold` | `#FFB020` | Primary brand colour, main buttons, highlights |
| `tomato` | `#FF5A3C` | Energy, accents, "Tap to talk" when recording |
| `teal` | `#00A6A6` | Calm sections, links |
| `cobalt` | `#2F5BFF` | Secondary accents, focus rings |
| `lime` | `#B8E04A` | Small cheerful accents |
| `blush` | `#FFD6C9` | Soft background blocks |
| `sky` | `#CDEBFF` | Soft background blocks |
| `mint` | `#D4F5E4` | Soft background blocks |

Answer colours (must stay meaningful and consistent):
| Answer | Strong | Soft background |
|---|---|---|
| This is normal | `#1FA463` | `#DFF7EA` |
| Too early to tell | `#E89B00` | `#FFF1D1` |
| Talk to a doctor | `#2F5BFF` | `#E3EAFF` |
| Safety card (only) | `#D92D20` | `#FDE7E5` |

Rules:
- Each screen gets **one dominant colour block** (e.g. a big marigold panel on the setup screens, a mint panel for "This is normal"). Don't use every colour on one screen; max 1 strong + 1–2 soft per screen.
- Product categories have a colour each, used on product tiles and the header chip: hair `marigold`, beard `tomato`, energy `cobalt`, dandruff `teal`.
- Text on colour must pass WCAG AA (use `ink` on marigold/lime/soft colours; white on cobalt/teal/tomato/answer-strong colours).

## 4. Typography

- **Headings:** a bold, friendly display face with character: *Bricolage Grotesque* (preferred) or *Space Grotesk* / *Clash Display*. Weight 700–800, tight letter-spacing (−1%).
- **Body / UI:** *Plus Jakarta Sans* or *DM Sans*, 17/27 body on desktop, 16/24 on mobile.
- **Numbers (weeks, counts, dates):** same body font with tabular numbers. No mono, no serif.
- **Hindi:** *Mukta* or *Hind*.
- Desktop scale: Hero question 56/60 · H1 40/46 · H2 28/34 · Body 17/27 · Small 14/20. Mobile: 36/40 · 30/36 · 22/28 · 16/24 · 13/18.

## 5. Shape, depth & illustration

- Big rounded corners: cards 28px, buttons and chips fully rounded (pill).
- Depth from colour, not blur: flat cards with a crisp 2px `ink` offset shadow on key cards (`box-shadow: 4px 4px 0 #1C1A26`) for a friendly, tactile "sticker" feel. Use it on the main question card and the answer card only.
- Illustrations: flat, bold, simple shapes in the brand palette (a smiling sun-like blob, a comb, a drain, a bottle, a calendar), thick 2.5px ink outlines, no gradients. Generate as inline SVG. No faces with realistic detail.
- Icons: Lucide, 2px stroke, 22px.

## 6. Website layout (desktop first)

### 6.1 Global
- Full-width site, content max-width 1200px, centred, 32px side padding.
- Simple top bar: **thrivepal** wordmark (heading font, lowercase, a small marigold dot over the "i") on the left; on the right, the product chip ("Minoxidil 5% · Week 5") once set up, and a menu button (My photos, Past answers, Refill, I want to stop, Settings & privacy, About).
- Example mode: a slim **marigold bar** across the very top: "Example: Kabir, 21 · week 5 of minoxidil · Try another · Exit".
- Footer: small text: "Not medical advice · Concept built for the Mosaic Fellowship, not an official Man Matters product · About".

### 6.2 Setup screens (first visit)
- A large, centred card (max-width 760px) on the cream page, with a **solid colour panel** on its left third (marigold for step 1, sky for step 2, blush for step 3, mint for step 4) holding a bold illustration and the step number ("1 of 4").
- Right two-thirds: the question as a big heading, one short line, then the options.
- Product tiles: large rounded cards in a 3-column grid, each with its category colour, an illustration of the product and its name. Hover: lift 2px and show the ink offset shadow.
- Chips (e.g. "2–4 weeks ago"): big pills, 52px tall, easy to click.
- "Just looking? See an example" as a clear secondary button under the tiles (not hidden small text), since evaluators will want it.

### 6.3 Home
Two columns on desktop (stack on mobile):
- **Left (40%) – "Where you are":** a soft-coloured card (category soft colour) with the product name, a big "Week 5", a simple colourful progress strip of the treatment weeks with the current week marked by a bold dot, and one plain line ("You're in weeks 2–8. More hair fall is common at this stage."). Below it, a small "Before" card showing what he said when he started, with a play button if there's a voice note.
- **Right (60%) – "How's it going?":** the main card with the ink offset shadow. Huge heading "How's it going?", a large round **Tap to talk** button (marigold, mic icon; turns tomato with a simple pulsing ring while recording, and shows a live bar-style sound level in brand colours), a text box ("Or type here…") and chips below (More hair fall · No change yet · Sticky, dry or itchy · Is it worth the money? · Something else).
- Nothing else on Home.

### 6.4 Answer
- Replaces the right column in place (no new page needed on desktop), with a smooth slide/fade.
- Top: a full-width coloured banner in the answer's soft colour with the answer as a big heading in plain words ("This is normal for week 5.") and a small coloured icon (check, clock or stethoscope).
- **Your first day / Today:** two side-by-side cards (soft colour, then white), with quotes, photos if any, and one measurement line ("Left temple: about the same as on your first day. Fairly sure."). Never a hair count.
- **What happens next (keep going):** a plan in the companion's voice — "Keep going. I'll check in with you at week 10." — with "Okay, I'll keep going". When that week comes, Home opens with the check-in.
- **Why:** max 2 sentences.
- One big primary button in the answer's strong colour (e.g. "Check again at week 10", "Book a free doctor call"), and an "Ask something else" text link.
- "Listen" button to hear the answer.
- The left "Where you are" column stays visible so he always knows his week.

### 6.5 Camera steps
- Opens as a large modal on desktop (webcam) with a simple coloured outline guide, three small checks ("Good light", "Hold steady", "Right angle") that turn green, and a big "Take photo" button. Always show "Upload a photo instead" (important on laptops) and "Skip".

### 6.6 Other screens
- Past answers: a simple colourful list of cards (date, week, answer colour dot, headline).
- My photos: a grid with a Before/Now slider comparison.
- Doctor summary: clean, white, printable; colour only in the header strip.
- Safety card: plain, red-accented, big call buttons, nothing else.
- Insights (Mosaic, hidden from user navigation): bright, simple bar charts in brand colours on white cards.

## 7. Motion

- Friendly and quick: 150–250ms, ease-out, a tiny overshoot on button presses (scale 0.97 → 1).
- Answer reveal: banner slides down, Before/Now cards pop in one after the other (80ms stagger).
- Recording: pulsing ring + live sound bars. Loading: three bouncing coloured dots are banned (typing-dots look); instead a short line "Checking…" with a moving marigold progress bar.
- Respect `prefers-reduced-motion`.

## 8. Responsive

- Breakpoints: ≥1280 desktop (primary), 768–1279 tablet (columns narrower), <768 mobile (stack: Where you are becomes a compact top strip; the question card fills the screen).
- Test at 1440×900, 1280×800, 1024×768, 390×844.

## 9. Accessibility

- AA contrast everywhere (check every text-on-colour pair).
- Answers never rely on colour alone (heading text + icon).
- Keyboard: Tab order follows the visual order; Space/Enter starts recording; visible cobalt focus rings.
- All audio has on-screen text; mic and camera always have a typing/upload alternative.

## 10. Implementation notes

- Tailwind custom theme with the tokens above as CSS variables; light theme default.
- Remove the paper texture, serif and mono fonts, ink-line voice trace and almanac ruler from v1.
- Primitives: `QuestionCard`, `TalkButton`, `ChipRow`, `ProductTile`, `WhereYouAreCard`, `ProgressStrip`, `AnswerBanner`, `BeforeNow`, `PrimaryButton`, `ExampleBar`, `CameraModal`, `TopBar`.
- Before finishing, screenshot every screen at 1440×900 and 390×844 into `/docs/screens` and check them against §2 and §3.
