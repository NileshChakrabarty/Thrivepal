# Plan: three stories, one person each, one idea per step

## What went wrong in v2 (your feedback, made concrete)

1. **Step 4 crammed too much in.** "He asks", what he says, the app and the answer all landed at once. **Fix:** one idea per step. Opening the app, what he types, tapping, the answer, why it's believable, and what to do next each get their own step.
2. **Rohan appeared out of nowhere.** A new person mid-story needs context the visitor doesn't have. **Fix:** no second character inside a story. Each person gets their **own** story, and you pick one at the start.
3. **Our internal language leaked in.** "One-page summary", "notes ready", "callouts", "four parts, each there for a reason", "expectations, not results" are words from our planning, not a customer's. **Fix:** write every line as if to someone who has never heard of the app. If a 21-year-old wouldn't say it, cut it.
4. **Too much text on screen at once:** title, line, boxes, caption, list. **Fix:** a big title, one short line, and at most one visual detail. The spoken caption shows only while the narrator is playing.
5. **Keep:** the ending, "Try it with your own treatment."

## Structure

**Start: pick a story.** "Pick a story. Each takes about a minute."

| Card | Who | Their worry |
|---|---|---|
| 1 | Kabir, 21 · minoxidil · week 5 | "More hair is falling. Is it making it worse?" |
| 2 | Rohan, 24 · minoxidil · week 20 | "Five months. Nothing has changed." |
| 3 | Arjun, 22 · energy capsules · week 8 | "Is this even worth ₹1,000?" |

There's also a quiet link: "Skip the story and look around".

**Each story has 12 steps:**

| Steps | What happens |
|---|---|
| 1 | The moment: the night he's about to give up |
| 2 | The stakes: money, the promise, what nobody told him |
| 3 | The noise: a friend's advice and the internet |
| 4 | He opens Thrivepal, explained in one line |
| 5 | What he types, in his own words, big |
| 6 | The real app: he taps See answer (you tap it) |
| 7 | The real answer: just the headline |
| 8 | Why he can believe it: his own words from when he started, next to today |
| 9 | One thing to do next (you tap it) |
| 10 | What he does: honest, not a fairy tale |
| 11 | Why it matters, in one plain sentence |
| 12 | Your turn: try it with your own treatment, or pick another story |

Steps 6–9 are the **real app**: one spotlight per step, and the page scrolls to it. Taps in the app move the story on.

## The three scripts (plain words; every number comes from the product page or the app)

**Kabir: more hair fall at week 5**
1. 11:40 pm. Kabir is about to quit. *Week 5 of minoxidil. More hair in the drain than ever.* (drain photo)
2. He paid ₹998. The page said six months. *Nothing on it said the first weeks can look worse.* (real Man Matters page)
3. Everyone has advice. *A friend says switch brands. Google says ten different things.* (friend's message, made up)
4. So he opens Thrivepal. *It knows his product, his week, and what he said on his first day.*
5. He types what he'd text a friend. **"Bhai, hair fall has increased. Should I switch?"**
6. Then he taps See answer. *Go on, tap it.* (real app)
7. First, a straight answer. *"This is normal for week 5."* (spotlight)
8. Then, his own words from week 0. *So he judges from where he started, not from memory.* (spotlight)
9. One thing to do: check again at week 10. *That's when it's fair to judge. Tap it.* (spotlight)
10. Kabir doesn't switch tonight. *Will it work for him? Too early to know. Now he'll stay long enough to find out.*
11. Most people quit before it can work. *Kabir gets a fair chance. Man Matters keeps a customer it was about to lose.*
12. Your turn.

**Rohan: five months, nothing changed**
1. Week 20. Rohan hasn't missed a day. *Every night the same bottle. Every morning the same mirror.*
2. Five bottles. About ₹5,000 so far. *The page said six months. He's nearly there, and nothing has changed.* (real Man Matters page)
3. His friend says: try another brand. *But it's the same medicine. He'd only be starting again.*
4. So he opens Thrivepal. *It knows his product, his week, and his photos from the start.*
5. He types it plainly. **"I've used it every day. Nothing is changing."**
6. Then he taps See answer. *Go on, tap it.*
7. A straight answer, even when it's not good news. *"This doesn't seem to be working. Talk to a doctor."*
8. It compares his photos, not his mood. *His first photo and today's, side by side: about the same.*
9. And it sends him to a doctor, free. *Not to another brand. Tap it.*
10. Rohan stops guessing. *A doctor can suggest a different plan. No more months of hoping.*
11. An honest "no" keeps people too. *Rohan stays with Man Matters, through a doctor, not a competitor.*
12. Your turn.

**Arjun: is it worth the money?**
1. Refill day. Arjun is about to cancel. *₹1,000 a month for energy capsules. Is it doing anything?*
2. He can't remember how tired he used to be. *Slow change is hard to notice. The price is easy to notice.*
3. Everyone has advice. *A friend says: just drink black coffee.*
4. So he opens Thrivepal. *It knows his product, his week, and how he felt on his first day.*
5. He types it plainly. **"Is this even worth ₹1,000? I don't know if it's doing anything."**
6. Then he taps See answer. *Go on, tap it.*
7. A straight answer, with his own numbers. *"You've improved since you started."*
8. His own words from week 0, next to today. *Back then: "wiped out by 4 pm, no gym for a month."*
9. And an honest money answer. *It's his call, and a smaller pack is fine. Tap it.*
10. Arjun refills, because he can see it. *Not because of an ad. And he knows he can go smaller.*
11. People keep paying when they can see it working. *Proof, not pressure.*
12. Your turn.

(Arjun's real product page doesn't match "energy capsules", so his story uses no screenshot. Man Matters has no public doctor-consultation page, so the free doctor call is described as Thrivepal's own step.)

## Build

- **Script:** `content/story.ts` becomes `STORYLINES`, three stories of 12 beats each. A live beat names the screen (`home` or `answer`), the element to spotlight and the label.
- **Story screen:**
  - `Story.tsx` gets a chooser screen. The URL is `#kabir/4`, so Back, Forward and reload all work.
  - Entering a story loads that person's example. Live beats render the real Home or answer.
  - A single spotlight shows per step and scrolls into view. App taps (See answer, the next step) advance the story.
  - The numbered callouts are removed.
- **Answer card:** gets an `onNextStep` prop, so the story can continue from any kind of next step ("Check again", "Book a free doctor call", "Check my refill").
- **Visuals:**
  - New flat illustrations: mirror, wallet, calendar at week 10, tired battery, bottle with a tick.
  - Reused: the drain photo and the Man Matters page.
- **Text:** a big title, one line and at most one detail per step. The caption only while the narrator plays. No internal words anywhere ("summary", "callout", "baseline", "verdict", "insight", "rule", "parts").
- **Voices:** unchanged. Natural recordings only, so no audio button until they exist. The audio script records every story line.
- **For Mosaic:** the "Story" panel shows, for each story, how many people started and how many finished.
- **Tests:**
  - Each story from start to end, tapping the real app.
  - The chooser, Back, resume and Exit.
  - No AI or server calls, and axe on a sample of steps from every story.
  - Screenshots of every step of one story, and the chooser, at both sizes.
  - Deploy and check live.
