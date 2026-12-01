// Guided stories behind "Just looking? See how it works" (STORY_V3_PLAN.md).
// Three people, three worries, one story each — you pick one. One idea per step, plain words.
// Steps 6–9 are the real app. Narration is recorded from these words by scripts/story-audio.mjs (natural voices only).

export type Tone = 'marigold' | 'sky' | 'blush' | 'mint' | 'cobalt' | 'teal';
export type ArtId = 'phone' | 'app' | 'doctor' | 'why' | 'yours' | 'mirror' | 'wallet' | 'calendar' | 'battery' | 'bottle';

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  page: string;
  source: string;
  /** Screenshots stay in full colour; stock photos get the brand duotone. */
  kind: 'photo' | 'screenshot';
}

export type Visual = { kind: 'photo'; photo: Photo; tone: Tone } | { kind: 'art'; art: ArtId; tone: Tone };

/** Optional detail under the line — at most one per step. */
export type Detail =
  | { kind: 'quote'; text: string }
  | { kind: 'message'; from: string; time: string; text: string; search?: string }
  | { kind: 'knows'; items: string[] };

export interface Beat {
  id: string;
  title: string;
  line: string;
  /** What the narrator says (shown as a caption only while it plays). */
  narration: string;
  visual?: Visual;
  detail?: Detail;
  /** The real app, with one spotlight. `tap` = the visitor taps the highlighted element to continue. */
  live?: { screen: 'home' | 'answer'; target: string; label: string; tap?: boolean };
}

export interface Storyline {
  id: 'kabir' | 'rohan' | 'arjun';
  persona: string;
  name: string;
  age: number;
  about: string;
  worry: string;
  tone: Tone;
  art: ArtId;
  answerId: string;
  beats: Beat[];
}

export const PHOTOS = {
  drain: {
    src: '/story/img/drain.jpg', width: 1400, height: 1050,
    alt: 'A chrome bathroom sink drain seen from above.',
    author: 'icon0 com', page: 'https://www.pexels.com/photo/stainless-steel-sink-drainage-220612/', source: 'Pexels', kind: 'photo',
  },
  product: {
    src: '/story/img/mm-product.jpg', width: 817, height: 1000,
    alt: 'The Man Matters product page for 5% Minoxidil with Procapil and a derma roller: “Visible results in 6 months”, ₹998.',
    author: 'manmatters.com', page: 'https://manmatters.com/dp/minoxidil-5-procapil-60ml/2025141', source: 'Screenshot of manmatters.com, 1 Dec 2026', kind: 'screenshot',
  },
} satisfies Record<string, Photo>;

/** Steps 4–9 and 12 follow the same shape in every story. */
const opens = (who: string, start: string, tone: Tone): Beat => ({
  id: 'opens',
  title: 'So he opens Thrivepal.',
  line: `It already knows his product, his week, and ${start}.`,
  narration: `So ${who} opens Thrivepal. It already knows his product, his week, and ${start}.`,
  visual: { kind: 'art', art: 'app', tone },
});
const tapAsk = (who: string): Beat => ({
  id: 'tap',
  title: 'Then he taps See answer.',
  line: 'Go on, tap it. This is the real app.',
  narration: `This is the real app, with ${who}’s question in it. Go on, tap See answer.`,
  live: { screen: 'home', target: 'submit-text', label: 'Tap See answer', tap: true },
});
const yourTurn: Beat = {
  id: 'your-turn',
  title: 'Try it with your own treatment.',
  line: 'Free and private. Delete it any time.',
  narration: 'That’s Thrivepal. Try it with your own treatment, or pick another story.',
  visual: { kind: 'art', art: 'yours', tone: 'mint' },
};

