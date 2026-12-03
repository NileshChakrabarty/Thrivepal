# Thrivepal: the idea, the hypothesis and the solution

**In one line:** Thrivepal sits next to a Man Matters treatment. When a customer starts to doubt it ("my hair fall has increased", "is this even working?", "my bottle turned yellow", "is this worth ₹1,000?"), he asks and gets one honest, personal answer in seconds. The answer compares him to his own starting point and to where he is on the product's real timeline, and it ends with one clear next step.

Live: https://thrivepal.vercel.app · Built for the Mosaic Fellowship Builder Challenge. A concept, not an official Man Matters product.

---

## 1. The problem

Treatments like minoxidil take **4–6 months** to show results, but most decisions to quit happen in **months 1–3**. Customer conversations showed that people don't quit at random. They quit at a specific **moment of doubt**, decide alone, and judge from memory:

| Moment | What he thinks | What is usually true |
|---|---|---|
| In the shower, week 3 | "More hair is falling. It's making it worse." | Extra shedding in weeks 2–8 is a known, temporary effect of minoxidil |
| In the mirror, day 20 | "Barely any change. Not worth ₹1,000 a month." | Visible change isn't expected yet |
| Sticky scalp every morning | "I can't live with this." | Common, and usually fixed by how and when he applies it |
| A Reddit post or Instagram reel | "Alcohol-based works better, I'll switch brands." | Often the same drug, and switching restarts the shedding phase |
| Bottle turned yellow | "Is it spoiled? Is it safe?" | A slight tint is usually normal; a dark colour, a new smell or an expired bottle is not |
| Refill payment | "More energy? Negligible for the price." | He has forgotten how he felt at the start |
| Day 90 | "Used it every day, nothing changed, nobody ever asked." | He may genuinely not be responding, and needs a doctor, not another brand |

**Three root causes:**
1. **People can't see slow change.** They forget their starting point, so they compare today against hope rather than against where they began.
2. **Nobody is there at the moment of doubt.** The brand is loud at purchase and silent afterwards.
3. **People who genuinely aren't responding go unnoticed.** They quietly cycle through brands, convinced nothing works.

**Problem statement.** Young men on Man Matters treatments give up in the first 1–3 months, before the treatment can work. They have no reliable way to tell whether it's working, and no one is with them when doubt hits. They read normal effects as failure and leave, often for a competitor selling the same drug. Meanwhile the ones who truly aren't responding are never routed to a better plan.

---

## 2. Who it's for

- **Primary:** Indian men aged 19–32 using a Man Matters product for hair loss, beard, energy or dandruff. Price-sensitive (often students) and private about the condition. Most found the brand through Instagram reels, use WhatsApp voice notes, and speak English or Hinglish.
- **Secondary:** a Man Matters doctor, who receives a ready summary when a customer needs one, and the Mosaic team, who see anonymised patterns.

---

## 3. The hypothesis

> **If** a customer gets an honest, personal answer **at the moment of doubt**, one that compares him with his own starting point and with where he is on the product's real timeline, **then** fewer customers will quit in months 1–3 before the treatment can work, **and** those who truly aren't responding will reach a doctor instead of switching brands.

It breaks into four testable parts:

| # | Sub-hypothesis | What would show it's true |
|---|---|---|
| H1 | Most early quitting is caused by normal effects being misread (shedding, slow change, side effects, rumours), not by the product failing | Most questions asked in weeks 0–12 end in "This is normal" or "Too early to tell" |
| H2 | A plain answer framed by **his own** starting point is more convincing than brand claims | Customers who get an answer continue (refill) more often than similar customers who don't |
| H3 | Honesty earns trust: telling a non-responder "this doesn't seem to be working, talk to a doctor" keeps him with the brand rather than losing him | Customers told "talk to a doctor" book the free consult and stay with Man Matters, instead of buying a competing brand of the same drug |
| H4 | Being asked costs Man Matters nothing, and the questions themselves are valuable data | Which weeks, products and batches cause doubt and quitting becomes visible, without surveys |

---

## 4. The solution: what we built

### The experience

1. **Setup, about 30 seconds, once.** Pick the product (or scan the pack), say when you started, say what's bothering you (talk, type or tap), and take one photo for hair or beard. That becomes **"when you started"**, the only fair comparison later.
2. **Then it stays quiet.** No daily tasks, streaks or nagging.
3. **Home: "How's it going?"** A big **Tap to talk** button, a text box and a few one-tap chips ("More hair fall", "No change yet", "Sticky, dry or itchy", "Is it worth the money?"). Beside them, **"Where you are"**: Week N on a coloured strip of the product's phases, with one line on what's normal right now.
4. **It asks for a photo only when a photo can change the answer.** In weeks 2–8, more hair fall is normal whatever the count, so it doesn't ask. A bottle question asks for a photo of the bottle.
5. **The answer is one card:**
   - a headline sentence ("This is normal for week 5." / "Too early to tell. Check again at week 10." / "This doesn't seem to be working. Talk to a doctor.");
   - **Before / Now**: his own words and photo from the start next to today's;
   - **Why**, in at most two sentences;
   - **one** button that does the next step (check again at week N, book a free doctor call, show what helps, report this batch);
   - "Ask something else", and "Listen" to hear it read aloud.
