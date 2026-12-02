// Guided stories behind "Just looking? See how it works" (docs/story/v4-plan.md).
// Three people, three worries, one story each — you pick one. Each story stays with that one person:
// his night, the friend he texts, why he's more confused after, the companion he set up on day one,
// the real app (you tap it), what he does next, and what would have happened without it.
// Narration is recorded from these words by scripts/story-audio.mjs (natural voices only).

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

export interface Msg { from: 'him' | 'them'; text: string; time?: string }

/** What's on his phone in a step. */
export type Screen =
  | { kind: 'chat'; with: string; messages: Msg[] }
  | { kind: 'search'; query: string; results: string[] }
  | { kind: 'app'; view: 'knows' | 'home' | 'typing' | 'camera' };

export type Visual =
  | { kind: 'photo'; photo: Photo; tone: Tone }
  | { kind: 'art'; art: ArtId; tone: Tone }
  | { kind: 'phone'; screen: Screen; tone: Tone };

export interface Beat {
  id: string;
  title: string;
  line?: string;
  /** What the narrator says (shown as a caption only while it plays). */
  narration: string;
  visual?: Visual;
  /** His words, big. */
  quote?: string;
  /** Thrivepal speaking, as a reply bubble (live steps). */
  says?: string;
  /** Without Thrivepal (grey) / with Thrivepal (bright). */
  compare?: { without: string[]; with: string[] };
  /** The real app, with one spotlight. `tap` = the visitor taps that element to continue. */
  live?: { screen: 'home' | 'answer'; target: string; label: string; tap?: string };
}

