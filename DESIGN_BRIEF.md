# Thrivepal: brief for the design team

You are designing every screen of Thrivepal, a working web app. The product, the flows and the content are decided and built. **The look is entirely yours.**

This brief tells you what the product is, who it's for, what each screen must do, and the rules the content must follow. It deliberately says nothing about colours, type, layout style, illustration style or mood. Don't infer a style from the current build either. Treat the current screens as wireframes that happen to work.

---

## 0. How to work

1. **Research before you draw.** Look for the best of the best, not the nearest app in the category:
   - award-winning product sites and apps (e.g. Awwwards, Apple Design Awards, FWA);
   - the most loved health, fitness and finance apps;
   - editorial and magazine design, games, museum and data-story sites;
   - motion-led brands.

   For each screen, collect what the very best in the world does for that *kind* of moment: a first impression, picking from a catalogue, talking to something, getting a verdict, comparing then and now, a hard "no", letting someone leave gracefully. Cite your references.
2. **Be distinct.** Thrivepal must not look like another generic health app: no stock "wellness" look, no template dashboard, no chatbot clone. Someone should recognise it from one screenshot with the logo hidden.
3. **Motion is part of the product, not decoration.** Design how things arrive, respond, change and leave: page transitions, the "thinking" moment, the answer arriving, then-vs-now reveals, progress over weeks, the opening animation, small rewards. Specify each animation (trigger, duration, easing, what moves), plus a reduced-motion version.
4. **Don't limit yourselves to what exists.** If a screen could do its job better with a different structure, a new interaction or a new visual idea, propose it. Keep the jobs, the content rules (§6) and the flows (§4–5) intact unless you have a strong reason, and say why.
5. **Hand back everything listed in §8.** The engineering side (me, with an AI coding agent) will rebuild the app from your designs.

---

## 1. The problem

Young Indian men buy Man Matters treatments: minoxidil for hair fall, beard serum, anti-dandruff shampoo, energy gummies. Many quit in the first one to three months, before a slow treatment can possibly work. Why:

- **They judge from memory and mood.** At 11 pm, staring at the drain, it "looks worse". Nobody remembers how his hair looked on day one.
- **Normal effects look like failure.** Minoxidil commonly *increases* hair fall in weeks 2–8. A bottle can change tint between batches. Nobody told him.
- **They decide alone, or with bad advice.** A friend says "switch brands", and the other brand is the same drug, so switching restarts the bad weeks. Google says ten different things.
- **Real non-responders are never helped.** Someone who has genuinely given it six months gets no honest "this isn't working, see a doctor". He just leaves angry.
- **Money is felt every month; slow progress isn't.**

## 2. The solution

**Thrivepal is an AI companion for your treatment.** When you start a product, you tell it how things are: a few words in your own language, and, for hair or beard, one photo. From then on it knows:
- your exact product;
- which week you're in;
- what's normal for that week;
- where you started.

Whenever you're worried, you say it the way you'd text a friend ("bhai hair fall has increased, should I switch?"). In seconds you get:

1. **A straight answer**, one of three:
   - this is normal / you're on track;
   - it's too early to tell;
   - talk to a doctor.
2. **Proof from your own history:** your words and photo from your first day next to today, so you judge from where you started, not from memory.
3. **One thing to do next**, said like a companion would: "Keep going. I'll check in with you at week 10." Or "Book a free doctor call." Or "A smaller pack is fine."

It is honest in both directions: it tells you to keep going when that's right, and tells you plainly when something isn't working.

**For Man Matters:** fewer customers lost in the first months, fewer switching to competitors selling the same drug, and genuine non-responders kept through a doctor rather than lost. It's retention earned through honesty, not pressure.

**What Thrivepal never does:**
- count hairs (impossible from a photo; it compares how much scalp shows at the same spot and angle as day one);
- give medical diagnoses;
- show fake reviews or real people;
- use guilt or dark patterns to stop someone leaving;
- claim things it can't know.

