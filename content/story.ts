// The guided story behind "Just looking? See how it works" (STORY_V2_PROMPT.md). Eight beats:
// hook → stakes → pressure → he asks → honest answer → the honest "no" → what's at stake → your turn.
// Narration is recorded from these exact words by scripts/story-audio.mjs (natural voices only).

export type Tone = 'marigold' | 'sky' | 'blush' | 'mint' | 'cobalt' | 'teal';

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

export type Visual =
  | { kind: 'photo'; photo: Photo; tone: Tone }
  | { kind: 'art'; art: 'phone' | 'doctor' | 'why' | 'yours'; tone: Tone };

export interface Chapter {
  id: string;
  title: string;
  line: string;
  narration: string;
  visual?: Visual;
  /** Chapters that show the real app with a guide pointing at it. */
  live?: 'home' | 'answer';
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

export const CHAPTERS: Chapter[] = [
  {
    id: 'hook',
    title: '11:40 pm. Kabir is about to quit.',
    line: 'Week 5 of minoxidil. More hair in the drain than ever.',
    narration: 'It’s 11:40 at night. Kabir is counting hair in the drain again. Five weeks of minoxidil, and it looks worse than when he started.',
    visual: { kind: 'photo', photo: PHOTOS.drain, tone: 'blush' },
  },
  {
    id: 'stakes',
    title: 'He paid ₹998. The page said six months.',
    line: 'Nothing on it said the first weeks can look worse.',
    narration: 'He’s 21 and pays for it himself. The page promised results in six months. Nothing told him it can look worse first.',
    visual: { kind: 'photo', photo: PHOTOS.product, tone: 'sky' },
  },
  {
    id: 'noise',
    title: 'Everyone has an opinion. Nobody knows his.',
    line: 'A friend says switch. The internet says ten things.',
    narration: 'A friend says switch brands. The internet says ten different things. None of them know where he started, or what week he’s in.',
    visual: { kind: 'art', art: 'phone', tone: 'marigold' },
  },
  {
    id: 'asks',
    title: 'So he asks Thrivepal. In his own words.',
    line: 'Tap See answer, just like Kabir would.',
    narration: 'So he asks Thrivepal, the way he’d text a friend. Tap See answer.',
    live: 'home',
  },
  {
    id: 'answer',
    title: 'Not a promise. An honest answer for week 5.',
    line: 'Four parts, each there for a reason.',
    narration: 'No promises. It tells him this is normal for week five, shows his own words from when he started, and when to check again: week ten.',
    live: 'answer',
  },
  {
    id: 'honest-no',
    title: 'And when it isn’t working, it says so.',
    line: 'Rohan, week 20, no change. A doctor, not another brand.',
    narration: 'It isn’t a cheerleader. Rohan is at week twenty and nothing has changed. It tells him plainly, and sends him to a doctor with his notes ready.',
    visual: { kind: 'art', art: 'doctor', tone: 'blush' },
  },
  {
    id: 'stakes-brand',
    title: 'Most people quit before it can work.',
    line: 'What changes if they don’t. Expectations, not results yet.',
    narration: 'We don’t know yet if it will work for Kabir. Nobody can at week five. But now he stays long enough to find out, and Man Matters keeps him.',
    visual: { kind: 'art', art: 'why', tone: 'teal' },
  },
  {
    id: 'your-turn',
    title: 'Try it with your own treatment.',
    line: 'Free and private. Delete it any time.',
    narration: 'That’s Thrivepal. Try it with your own treatment, or look around Kabir’s.',
    visual: { kind: 'art', art: 'yours', tone: 'mint' },
  },
];

/** The answer card, explained one part at a time (chapter "answer"). */
export const CALLOUTS: { target: string; text: string }[] = [
  { target: 'headline', text: 'The answer, in one plain sentence. No promise.' },
  { target: 'diptych', text: 'His own words from when he started, beside today.' },
  { target: 'what-it-means', text: 'Why, in two sentences.' },
  { target: 'next-step', text: 'When to check again. Tap it to continue.' },
];

/** Chapter "stakes": what the product page says, and what it doesn't. */
export const PAGE_SAYS = ['Visible results in 6 months', 'Use regularly for 6–9 months', '₹998 for one bottle'] as const;
export const PAGE_MISSING = 'That more hair can fall in the first weeks, and that it usually means it’s working.';

/** Chapter "noise": made up, no real people or brands. */
export const NOISE = {
  friend: { from: 'Rohit (college)', time: '11:42 pm', text: 'bro just switch brands. this one clearly isn’t working for you' },
  search: 'minoxidil hair fall increased week 5 should i stop',
} as const;

/** Chapter "stakes-brand": what we expect — clearly not results. */
export const STAKES = [
  { title: 'Kabir stays to week 10.', line: 'The customer who was leaving at week 5 is still here.' },
  { title: 'Rohan reaches a doctor, not a competitor.', line: 'Honesty keeps him with the brand.' },
  { title: 'Every question shows where people give up.', line: 'Which weeks, which products, which batches.' },
] as const;

export const KABIR_ANSWER_ID = 'sample-kabir-now';
export const ROHAN_ANSWER_ID = 'sample-rohan-now';
export const chapterIndex = (id: string) => CHAPTERS.findIndex((c) => c.id === id);
