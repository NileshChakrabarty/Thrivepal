// The guided story behind "Just looking? See an example". One idea per chapter.
// Narration is pre-recorded from these exact words (scripts/story-audio.mjs) — edit here, then re-run the script.

export type Tone = 'marigold' | 'sky' | 'blush' | 'mint' | 'cobalt' | 'teal';

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  page: string;
  source: 'Pexels';
}

export type Visual =
  | { kind: 'photo'; photo: Photo; tone: Tone }
  | { kind: 'art'; art: 'kabir' | 'quiet' | 'others' | 'why' | 'yours'; tone: Tone };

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
  calendar: {
    src: '/story/img/calendar.jpg', width: 1400, height: 927,
    alt: 'Close-up of a wall calendar with plain white squares for each day.',
    author: 'photoGraph', page: 'https://www.pexels.com/photo/calendar-on-wall-11706725/', source: 'Pexels',
  },
  drain: {
    src: '/story/img/drain.jpg', width: 1400, height: 1050,
    alt: 'A chrome bathroom sink drain seen from above.',
    author: 'icon0 com', page: 'https://www.pexels.com/photo/stainless-steel-sink-drainage-220612/', source: 'Pexels',
  },
  dawn: {
    src: '/story/img/dawn-street.jpg', width: 1049, height: 1400,
    alt: 'An empty city road at sunrise, with a tall street lamp in the middle.',
    author: 'Agga Phyo', page: 'https://www.pexels.com/photo/sunrise-on-empty-city-street-with-lamp-post-31650977/', source: 'Pexels',
  },
} satisfies Record<string, Photo>;

export const CHAPTERS: Chapter[] = [
  {
    id: 'start',
    title: 'Meet Kabir. See what happens at week 5.',
    line: 'A two-minute story. Tap Next, or turn on the guide.',
    narration: 'This is a two-minute story about Kabir, and why so many men stop a hair treatment too early.',
    visual: { kind: 'art', art: 'kabir', tone: 'marigold' },
  },
  {
    id: 'day-one',
    title: 'The first week: Kabir starts minoxidil.',
    line: 'He says, in his own words, what worries him.',
    narration: 'Kabir is twenty-one. He starts minoxidil and says, in his own words, what worries him. That becomes his starting point.',
    visual: { kind: 'art', art: 'kabir', tone: 'sky' },
  },
  {
    id: 'quiet-weeks',
    title: 'Then the app stays quiet.',
    line: 'No reminders, no streaks. Minoxidil takes four to six months.',
    narration: 'Then the app stays quiet. No reminders, no streaks. Minoxidil takes four to six months to show, and that is a long wait.',
    visual: { kind: 'photo', photo: PHOTOS.calendar, tone: 'mint' },
  },
  {
    id: 'drain',
    title: 'Week 5. More hair in the drain.',
    line: 'This is when most men give up, or switch brands.',
    narration: 'Week five. There is more hair in the drain. Most men would decide it isn’t working, and stop or switch brands, right here.',
    visual: { kind: 'photo', photo: PHOTOS.drain, tone: 'blush' },
  },
  {
    id: 'asks',
    title: 'He asks, in plain words.',
    line: 'Tap See answer, just like Kabir would.',
    narration: 'Kabir opens Thrivepal and asks, in his own words. Tap See answer, just like he would.',
    live: 'home',
  },
  {
    id: 'answer',
    title: 'One straight answer for his week.',
    line: 'Four parts, each there for a reason.',
    narration: 'One clear answer: this is normal for week five. Beside it, his own words from when he started, and one thing to do next.',
    live: 'answer',
  },
  {
    id: 'keeps-going',
    title: 'Kabir keeps going instead of quitting.',
    line: 'He checks again at week 10, when it’s fair to judge.',
    narration: 'Kabir keeps going instead of stopping. He will check again at week ten, when it is fair to judge.',
    visual: { kind: 'photo', photo: PHOTOS.dawn, tone: 'marigold' },
  },
  {
    id: 'others',
    title: 'Not just hair fall.',
    line: 'Energy, a changed bottle, and an honest no. Tap one to see it.',
    narration: 'It works for energy, beard and dandruff too. And when something truly isn’t working, it says so, and sends him to a doctor.',
    visual: { kind: 'art', art: 'others', tone: 'cobalt' },
  },
  {
    id: 'why',
    title: 'Why this matters.',
    line: 'What we expect if this works. Not results yet.',
    narration: 'For the customer, an honest answer when it matters. For the brand, fewer avoidable quits, and a clear view of where people struggle.',
    visual: { kind: 'art', art: 'why', tone: 'teal' },
  },
  {
    id: 'your-turn',
    title: 'Now try it with your own treatment.',
    line: 'Free and private. Delete it any time.',
    narration: 'That’s Thrivepal. Try it with your own treatment, or look around Kabir’s.',
    visual: { kind: 'art', art: 'yours', tone: 'mint' },
  },
];

/** The answer card, explained one part at a time (chapter "answer"). */
export const CALLOUTS: { target: string; text: string }[] = [
  { target: 'headline', text: 'The answer, in one plain sentence.' },
  { target: 'diptych', text: 'His own words from when he started, beside today.' },
  { target: 'what-it-means', text: 'Why, in two sentences.' },
  { target: 'next-step', text: 'One next step. Tap it to continue.' },
];

/** Chapter "others": the other three examples. */
export const OTHERS = [
  { persona: 'arjun', who: 'Arjun, 22 · energy capsules', asked: 'Is this even worth ₹1,000?', answer: 'You’ve improved since you started.', tone: 'normal' },
  { persona: 'rohan', who: 'Rohan, 24 · minoxidil, week 20', asked: 'I’ve used it every day. Nothing is changing.', answer: 'This doesn’t seem to be working. Talk to a doctor.', tone: 'doctor' },
  { persona: 'dev', who: 'Dev, 23 · minoxidil, week 3', asked: 'My bottle has turned yellow. Is it safe?', answer: 'Your bottle is fine to use.', tone: 'normal' },
] as const;

/** Chapter "why": what we expect — clearly not results. */
export const WHY = [
  { title: 'Fewer men stop in months one to three.', line: 'The early weeks are when most give up, before it can work.' },
  { title: 'The ones it isn’t helping reach a doctor.', line: 'Not another brand of the same drug.' },
  { title: 'Every question shows where people struggle.', line: 'Which weeks, which products, which batches.' },
] as const;

export const KABIR_ANSWER_ID = 'sample-kabir-now';
export const chapterIndex = (id: string) => CHAPTERS.findIndex((c) => c.id === id);