export interface Storyline {
  id: 'kabir' | 'rohan' | 'arjun';
  persona: string;
  name: string;
  age: number;
  /** Plain words for the card: what he's on and for how long. */
  about: string;
  /** The problem, said plainly, on the card. */
  situation: string;
  /** His worry in his own words. */
  worry: string;
  tone: Tone;
  art: ArtId;
  answerId: string;
  /** For the phone screens. */
  app: { product: string; week: number; question: string; dayOne: string; photo?: { view: 'left_temple' | 'crown'; label: string; density: number; seed: number } };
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

const yourTurn: Beat = {
  id: 'your-turn',
  title: 'Try it with your own treatment.',
  line: 'Free and private. Delete it any time.',
  narration: 'That’s Thrivepal. Try it with your own treatment, or pick another story.',
  visual: { kind: 'art', art: 'yours', tone: 'mint' },
};

const tapAsk = (who: string): Beat => ({
  id: 'tap',
  title: 'Your turn: tap See answer.',
  line: `This is the real Thrivepal app, with ${who}’s question in it.`,
  narration: `This is the real Thrivepal app, with ${who}’s question in it. Go on, tap See answer.`,
  live: { screen: 'home', target: 'submit-text', label: 'Tap See answer', tap: 'submit-text' },
});

export const STORYLINES: Storyline[] = [
  {
    id: 'kabir',
    persona: 'kabir',
    name: 'Kabir',
    age: 21,
    about: 'Hair-fall treatment · week 5',
    situation: 'Since he started, more hair is falling than before. He’s scared the treatment is making it worse.',
    worry: 'More hair is falling. Is it making it worse?',
    tone: 'blush',
    art: 'phone',
    answerId: 'sample-kabir-now',
    app: {
      product: 'Minoxidil 5%', week: 5, question: 'My hair fall has increased a lot. Should I switch?',
      dayOne: 'There’s a lot of hair in the drain every morning.',
      photo: { view: 'left_temple', label: 'Left temple', density: 0.5, seed: 11 },
    },
    beats: [
      {
        id: 'night', title: 'Week 5. More hair in the drain than ever.',
        line: 'Five weeks ago, Kabir started a treatment for his hair fall. Tonight, after his shower, he can’t stop staring at the drain.',
        narration: 'Kabir is twenty-one. Five weeks ago he started a treatment for his hair fall. Tonight, after his shower, there’s more hair in the drain than ever.',
        visual: { kind: 'photo', photo: PHOTOS.drain, tone: 'blush' },
      },
      {
        id: 'doubt', title: 'Is the treatment making it worse?',
        line: 'He bought it from Man Matters for ₹998, with his own money. The page said results take six months. It never said the first weeks can look worse.',
        narration: 'He bought it from Man Matters for nine hundred and ninety-eight rupees, with his own money. The page said results take six months. It never said the first weeks can look worse.',
        visual: { kind: 'photo', photo: PHOTOS.product, tone: 'sky' },
      },
      {
        id: 'friend', title: 'He texts his college friend, Rohit.',
        line: 'Rohit replies in seconds, and he’s sure.',
        narration: 'He texts his college friend Rohit. Rohit replies in seconds. Bro, switch to Triya. My cousin uses it. Just switch.',
        visual: { kind: 'phone', tone: 'marigold', screen: { kind: 'chat', with: 'Rohit (college)', messages: [
          { from: 'him', text: 'dude my hair fall has increased so much 😩', time: '11:41 pm' },
          { from: 'him', text: '5 weeks on minoxidil. is it making it worse??' },
          { from: 'them', text: 'bro switch to Triya', time: '11:42 pm' },
          { from: 'them', text: 'my cousin uses it. just switch, it’s good 👍' },
        ] } },
      },
      {
        id: 'confused', title: 'Now he’s even more confused.',
        line: 'Switch? Stop? Wait? Rohit has never seen his hair. The internet says something different on every page.',
        narration: 'Now he’s even more confused. Switch? Stop? Wait? Rohit has never seen his hair, and the internet says something different on every page.',
        visual: { kind: 'phone', tone: 'cobalt', screen: { kind: 'search', query: 'minoxidil more hair fall week 5', results: [
          'Stop using it right away',
          'This is normal. Keep going',
          'It means it isn’t working for you',
          'Switch to a natural oil instead',
        ] } },
      },
      {
        id: 'companion', title: 'This is where Thrivepal comes in.',
        line: 'An AI companion for your treatment. On his first day, Kabir took one photo of his temple and said how he felt. So it knows where he started.',
        narration: 'This is where Thrivepal comes in. It’s an AI companion for your treatment. On his first day, Kabir took one photo of his temple and said how he felt. So it knows where he started.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'app', view: 'knows' } },
      },
      {
        id: 'opens', title: 'So, before switching, he opens Thrivepal.',
        line: 'It knows his product and that he’s in week 5.',
        narration: 'So, before switching anything, he opens Thrivepal. It knows his product, and that he’s in week five.',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'home' } },
      },
      {
        id: 'asks', title: 'He types what he texted Rohit.',
        quote: 'My hair fall has increased a lot. Should I switch?',
        narration: 'He types it just like he texted Rohit. My hair fall has increased a lot. Should I switch?',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'typing' } },
      },
      {
        id: 'photo', title: 'Thrivepal asks for one photo of his temple.',
        line: 'From the same angle as his first day, so it can see whether more scalp is showing.',
        narration: 'Thrivepal asks for one photo of his temple, from the same angle as his first day. That way it can see whether more scalp is showing.',
        visual: { kind: 'phone', tone: 'marigold', screen: { kind: 'app', view: 'camera' } },
      },
      tapAsk('Kabir'),
      {
        id: 'answer', title: 'Thrivepal replies.',
        says: 'This is normal for week 5.',
        line: 'More hair fall in weeks 2 to 8 is common with this treatment, and it usually passes.',
        narration: 'Thrivepal replies. This is normal for week five. More hair fall in weeks two to eight is common with this treatment, and it usually passes.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'Thrivepal’s reply' },
      },
      {
        id: 'proof', title: 'It checked his temple against his first day.',
        line: 'Same spot, same angle: about the same amount of scalp. The hair in the drain isn’t showing up as thinning.',
        narration: 'It checked tonight’s photo against his first day. Same spot, same angle, about the same amount of scalp. The hair in the drain isn’t showing up as thinning.',
        live: { screen: 'answer', target: 'diptych', label: 'His first day and today' },
      },
      {
        id: 'plan', title: 'And it tells him what happens next.',
        says: 'Keep going. I’ll check in with you at week 10.',
        line: 'No decision tonight. Tap “Okay, I’ll keep going” for Kabir.',
        narration: 'And it tells him what happens next. Keep going. I’ll check in with you at week ten. Tap okay, I’ll keep going, for Kabir.',
        live: { screen: 'answer', target: 'plan', label: 'Thrivepal’s plan for him', tap: 'next-step' },
      },
      {
        id: 'after', title: 'Kabir puts the phone down. He keeps going.',
        line: 'For the first time in weeks, he knows where he stands. He texts Rohit back.',
        narration: 'Kabir puts the phone down and keeps going. For the first time in weeks, he knows where he stands. He texts Rohit back.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'chat', with: 'Rohit (college)', messages: [
          { from: 'them', text: 'bro switch to Triya', time: '11:42 pm' },
          { from: 'him', text: 'not switching bro', time: '11:58 pm' },
          { from: 'him', text: 'it’s normal at week 5. checking again at week 10 💪' },
          { from: 'them', text: 'oh nice. ok 👍' },
        ] } },
      },
      {
        id: 'difference', title: 'Most people quit before it can work.',
        line: 'Kabir gets a fair chance. Man Matters keeps a customer it was about to lose.',
        narration: 'Most people quit before it can work. Kabir gets a fair chance, and Man Matters keeps a customer it was about to lose.',
        compare: {
          without: ['Switches to Triya at week 5', 'Goes through the hair-fall stage all over again', 'Gives up, and the money is gone', 'Never finds out if it would have worked'],
          with: ['Knows more hair fall is normal at week 5', 'Keeps going, with a check-in at week 10', 'Gives the treatment a fair chance', 'Stays a Man Matters customer'],
        },
      },
      yourTurn,
    ],
  },
  {
    id: 'rohan',
    persona: 'rohan',
    name: 'Rohan',
    age: 24,
    about: 'Hair-fall treatment · week 20',
    situation: 'Five months of treatment, every single day, and his hair looks the same. He thinks he’s wasting his money.',
    worry: 'Five months. Nothing has changed.',
    tone: 'sky',
    art: 'mirror',
    answerId: 'sample-rohan-now',
    app: {
      product: 'Minoxidil 5%', week: 20, question: 'I’ve used it every day. Nothing is changing.',
      dayOne: 'You can see my scalp under the bathroom light.',
      photo: { view: 'crown', label: 'Crown', density: 0.42, seed: 21 },
    },
    beats: [
      {
        id: 'night', title: 'Week 20. Rohan hasn’t missed a single day.',
        line: 'Every night for five months he has put on his hair treatment. Every morning, his crown looks the same in the mirror.',
        narration: 'Rohan is twenty-four. Every night for five months he has put on his hair treatment. Every morning, his crown looks the same in the mirror.',
        visual: { kind: 'art', art: 'mirror', tone: 'sky' },
      },
      {
        id: 'doubt', title: 'Is he just wasting his money?',
        line: 'Five bottles from Man Matters, about ₹5,000 so far. The page said results take six months. He’s nearly there, and nothing has changed.',
        narration: 'Five bottles from Man Matters. About five thousand rupees so far. The page said results take six months. He’s nearly there, and nothing has changed.',
        visual: { kind: 'photo', photo: PHOTOS.product, tone: 'sky' },
      },
      {
        id: 'friend', title: 'He texts his friend Sameer.',
        line: 'Sameer has an opinion, as always.',
        narration: 'He texts his friend Sameer. Sameer has an opinion, as always. Told you these things are a scam. Just stop it.',
        visual: { kind: 'phone', tone: 'marigold', screen: { kind: 'chat', with: 'Sameer', messages: [
          { from: 'him', text: '5 months of minoxidil. NOTHING has changed', time: '10:14 pm' },
          { from: 'him', text: 'feel like an idiot paying for this' },
          { from: 'them', text: 'told you these things are a scam 😂', time: '10:15 pm' },
          { from: 'them', text: 'just stop it man' },
        ] } },
      },
      {
        id: 'confused', title: 'Now he doesn’t know what to do.',
        line: 'Stop, and five months were for nothing? Keep paying, and keep hoping? Sameer has never seen his scalp.',
        narration: 'Now he doesn’t know what to do. Stop, and five months were for nothing? Or keep paying, and keep hoping? Sameer has never even seen his scalp.',
        visual: { kind: 'phone', tone: 'cobalt', screen: { kind: 'search', query: 'minoxidil 5 months no results', results: [
          'Give it a full year',
          'It doesn’t work for everyone. Stop',
          'Try a different brand',
          'Add biotin and wait',
        ] } },
      },
      {
        id: 'companion', title: 'This is where Thrivepal comes in.',
        line: 'An AI companion for your treatment. On his first day, Rohan took a photo of his crown and said how he felt. Every few weeks, he’s added another.',
        narration: 'This is where Thrivepal comes in. It’s an AI companion for your treatment. On his first day, Rohan took a photo of his crown and said how he felt. Every few weeks, he’s added another.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'app', view: 'knows' } },
      },
      {
        id: 'opens', title: 'So, before quitting, he opens Thrivepal.',
        line: 'It knows his product and that he’s in week 20.',
        narration: 'So, before quitting, he opens Thrivepal. It knows his product, and that he’s in week twenty.',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'home' } },
      },
      {
        id: 'asks', title: 'He types exactly how he feels.',
        quote: 'I’ve used it every day. Nothing is changing.',
        narration: 'He types exactly how he feels. I’ve used it every day. Nothing is changing.',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'typing' } },
      },
      {
        id: 'photo', title: 'Thrivepal asks for one photo of his crown.',
        line: 'From the same angle as his first day, so it can see whether less scalp is showing.',
        narration: 'Thrivepal asks for one photo of his crown, from the same angle as his first day. That way it can see whether less scalp is showing.',
        visual: { kind: 'phone', tone: 'marigold', screen: { kind: 'app', view: 'camera' } },
      },
      tapAsk('Rohan'),
      {
        id: 'answer', title: 'Thrivepal is honest with him.',
        says: 'This doesn’t seem to be working. Talk to a doctor.',
        line: 'Not what he hoped. But it’s straight, and it isn’t his fault.',
        narration: 'Thrivepal is honest with him. This doesn’t seem to be working. Talk to a doctor. Not what he hoped. But it’s straight, and it isn’t his fault.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'Thrivepal’s reply' },
      },
      {
        id: 'proof', title: 'It checked his crown against his first day.',
        line: 'Same angle, five months apart: about the same amount of scalp showing.',
        narration: 'It checked his crown against his first day. Same angle, five months apart. About the same amount of scalp showing.',
        live: { screen: 'answer', target: 'diptych', label: 'His first day and today' },
      },
      {
        id: 'next', title: 'And it gives him a way forward.',
        says: 'A Man Matters doctor can suggest a different plan.',
        line: 'Not another brand. Tap “Talk to a Man Matters doctor” for Rohan.',
        narration: 'And it gives him a way forward. A Man Matters doctor can suggest a different plan. Tap talk to a Man Matters doctor, for Rohan.',
        live: { screen: 'answer', target: 'next-step', label: 'Tap it', tap: 'next-step' },
      },
      {
        id: 'after', title: 'Rohan stops guessing.',
        line: 'A doctor looks at his five months of photos and suggests what to try next. He texts Sameer back.',
        narration: 'Rohan stops guessing. A doctor looks at his five months of photos and suggests what to try next. He texts Sameer back.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'chat', with: 'Sameer', messages: [
          { from: 'them', text: 'just stop it man', time: '10:15 pm' },
          { from: 'him', text: 'not stopping. changing the plan', time: 'Next day' },
          { from: 'him', text: 'talked to a doctor. trying something different now' },
          { from: 'them', text: 'ok fair. let me know how it goes' },
        ] } },
      },
      {
        id: 'difference', title: 'An honest “no” keeps people too.',
        line: 'Rohan stays with Man Matters, through a doctor, instead of quitting angry.',
        narration: 'An honest no keeps people too. Rohan stays with Man Matters, through a doctor, instead of quitting angry.',
        compare: {
          without: ['Keeps paying and hoping for months more', 'Or quits angry, and tells friends it’s a scam', 'Never finds out what would work for him'],
          with: ['Gets a straight answer at week 20', 'Talks to a Man Matters doctor, with his notes and photos', 'Tries a new plan, still with Man Matters'],
        },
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
    situation: 'His refill is due, and he can’t tell if the ₹1,000-a-month capsules are doing anything.',
    worry: 'Is this even worth ₹1,000?',
    tone: 'marigold',
    art: 'wallet',
    answerId: 'sample-arjun-now',
    app: {
      product: 'Energy capsules', week: 8, question: 'Is this even worth ₹1,000? I don’t know if it’s doing anything.',
      dayOne: 'I’m wiped out by 4pm, no gym for a month.',
    },
    beats: [
      {
        id: 'night', title: 'Refill day. Arjun is thinking of cancelling.',
        line: 'For eight weeks he has taken energy capsules, at ₹1,000 a month. Today the next pack is due.',
        narration: 'Arjun is twenty-two. For eight weeks he has taken energy capsules, at a thousand rupees a month. Today the next pack is due, and he’s thinking of cancelling.',
        visual: { kind: 'art', art: 'wallet', tone: 'marigold' },
      },
      {
        id: 'doubt', title: 'He can’t tell if they’re working.',
        line: 'He feels okay. But was he really that tired before? He can’t remember.',
        narration: 'He can’t tell if they’re working. He feels okay. But was he really that tired before? He can’t remember.',
        visual: { kind: 'art', art: 'battery', tone: 'blush' },
      },
      {
        id: 'friend', title: 'He asks his gym friend, Kunal.',
        line: 'Kunal doesn’t think twice.',
        narration: 'He asks his gym friend Kunal. Kunal doesn’t think twice. Waste of money, bro. Just drink black coffee.',
        visual: { kind: 'phone', tone: 'marigold', screen: { kind: 'chat', with: 'Kunal (gym)', messages: [
          { from: 'him', text: 'bro is this ₹1000 capsule thing even worth it?', time: '8:04 pm' },
          { from: 'him', text: 'can’t tell if it’s doing anything' },
          { from: 'them', text: 'waste of money bro', time: '8:05 pm' },
          { from: 'them', text: 'just drink black coffee ☕' },
        ] } },
      },
      {
        id: 'confused', title: 'Now it feels like a waste of money.',
        line: 'But Kunal never saw how Arjun was eight weeks ago. And Arjun can’t remember it clearly either.',
        narration: 'Now it feels like a waste of money. But Kunal never saw how Arjun was eight weeks ago. And Arjun can’t remember it clearly either.',
        visual: { kind: 'phone', tone: 'cobalt', screen: { kind: 'search', query: 'are energy capsules worth it', results: [
          'They’re all a scam',
          'Give it 3 months',
          'Coffee does the same thing',
          'Depends on your body',
        ] } },
      },
      {
        id: 'companion', title: 'This is where Thrivepal comes in.',
        line: 'An AI companion for your treatment. On his first day, Arjun told it how he felt: wiped out by 4 pm, no gym for a month. So it knows where he started.',
        narration: 'This is where Thrivepal comes in. It’s an AI companion for your treatment. On his first day, Arjun told it how he felt. Wiped out by four, no gym for a month. So it knows where he started.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'app', view: 'knows' } },
      },
      {
        id: 'opens', title: 'So, before cancelling, he opens Thrivepal.',
        line: 'It knows his capsules and that he’s in week 8.',
        narration: 'So, before cancelling, he opens Thrivepal. It knows his capsules, and that he’s in week eight.',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'home' } },
      },
      {
        id: 'asks', title: 'He types exactly what he asked Kunal.',
        quote: 'Is this even worth ₹1,000? I don’t know if it’s doing anything.',
        narration: 'He types exactly what he asked Kunal. Is this even worth a thousand rupees? I don’t know if it’s doing anything.',
        visual: { kind: 'phone', tone: 'sky', screen: { kind: 'app', view: 'typing' } },
      },
      tapAsk('Arjun'),
      {
        id: 'answer', title: 'Thrivepal replies, with his own numbers.',
        says: 'You’ve improved since you started.',
        line: 'More steps and more workouts than on his first day.',
        narration: 'Thrivepal replies, with his own numbers. You’ve improved since you started. More steps, and more workouts, than on his first day.',
        live: { screen: 'answer', target: 'verdict-mark', label: 'Thrivepal’s reply' },
      },
      {
        id: 'proof', title: 'It reminds him where he started.',
        line: 'His first day: “wiped out by 4 pm, no gym for a month.” Today: back at the gym.',
        narration: 'It reminds him where he started. On his first day, he was wiped out by four, with no gym for a month. Today, he’s back at the gym.',
        live: { screen: 'answer', target: 'diptych', label: 'His first day and today' },
      },
      {
        id: 'next', title: 'And it’s honest about the money.',
        says: 'Whether it’s worth ₹1,000 is your call. A smaller pack is fine.',
        line: 'No push to buy more. Tap “Check my refill” for Arjun.',
        narration: 'And it’s honest about the money. Whether it’s worth a thousand rupees is your call, and a smaller pack is fine. Tap check my refill, for Arjun.',
        live: { screen: 'answer', target: 'next-step', label: 'Tap it', tap: 'next-step' },
      },
      {
        id: 'after', title: 'Arjun refills, because he can see the change.',
        line: 'Not because of an ad. He texts Kunal back.',
        narration: 'Arjun refills, because he can see the change. Not because of an ad. He texts Kunal back.',
        visual: { kind: 'phone', tone: 'mint', screen: { kind: 'chat', with: 'Kunal (gym)', messages: [
          { from: 'them', text: 'just drink black coffee ☕', time: '8:05 pm' },
          { from: 'him', text: 'nah keeping it', time: '8:21 pm' },
          { from: 'him', text: 'checked. gym 3x a week now vs 0 when i started 💪' },
          { from: 'them', text: 'ok that’s actually solid' },
        ] } },
      },
      {
        id: 'difference', title: 'People keep paying when they can see it working.',
        line: 'Proof, not pressure.',
        narration: 'People keep paying when they can see it working. Proof, not pressure.',
        compare: {
          without: ['Cancels on a hunch', 'Can’t tell what helped and what didn’t', 'Man Matters loses a customer it was working for'],
          with: ['Sees his own change since his first day', 'Refills, or picks a smaller pack', 'Stays because it works, not because of an ad'],
        },
      },
      yourTurn,
    ],
  },
];

export const storyline = (id: string) => STORYLINES.find((s) => s.id === id);