6. **Refill and "I want to stop".** At refill time: "Reorder?", with a smaller pack and an "I'm not sure it's worth it" option. Choosing to stop asks for one of six reasons, and each gets its own path. For example, "it's not working" leads to a doctor, and "a friend says another brand is better" leads to the honest answer about that brand.
7. **Doctor summary.** When the answer is "talk to a doctor", a clean one-page summary (product, weeks, what changed, photos) is ready to print or share, along with a "book a free doctor call" button.
8. **Safety first.** If he mentions chest pain, a racing heart, dizziness, swelling or self-harm, in English, Hinglish or Hindi, typed or spoken, he sees **only** a safety card with 112 or Tele-MANAS (14416).
9. **Four examples, no sign-up needed.** Kabir, 21 (week 5 of minoxidil, more hair fall), Arjun, 22 (energy capsules, is it worth it?), Rohan, 24 (week 20, nothing changing) and Dev, 23 (bottle turned yellow). Each reaches its answer in two taps, so anyone can see the idea in 30 seconds.

### Why each part exists

| Root cause | Principle | What Thrivepal does |
|---|---|---|
| Can't see slow change; forgets the start | His own starting point is the only fair comparison | Captures "when you started" once; every answer shows Before / Now in his own words and photo |
| Nobody is there at the moment of doubt | Pull, not push: be there when he asks | One big "How's it going?" with no reminders; an answer in seconds by voice, text or a tap |
| Uncertainty hurts more than bad news | Every question ends in a clear verdict | Three outcomes only: normal / too early / talk to a doctor, plus one next step |
| Normal effects read as failure | Framing: expected effects feel like progress | "Where you are" shows the product's phases; answers explain the effect for **his** week |
| Rumours drive brand switching | Answer the claim before he switches | Evidence notes for known claims and the cost of switching ("switching would restart the shedding phase") |
| Non-responders go unnoticed | Honesty builds trust | At the judging week, if nothing changed, it says so plainly and routes him to a doctor with a summary |
| Stigma and privacy | Discreet by design | Discreet mode hides product names and covers photos; no names on screen; typing is always possible |

### What it deliberately is **not**

No streaks, badges or scores. No "hair score out of 100". No comparison with other people. No general chatbot. No upselling beyond the one honest next step. No diagnosis. No fear, guilt or false urgency: retention has to come from being right.

---

## 5. How it works

### The answer is decided by rules, not by AI

The verdict comes from fixed, testable rules (R0–R12, first match wins), applied to:
- the week;
- the product's timeline: phases, normal windows for effects, and the week when it's fair to judge;
- the kind of question;
- any measurements (a same-angle photo compared with the first one, what the bottle label says).

| Rule | When | Answer |
|---|---|---|
| R0 | Red-flag symptom or self-harm | Safety card only |
| R1 / R2 | Bottle: expired, dark, smell or texture changed / otherwise | "Don't use this bottle." / "Your bottle is fine to use." + report the batch |
| R3 / R4 / R5 | More hair fall: inside the normal window / a big spike outside it / outside it otherwise | Normal / talk to a doctor / too early, count again in 4 weeks |
| R6 / R7 / R8 | No change: before the judging week / after it, photos the same / after it, photos better | Too early / talk to a doctor / it's slowly working |
| R9 | Side effect: known and mild / with warning signs | What helps / talk to a doctor |
| R10 | "Is it worth it?" | Based on his own progress and week |
| R11 | Something he read online | The evidence answer + what switching would cost |
| R12 | Anything else | Too early to tell |

**AI only writes the wording,** and only within strict limits: no promises, no diagnosis, at most two sentences, his quotes copied word for word, and never contradicting the rule. If AI is slow or unavailable, a written template is used, so **the answer is the same either way.** The rules have unit tests at every boundary week for every product.

### Products are data, not code

Each product (Minoxidil 5%, Biotin gummies, Beard minoxidil, Energy capsules, Anti-dandruff shampoo, Anti-hair-fall shampoo) is a **product card**. A card holds:
- the course length and the week when it's fair to judge;
- its phases and what's normal in each;
- its common effects, with their normal windows and doctor triggers;
- tips, known rumours with evidence-based answers, and a cheaper "essentials" option.

Adding a product means adding a card, not writing code.

### Seeing and hearing