Status: a concept built for the Mosaic Fellowship (Mosaic Wellness owns Man Matters). It is **not an official Man Matters product**, and every screen footer says so. It is live and working: accounts, a database, AI, voice and camera.

## 3. Who it's for

**Primary user:**
- Indian men aged about 19–30: students and first-jobbers, often paying with their own money.
- On one or more Man Matters treatments: hair fall/regrowth (most common), beard, dandruff, energy/stamina.
- Anxious, private, a bit embarrassed. Hair loss hits confidence (e.g. "I avoid group photos now").
- Mobile-first, usually at night, often in bed or in the bathroom.
- Speaks English, Hinglish ("baal jhad rahe hain") or Hindi, and types like he texts.
- Not medical-literate. Allergic to corporate or clinical tone and to being sold to.
- Wants someone in his corner who knows his situation, not a form.

**Secondary audiences (they will see the product too):**
- **Evaluators and Man Matters / Mosaic leadership**, arriving cold through "Just looking? See how it works" with a few minutes to understand the product and its potential.
- **Doctors**, who receive a printable one-page set of notes before a free call.
- **Mosaic's product team**, on an internal "For Mosaic" page of aggregate learning.

## 4. Every screen and what it must do

For each screen: its **job**, the **content** that must be there, its **states**, and the **flow** in and out. Everything listed exists and works today. Improve the structure, but don't drop a job.

### 4.0 Opening animation
- Plays on first load of a visit, and again every time the Thrivepal logo is tapped (the logo always goes home).
- About 1–1.5 seconds. Must never block taps, and never hold back a usable screen.
- The brand moment. Design it to be memorable.

### 4.1 Welcome (signed out)
- Job: in 5 seconds, make clear what this is and why it's for me.
- Current line: "Know if your treatment is working."
- Actions:
  - Create a free account (primary);
  - I have an account;
  - **"Just looking? See how it works"**, which opens the guided stories (4.3).

### 4.2 Create account / Sign in
- Name, email, password (8+). Sign in returns you to where you were heading.
- Errors in plain words. Reassure on privacy: your data is private, delete it any time.

### 4.3 Guided stories: "See how it works" (`/story`)
For people who don't have a treatment yet (evaluators especially). This is the product's pitch, told as a story.

- **Picker:** "Pick a story." Three cards, one person and one worry each. Each card shows the person, his treatment and week, the problem in a plain sentence, and his worry in his own words:

| Person | Treatment / week | Worry | Ending |
|---|---|---|---|
| Kabir, 21 | Hair-fall treatment, week 5 | "More hair is falling. Is it making it worse?" | Normal for week 5; keep going, check-in at week 10 |
| Rohan, 24 | Hair-fall treatment, week 20 | "Five months. Nothing has changed." | An honest "this isn't working"; free doctor call |
| Arjun, 22 | Energy capsules, week 8 | "Is this even worth ₹1,000?" | He has improved since he started; a smaller pack is fine |

  Plus "Skip the story and look around" and "Back".

- **Each story has 14–15 steps, one idea per step.** It stays with one person; nobody new appears mid-story.
  1. **His night:** what he sees, what he's afraid of (Kabir: more hair in the drain than ever).
  2. **The stakes:** what he paid. The real Man Matters product page is shown (credited screenshot).
  3. **He texts a friend**, who gives confident wrong advice (Kabir → Rohit: "bro switch to Triya, just switch"). Shown as a chat.
  4. **Now he's more confused:** the internet says something different on every page. Shown as search results.
  5. **"This is where Thrivepal comes in."** An AI companion for your treatment. On his first day he took one photo and said how he felt, so it knows where he started.
  6. He opens Thrivepal (it greets him by name, knows his week).
  7. He types what he texted his friend, in his own words.
  8. (Hair stories) Thrivepal asks for one photo at the same angle as his first day.
  9. **The real, working app.** The visitor taps "See answer" themselves.
  10. **Thrivepal replies**, shown as Thrivepal speaking, with the answer highlighted in the real app.
  11. His first day next to today, highlighted: same spot, same angle.
  12. What happens next ("Keep going. I'll check in with you at week 10." / "Book a free doctor call"). The visitor taps it.
  13. What he does next, and what he texts his friend back ("not switching bro, it's normal at week 5 💪").
  14. **Without Thrivepal vs with Thrivepal**, side by side: what would have happened (he switches, restarts the bad weeks, gives up, the money is gone) against what happens now (he knows, keeps going, gets a fair chance, stays a customer). The emotional contrast must be obvious.
  15. **"Try it with your own treatment."** Free and private. Create an account / Pick another story / Look around his app.