export const STORYLINES: Storyline[] = [
  {
    id: 'kabir',
    persona: 'kabir',
    name: 'Kabir',
    age: 21,
    about: 'Minoxidil · week 5',
    worry: 'More hair is falling. Is it making it worse?',
    tone: 'blush',
    art: 'phone',
    answerId: 'sample-kabir-now',
    beats: [
      {
        id: 'night', title: '11:40 pm. Kabir is about to quit.', line: 'Week 5 of minoxidil. More hair in the drain than ever.',
        narration: 'It’s 11:40 at night. Kabir is counting hair in the drain again. Five weeks of minoxidil, and it looks worse than when he started.',
        visual: { kind: 'photo', photo: PHOTOS.drain, tone: 'blush' },
      },
      {
        id: 'promise', title: 'He paid ₹998. The page said six months.', line: 'Nothing on it said the first weeks can look worse.',
        narration: 'He’s 21 and pays for it himself. The page said results in six months. Nothing said it can look worse first.',
        visual: { kind: 'photo', photo: PHOTOS.product, tone: 'sky' },
      },
      {
        id: 'advice', title: 'Everyone has advice.', line: 'None of them know how his hair looked five weeks ago.',
        narration: 'A friend says switch brands. Google says ten different things. None of them know how his hair looked five weeks ago.',
        visual: { kind: 'art', art: 'phone', tone: 'marigold' },
        detail: { kind: 'message', from: 'Rohit (college)', time: '11:42 pm', text: 'bro just switch brands. this one clearly isn’t working for you', search: 'minoxidil hair fall increased week 5 should i stop' },
      },
      opens('Kabir', 'what he said on his first day', 'sky'),
      {
        id: 'asks', title: 'He types what he’d text a friend.', line: 'No forms. Just his own words.',
        narration: 'He types it the way he’d text a friend. Bhai, hair fall has increased. Should I switch?',
        detail: { kind: 'quote', text: 'Bhai, hair fall has increased. Should I switch?' },
        visual: { kind: 'art', art: 'app', tone: 'mint' },
      },
      tapAsk('Kabir'),
      {
        id: 'answer', title: 'First, a straight answer.', line: 'This is normal for week 5. It usually passes.',
        narration: 'First, a straight answer. This is normal for week five. More hair fall in the first two months is common, and it usually passes.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'The answer' },
      },
      {
        id: 'proof', title: 'Then, his own words from week 0.', line: 'So he judges from where he started, not from memory.',
        narration: 'Next to today, what he said on his first day. So he judges from where he started, not from memory at midnight.',
        live: { screen: 'answer', target: 'diptych', label: 'His own words: before and today' },
      },
      {
        id: 'next', title: 'One thing to do: check again at week 10.', line: 'That’s when it’s fair to judge. Tap it.',
        narration: 'And one thing to do. Check again at week ten, when it’s fair to judge. Tap it.',
        live: { screen: 'answer', target: 'next-step', label: 'Tap it', tap: true },
      },
      {
        id: 'after', title: 'Kabir doesn’t switch tonight.', line: 'Will it work for him? Too early to know. Now he’ll stay to find out.',
        narration: 'Kabir doesn’t switch tonight. Will it work for him? Too early to know. But now he’ll stay long enough to find out.',
        visual: { kind: 'art', art: 'calendar', tone: 'marigold' },
      },
      {
        id: 'why', title: 'Most people quit before it can work.', line: 'Kabir gets a fair chance. Man Matters keeps a customer it was about to lose.',
        narration: 'Most people quit before it can work. Kabir gets a fair chance, and Man Matters keeps a customer it was about to lose.',
        visual: { kind: 'art', art: 'why', tone: 'teal' },
      },
      yourTurn,
    ],
  },
  {
    id: 'rohan',
    persona: 'rohan',
    name: 'Rohan',
    age: 24,
    about: 'Minoxidil · week 20',
    worry: 'Five months. Nothing has changed.',
    tone: 'sky',
    art: 'mirror',
    answerId: 'sample-rohan-now',
    beats: [
      {
        id: 'night', title: 'Week 20. Rohan hasn’t missed a day.', line: 'Every night the same bottle. Every morning the same mirror.',
        narration: 'Week twenty. Rohan hasn’t missed a single day. Every night the same bottle. Every morning, the same mirror.',
        visual: { kind: 'art', art: 'mirror', tone: 'sky' },
      },
      {
        id: 'promise', title: 'Five bottles. About ₹5,000 so far.', line: 'The page said six months. He’s nearly there, and nothing has changed.',
        narration: 'Five bottles. About five thousand rupees. The page said six months. He’s nearly there, and nothing has changed.',
        visual: { kind: 'photo', photo: PHOTOS.product, tone: 'sky' },
      },
      {
        id: 'advice', title: 'His friend says: try another brand.', line: 'But it’s the same medicine. He’d only be starting again.',
        narration: 'His friend says, try another brand. But it’s the same medicine. He’d only be starting the wait again.',
        visual: { kind: 'art', art: 'phone', tone: 'marigold' },
        detail: { kind: 'message', from: 'Sameer', time: '10:15 pm', text: 'try the other brand yaar, maybe yours is just weak' },
      },
      opens('Rohan', 'his photos from the start', 'sky'),
      {
        id: 'asks', title: 'He types it plainly.', line: 'No forms. Just his own words.',
        narration: 'He types it plainly. I’ve used it every day. Nothing is changing.',
        detail: { kind: 'quote', text: 'I’ve used it every day. Nothing is changing.' },
        visual: { kind: 'art', art: 'app', tone: 'mint' },
      },
      tapAsk('Rohan'),
      {
        id: 'answer', title: 'A straight answer, even when it’s not good news.', line: 'This doesn’t seem to be working. Talk to a doctor.',
        narration: 'A straight answer, even when it’s not good news. This doesn’t seem to be working. Talk to a doctor.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'The answer' },
      },
      {
        id: 'proof', title: 'It compares his photos, not his mood.', line: 'His first photo and today’s, side by side: about the same.',
        narration: 'It compares his photos, not his mood. His first photo and today’s, side by side. About the same.',
        live: { screen: 'answer', target: 'diptych', label: 'His first photo and today' },
      },
      {
        id: 'next', title: 'And it sends him to a doctor, free.', line: 'Not to another brand. Tap it.',
        narration: 'And it sends him to a doctor, for free. Not to another brand. Tap it.',
        live: { screen: 'answer', target: 'next-step', label: 'Tap it', tap: true },
      },
      {
        id: 'after', title: 'Rohan stops guessing.', line: 'A doctor can suggest a different plan. No more months of hoping.',
        narration: 'Rohan stops guessing. A doctor can suggest a different plan. No more months of hoping.',
        visual: { kind: 'art', art: 'doctor', tone: 'blush' },
      },
      {
        id: 'why', title: 'An honest “no” keeps people too.', line: 'Rohan stays with Man Matters, through a doctor, not a competitor.',
        narration: 'An honest no keeps people too. Rohan stays with Man Matters, through a doctor, instead of leaving for a competitor.',
        visual: { kind: 'art', art: 'why', tone: 'teal' },
      },
      yourTurn,
    ],
  },
  {
    id: 'arjun',
    persona: 'arjun',
    name: 'Arjun',
    age: 22,
    about: 'Energy capsules · week 8',
    worry: 'Is this even worth ₹1,000?',
    tone: 'marigold',
    art: 'wallet',
    answerId: 'sample-arjun-now',
    beats: [
      {
        id: 'night', title: 'Refill day. Arjun is about to cancel.', line: '₹1,000 a month for energy capsules. Is it doing anything?',
        narration: 'Refill day. Arjun is about to cancel. A thousand rupees a month for energy capsules. Is it even doing anything?',
        visual: { kind: 'art', art: 'wallet', tone: 'marigold' },
      },
      {
        id: 'promise', title: 'He can’t remember how tired he used to be.', line: 'Slow change is hard to notice. The price is easy to notice.',
        narration: 'He can’t remember how tired he used to be. Slow change is hard to notice. The price is easy to notice.',
        visual: { kind: 'art', art: 'battery', tone: 'blush' },
      },
      {
        id: 'advice', title: 'Everyone has advice.', line: 'None of them know how he felt eight weeks ago.',
        narration: 'A friend says just drink black coffee. None of them know how he felt eight weeks ago.',
        visual: { kind: 'art', art: 'phone', tone: 'marigold' },
        detail: { kind: 'message', from: 'Kunal (gym)', time: '8:05 pm', text: 'bro just drink black coffee, same thing' },
      },
      opens('Arjun', 'how he felt on his first day', 'sky'),
      {
        id: 'asks', title: 'He types it plainly.', line: 'No forms. Just his own words.',
        narration: 'He types it plainly. Is this even worth a thousand rupees? I don’t know if it’s doing anything.',
        detail: { kind: 'quote', text: 'Is this even worth ₹1,000? I don’t know if it’s doing anything.' },
        visual: { kind: 'art', art: 'app', tone: 'mint' },
      },
      tapAsk('Arjun'),
      {
        id: 'answer', title: 'A straight answer, with his own numbers.', line: 'You’ve improved since you started.',
        narration: 'A straight answer, with his own numbers. You’ve improved since you started.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'The answer' },
      },
      {
        id: 'proof', title: 'His own words from week 0, next to today.', line: 'Back then: “wiped out by 4 pm, no gym for a month.”',
        narration: 'His own words from week zero, next to today. Back then, he was wiped out by four, with no gym for a month.',
        live: { screen: 'answer', target: 'diptych', label: 'His own words: before and today' },
      },
      {
        id: 'next', title: 'And an honest money answer.', line: 'It’s his call, and a smaller pack is fine. Tap it.',
        narration: 'And an honest money answer. It’s his call, and a smaller pack is fine. Tap it.',
        live: { screen: 'answer', target: 'next-step', label: 'Tap it', tap: true },
      },
      {
        id: 'after', title: 'Arjun refills, because he can see it.', line: 'Not because of an ad. And he knows he can go smaller.',
        narration: 'Arjun refills, because he can see it working. Not because of an ad. And he knows he can go smaller.',
        visual: { kind: 'art', art: 'bottle', tone: 'mint' },
      },
      {
        id: 'why', title: 'People keep paying when they can see it.', line: 'Proof, not pressure.',
        narration: 'People keep paying when they can see it working. Proof, not pressure.',
        visual: { kind: 'art', art: 'why', tone: 'teal' },
      },
      yourTurn,
    ],
  },
];

export const storyline = (id: string) => STORYLINES.find((s) => s.id === id);