- **Photos:** a guided camera checks light, steadiness and angle before the shutter enables, and lines new photos up with the first one. Vision AI reads bottle labels (product, batch, expiry, colour) and compares a new photo with the first one from the same angle: more, the same or less scalp showing. Hair can't be counted reliably from a photo, so it never gives hair counts or "stages" for the scalp itself, and always states how sure it is.
- **Voice:** speech-to-text handles English, Hinglish and Hindi. Answers can be read aloud.
- **Free AI providers with fallbacks:** Gemini for photos, Groq for wording and Whisper speech-to-text, OpenRouter as a backup. A busy provider is skipped automatically, and if every provider fails, the app still answers with its built-in wording.

### Accounts and data

People sign up with email and password. Their records sync to their account, so they can see them on any device, and the app still works offline.

```mermaid
flowchart LR
  subgraph Phone["Browser / phone"]
    UI[Screens] --> R[Answer rules R0–R12]
    UI --> C[(Local copy<br/>works offline)]
  end
  C -- "changes sync" --> S[/Sync API/]
  UI -- "sign up / sign in" --> A[/Auth/]
  UI -- "words, photos" --> AI[/AI routes/]
  A --> DB[(Postgres<br/>users · treatments · answers · photos)]
  S --> DB
  S --> F[(Private file store<br/>photos · voice notes)]
  AI --> P[Gemini · Groq · OpenRouter]
```

- **Data:** Neon Postgres holds users, sessions and every record. Photos and voice notes sit in a private Vercel Blob store and are only ever sent back to their owner.
- **Privacy:**
  - every request is checked against the signed-in user;
  - signing out clears the device;
  - "Delete everything" and "Delete my account" remove the server data and files too;
  - examples never leave the device.
- **Stack:** Next.js on Vercel, Clerk (sign-in, Google), Drizzle ORM, Neon Postgres, Vercel Blob, MediaPipe in the browser.

---

## 6. Why this matters to Man Matters and Mosaic

- **Retention that's earned.** Keeping customers through the shedding phase and the slow first months is when treatments start to work, which also means more refills and fewer customers lost to competitors selling the same drug.
- **A doctor channel that converts honesty into trust.** Non-responders are sent to a free consult with a ready summary, not lost.
- **Insight without surveys.** Every question and every reason for stopping becomes anonymised data:
  - which weeks cause doubt;
  - why people stop;
  - which batches draw complaints (an early quality alarm);
  - how many people were routed to doctors.

  A **For Mosaic** page shows this, reachable from About.
- **Low cost to run.** Answers are rule-based and work without AI; AI runs on free tiers with fallbacks.

---

## 7. How we would prove it

**Experiment.** Offer Thrivepal to a random half of new customers on minoxidil and energy products. Compare with the other half over 120 days.

| Measure | Why |
|---|---|
| Still on the treatment at days 30, 60 and 90 (refills) | The main test of the hypothesis |
| Quits in weeks 2–8 among minoxidil customers | Tests whether explaining the shedding phase works (H1) |
| Doctor consults booked after "talk to a doctor", and retention after them | Tests H3, whether honesty keeps people with the brand |
| Moved to a competing brand (from stop reasons and follow-up) | The cost we're trying to remove |
| Questions per customer, time to answer, "Ask something else" rate | Usage and whether the answer was clear |
| Share of answers that were "normal" or "too early" in weeks 0–12 | Tests H1 directly |

**Success:** a meaningful rise in day-90 continuation (for example, five or more percentage points), with no rise in complaints or adverse events, and more non-responders reaching a doctor.

---

## 8. Risks and what's next

| Risk | How we handle it / what's next |
|---|---|
| Medical accuracy | Rules and product-card content are conservative and every answer says "Not medical advice". **Next:** clinical review of every card by a Man Matters doctor |
| Photo analysis accuracy | Shown as trends with a stated confidence, never as a diagnosis. **Next:** validate hair counts and photo comparisons against dermatologist assessment |
| Health data on a server | Private storage, owner-only access, full deletion. **Next:** Man Matters privacy terms and data agreements before real customers |
| Accounts | **Next:** email verification and "forgot password" (needs an email service), sign-in with Google or phone OTP |
| Reach | **Next:** a QR code on the pack, a WhatsApp link at delivery, real consult booking and order history for refill timing |

What's simulated today: doctor booking, reorder, batch alerts and the demo data behind the For Mosaic page.

---

## 9. Try it

- **In about a minute:** open https://thrivepal.vercel.app/story (or **Just looking? See how it works** on the home page) and pick a story: Kabir (more hair fall at week 5), Rohan (nothing changed after five months) or Arjun (is it worth ₹1,000?). Each follows one person from the night he wants to quit to an honest answer, with the real app in the middle.
- **Your own:** **Create a free account** → pick a product → ask "How's it going?"
- **More detail:**
  - [README.md](../../README.md): how to run it and the architecture;
  - [PRD.md](PRD.md): the original spec;
  - [DESIGN.md](../design/DESIGN.md): the visual design;
  - [report.md](../qa/report.md): the full test pass and fixes.