- Steps 9–12 run **inside the real app**, with a guide that points at one thing at a time and never covers what it's pointing at.
- Controls: back/next, keyboard arrows, swipe, Esc to leave. Progress shows; the place lives in the URL (reload, Back and Forward all work). Also "All stories", "Skip to the end" and "Exit".
- **Narration:** optional natural-voice narration with captions. Never robotic or device voices. The audio files aren't recorded yet; design the control and the caption anyway.
- Messages and search results are labelled "made up for this story". Credits for photos.

### 4.4 Setup (first treatment) and "Add a treatment"
- **Step 1, your product.** The real Man Matters catalogue (50 treatment products, each with its own product photo, name and price):
  - search, plus concern filters (Hair fall & regrowth · Beard · Dandruff · Energy & stamina);
  - "Show all" per concern;
  - products he already has are marked "Added";
  - "Scan your pack instead" (camera reads the label);
  - footnote: skin and fitness products aren't covered yet.
- **Step 2, when did you start?** This week / 2–4 weeks / 1–3 months / 3+ months / pick a date. A rough guess is fine, and it can never be in the future.
- **Step 3, what's bothering you most right now?** Talk (mic), type, or tap chips. This becomes his "first day" baseline. If it contains a red flag (self-harm or a medical emergency), only the safety card shows (4.9).
- **Step 4 (hair, beard and scalp products), one photo now "so you can compare later".** A guided camera checks light, steadiness and angle before the shutter enables. Upload and skip are allowed.
- **After the first treatment:** Home says "Added X. Using anything else from Man Matters? Add it too." Adding another runs the same steps with a Cancel option. **People are often on 2–3 products at once.**

### 4.5 Home (the main screen)
- **Greeting** by name and time of day. "You're on 2 treatments." / "Here's where you are."
- **Your treatments:** every product he's on, each with its photo, week number and progress through the course. One is "showing"; tap another to switch. Plus "Add a treatment".
- **Today, for the treatment showing:**
  - **Next check-in:** "Week 10 · in 5 weeks. I'll be here." When that week comes, Home opens with "It's week 10, time for the check-in I promised at week 5. Has anything changed?"
  - **Refill:** "About 12 days left", or "Order soon, delivery takes a few days", or, if no order was ever logged, "When did you last order?" Leads to Reorder.
  - **Last answer:** its headline, or "Nothing asked yet".
- **Where you are:** product name, the big week number, a progress line through the treatment's phases (e.g. minoxidil: starting 0–2 · shedding window 2–8 · settling 8–16 · visible change 16–24 · maintenance), and one plain line on what's normal now ("You're in weeks 2–8. More hair fall is common at this stage."). His first-day words, with his first voice note if he recorded one.
- **"How's it going?":** the heart of the app.
  - **Tap to talk** (Whisper speech-to-text; English, Hinglish or Hindi) or type.
  - Chips per product, e.g. More hair fall · No change yet · Sticky, dry or itchy · Is it worth the money? · Something else.
  - One primary button: "See answer".
- **Examples** (a sample person opened from the stories or "look around") show a slim banner: "Example: Kabir, 21 · Try another · Exit". No account needed; nothing is saved.

### 4.6 Follow-up, only when it changes the answer
At most one short step between the question and the answer. Each has its own screen state:
- **Which side effect?** (sticky / itch / facial hair …), then "Is any of this happening too?" (warning signs).
- **Rumour:** which claim did you read.
- **Worth it:** a quick question about how things have changed.
- **Photo:** same angle as his first photo (a ghost overlay of the first photo to line up with), a scalp close-up (dandruff), or the bottle label (batch, expiry, colour). Always skippable.
- **Bottle:** two quick yes/no questions (has the smell changed? the texture?).

### 4.7 Thinking
- Short (typically 1–3 s, at most about 10 s). Honest status lines: "Checking…", "Comparing your photos…", "Reading the label…".
- This moment decides whether he trusts the answer. If AI is slow or down, a rule-based answer still arrives, and a small note says AI is limited right now.

### 4.8 The answer (`/answer/:id`)
- **The verdict as a plain sentence**, never by colour or icon alone:
  - on track — "This is normal for week 5." / "Your bottle is fine to use." / "You've improved since you started.";
  - too early — "Too early to tell. Check again at week 4.";
  - talk to a doctor — "This doesn't seem to be working. Talk to a doctor."
- **Your first day | Today, side by side:** his words then and now; photos then and now (same spot and angle); and one measurement line that always states its confidence ("Left temple: about the same as on your first day. Fairly sure."). Never a hair count.
- **Why:** at most two sentences.
- **What happens next:** one action.
  - **Keep going:** said as a plan, "Keep going. I'll check in with you at week 10. You don't have to decide anything today." Button: "Okay, I'll keep going".
  - Doctor: "Book a free doctor call".
  - Refill: "Check my refill".
  - Tips: "Show what helps" (expands).
  - Bottle: "Report this batch", then "Reported. 2 other reports this week."
- **Listen** (read aloud, natural voice), and "Ask something else".
- Works offline: if the network is gone, the answer still appears on Home.

### 4.9 Safety card
- If he mentions a medical emergency or self-harm (in any language), nothing else shows. Calm and direct, with big call buttons: Tele-MANAS 14416 (free, all day) and 112.
- No branding flourishes, no animation that delays it.

### 4.10 Refill (`/decide?mode=refill`)
- "Reorder [exact product]?" Shows his week and days left.
- The product's photo, name and price on manmatters.com.
- **"Reorder on Man Matters"** opens that exact product page in a new tab. Then: "Man Matters is open in a new tab. Your new pack counts from today." With Undo.
- Also:
  - "I just got a new pack";
  - "Choose a smaller pack there" (when one exists);
  - "Not sure it's worth it" (asks the worth question on Home);
  - "I want to stop".
- With several treatments: a switcher for which one.

### 4.11 "I want to stop" (`/decide?mode=stop`)
Never guilt, never a hidden cancel.
- "What's making you stop [product]?" Any answer is fine. Reasons:
  - I'm not seeing results;
  - A side effect;
  - It isn't working for me;
  - Money;
  - I don't need it any more;
  - Something else (free text).

Each reason leads to the one path that genuinely helps:

| Reason | What he sees |
|---|---|
| Not seeing results, before the fair week to judge | "Week 2 is too early to judge. If it's going to work for you, it usually shows from week 16. That's 14 weeks away. Stop now and you won't find out." Okay, I'll keep going / Stop anyway |
| Not working, past the fair week | "This doesn't seem to be working. That's not your fault." Book a free doctor call |
| Side effect | Tips for each known effect, plus a doctor option |
| Money | Respect it: what matters most, the smaller pack, and Pause for now |
| Need over | "Glad it helped." Optionally, what worked |
| Switching brand | The fact that it's usually the same drug, and that switching restarts the bad weeks |

- "Okay. Take care. Your photos and notes stay in your account if you come back."

### 4.12 Free doctor call (`/doctor-summary/:id`)
- "Talk to a doctor, free. The doctor reads these notes before your call." Book a free doctor call, then confirmation (simulated).
- **Notes for the doctor:** a printable one-pager (A4 / PDF) with:
  - when he started, in his words;
  - photos (first vs latest);
  - symptoms reported;
  - previous answers;
  - in his words, today;
  - questions he wants to ask.

  Footnote: self-reported, not a diagnosis.
- Two readers: him, and a doctor.

### 4.13 Past answers and My photos
- **Past answers:** every answer for the treatment showing, with its week, date, headline and what he asked.
- **My photos:** all his photos by week, plus a drag-to-compare (wipe) between the first and the latest at the same angle.

### 4.14 Your account
- **Member card** (the hook that makes him want to stay):
  - "Member since 1 December 2026 · N days";
  - a motivating line that is always true: "Week 3 of Growmax. 13 more weeks to week 16, when it's fair to judge." Or, once there are 20+ members: "You're in the top X% of Thrivepal members for sticking with a treatment."

  Propose more honest hooks: streaks of check-ins, milestones reached, "weeks you stayed when it was hard".
- **Your treatments:** a list with start date and week; tap one to open it. Plus "Add a treatment".
- **Stored in your account:** treatments, answers, photos.
- Name; change password (current + new, 8+, show/hide, live length check); sign out; delete account (with confirmation).

### 4.15 Settings & privacy
- **Your treatments:** fix each start date (never in the future); weeks and answers follow it.
- **Your data:** photos (n), voice notes (n), answers (n), each linking through. A plain statement of where data lives and which AI providers see what. No ads, no tracking.
- **Settings:**
  - read answers aloud;
  - **discreet mode** (hides product names everywhere and covers photos until tapped; for using the app in public);
  - answer language (English · Hinglish · हिंदी);
  - light / dark.
- **Delete everything**, with a clear confirmation.
- **For testing:** move time forward (+1 week / +4 weeks / reset) and set the delivery time. Needed for demos; keep it, visually separated.

### 4.16 Menu
Grouped:
- **This treatment:** Past answers · My photos · Refill · I want to stop.
- **Your treatments:** each one with its week (switch) · Add a treatment.
- **You:** Your account · Settings & privacy · About.

The top bar always shows the treatment showing and its week (or just "Week N" on small screens, and "Your treatment" in discreet mode).

### 4.17 About
- Not medical advice; not an official Man Matters product.
- In an emergency: 112 / Tele-MANAS 14416.
- Where the facts come from (fixed rules per product; not yet reviewed by a doctor; sources listed per product).
- The example people aren't real.
- Link to "For Mosaic".

### 4.18 For Mosaic (`/insights`, internal)
- Aggregate learning for Mosaic's product team. Seven panels:
  1. when people worry (by week and type);
  2. why people stop;
  3. stayed after more hair fall;
  4. sent to a doctor;
  5. batch reports;
  6. days without treatment;
  7. stories started vs finished.
- Charts must be readable at a glance and honest (no truncated axes, labelled units).

### 4.19 Other states
Design all of these:
- loading (account loading, thinking);
- empty (no answers, no photos);
- offline;
- AI limited;
- camera or mic permission (ask, denied, unavailable);
- errors;
- 404;
- signed out on a signed-in page;
- the "Added X" confirmation;
- the week-N check-in banner;
- the toast after reporting a batch.

## 5. Key flows (end to end)

1. **Evaluator:** Welcome → "See how it works" → pick a story → 15 steps (taps the real app twice) → "Try it with your own treatment" → Create account.
2. **New user:** Create account → product (catalogue) → start date → what's bothering you → photo → Home → "Added X. Using anything else?" → Add another.
3. **The 11 pm worry:** Home → talk or type → (one follow-up or one photo) → thinking → answer → "Okay, I'll keep going" → Home shows the next check-in.
4. **The honest no:** week 20, "nothing is changing" → same-angle photo → "This doesn't seem to be working. Talk to a doctor." → doctor notes → book a free call.
5. **Refill:** Home tile or menu → Reorder on Man Matters (product page) → back, with the pack logged.
6. **Leaving:** menu → I want to stop → reason → the one helpful path → stop anyway, or stay.
7. **Several treatments:** switch from the Home strip, the menu or Account. Everything (Home, answers, photos, refill, stop) follows the one showing.
8. **Return visit at the promised week:** the check-in banner on Home.

## 6. Content and behaviour rules (not visual, but non-negotiable)

**Voice and words**
- Thrivepal speaks like a companion who knows him. Short sentences, plain words.
- A tired 21-year-old must understand every line. Hinglish is welcome; English words stay English.
- **Banned in anything the user sees:** journey, doubt, baseline, signal, nudge, insight, verdict, persona, moment, "day one", "then & now".
- Honest in both directions. "Too early to know" is a fine answer.

**Honesty**
- Never count hairs. Never a hair-loss "stage" from a photo. Always state confidence.
- No real people, faces, customer reviews or testimonials. Example people are drawn or illustrated, never photographed.
- Don't claim Man Matters services that can't be verified. The free doctor call is Thrivepal's step.
- No guilt, countdowns or fake scarcity, and no hiding the way out.

**Product photos**
- Man Matters' own photos come from manmatters.com, credited and linked back.
- The footer on every screen: "Not medical advice · Concept built for the Mosaic Fellowship, not an official Man Matters product."

**Privacy feel**
- Private by default. Discreet mode must make every screen safe to open on a bus.

**Accessibility (WCAG 2.2 AA; tested automatically)**
- Meaning never by colour alone.
- Contrast AA in light and dark.
- Touch targets at least 44 px.
- Full keyboard use, visible focus, focus moved to each new screen's title.
- Captions for anything spoken.
- `prefers-reduced-motion` respected everywhere, with a designed alternative for every animation.

**Performance**
- The first useful screen in about 1 s on a mid-range Android over 4G. Every tap responds visibly within 100 ms.
- Heavy animation must not delay content. The app is a website (Next.js), not a native app.

**Languages and scripts**
- English, Hinglish and Hindi (Devanagari) must all look right, including long Hindi strings.

**Theming**
- Light and dark.
- Product categories (hair, beard, dandruff, energy) may be colour-coded. Your choice, but they must stay distinguishable without colour.

## 7. Platforms

- Responsive web: phone first (360–430 px wide), tablet, and desktop (up to about 1440 px).
- On desktop it's a full-width website, not a phone frame.
- Printable doctor notes (A4).

## 8. What to deliver

For **every screen and state in §4** (including the stories' 15 steps × 3 people):
1. **Designs at phone (390 px) and desktop (1440 px)**, light and dark, plus discreet mode where it changes anything.
2. **Motion spec** for each screen: entrances, transitions between screens, feedback on taps, the thinking moment, the answer reveal, then-vs-now, progress, the opening animation and its replay on the logo. Give durations, easing and sequencing, a reduced-motion version, and prototype videos or Lottie/Rive files where possible.
3. **Design system:**
   - tokens (colour, type scale, spacing, radius, elevation, motion) as JSON or CSS variables;
   - components with all their states (default, hover, pressed, focus, disabled, loading, error);
   - icons and illustration assets (SVG, or Lottie/Rive for animated ones);
   - fonts with licences.
4. **Illustrations for the example people** and the story moments (no realistic faces), plus the phone, chat and search scenes used in the stories.
5. **Your inspiration board**, with what you took from each reference and why.
6. **Rationale** for anything you changed in structure or flow (§0.4).

Exports: Figma (or similar), with frames named by screen and state as listed in §4, so the build can follow them one to one.
