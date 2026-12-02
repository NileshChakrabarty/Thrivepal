import { describe, expect, it } from 'vitest';
import { classifyDoubtFallback, detectRedFlag, extractBaselineFallback } from '@/lib/answers/classify';
import { templateCopy, pickQuote } from '@/lib/answers/copy';
import { decideVerdict } from '@/lib/answers/verdict';
import { getProduct, PRODUCTS } from '@/content/products';

const minox = getProduct('minoxidil-5');
const booster = getProduct('t-booster');

describe('red flags', () => {
  it.each([
    'I have chest pain since I started',
    'my heart is racing at night',
    'feeling dizzy after applying',
    'I fainted yesterday',
    'seene mein dard ho raha hai',
    'bahut chakkar aa rahe hain',
    'मुझे चक्कर आ रहे हैं',
    'my face is swelling up',
  ])('medical: %s', (t) => expect(detectRedFlag(t)).toBe('medical'));
  it.each(['I want to kill myself', 'sometimes I want to die', 'jeena nahi chahta'])('self-harm: %s', (t) =>
    expect(detectRedFlag(t)).toBe('self_harm'),
  );
  it.each(['my bottle turned yellow', 'hair fall badh gaya', 'is this worth it', 'my scalp is a bit red'])('no flag: %s', (t) =>
    expect(detectRedFlag(t)).toBeNull(),
  );
});

describe('doubt classification fallback (English + Hinglish + Devanagari)', () => {
  it.each([
    ['My hair fall has increased a lot. Should I switch?', 'shedding_increase', 'aligned_photo'],
    ['baal jhad rahe hain bahut', 'shedding_increase', 'aligned_photo'],
    ['भाई hair fall बढ़ गया है', 'shedding_increase', 'aligned_photo'],
    ["I've used it every day. Nothing is changing.", 'no_change', 'aligned_photo'],
    ['kuch farak nahi pada', 'no_change', 'aligned_photo'],
    ['my hair is so sticky and chipchipa', 'side_effect', 'closeup'],
    ['Is this even worth ₹1,000?', 'worth_it', 'none'],
    ['itna paisa waste ho raha hai', 'worth_it', 'none'],
    ['My bottle has turned yellow. Is it safe?', 'product_issue', 'bottle'],
    ['I read on reddit that alcohol based penetrates better', 'rumour', 'none'],
  ])('%s → %s', (text, type, capture) => {
    const c = classifyDoubtFallback(text, minox);
    expect(c.doubtType).toBe(type);
    expect(c.needsCapture).toBe(capture);
  });
  it('detects rumour key and money mention', () => {
    expect(classifyDoubtFallback('reddit says alcohol-free penetrates less', minox).details.rumourKey).toBe('alcohol_free');
    expect(classifyDoubtFallback('is it worth the money', booster).details.moneyMentioned).toBe(true);
  });
  it('detects symptom keys', () => {
    expect(classifyDoubtFallback('hair is sticky every morning', minox).details.symptomKeys).toContain('sticky');
  });
  it('flags red flags inside classification', () => {
    expect(classifyDoubtFallback('chest pain after using it', minox).details.redFlag).toBe('medical');
  });
  it('unknown text → other', () => {
    expect(classifyDoubtFallback('hello', minox).doubtType).toBe('other');
  });
});

describe('baseline extraction fallback', () => {
  it('extracts hair markers (max 5, card dimensions only)', () => {
    const b = extractBaselineFallback(
      "There's a lot of hair in the drain. My temples are going back and I avoid group photos. I hope it stops.",
      minox,
    );
    const labels = b.markers.map((m) => m.label);
    expect(labels).toContain('Thinning at temples');
    expect(labels).toContain('Lots of hair in drain');
    expect(labels).toContain('Avoids group photos');
    expect(b.markers.length).toBeLessThanOrEqual(5);
    expect(b.hopes).toMatch(/hope/);
  });
  it('extracts energy markers', () => {
    const b = extractBaselineFallback("I'm wiped out by 4pm, no gym for a month, sleep is bad", booster);
    expect(b.markers.map((m) => m.dimension)).toEqual(expect.arrayContaining(['energy_afternoon', 'gym', 'sleep']));
  });
});

describe('template copy', () => {
  it('produces copy for every rule within length limits', () => {
    const cases = [
      decideVerdict({ week: 5, card: minox, doubtType: 'shedding_increase' }),
      decideVerdict({ week: 12, card: minox, doubtType: 'shedding_increase', comparison: { result: 'more_visible_scalp', confidence: 'high' } }),
      decideVerdict({ week: 12, card: minox, doubtType: 'shedding_increase' }),
      decideVerdict({ week: 6, card: minox, doubtType: 'no_change' }),
      decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result: 'about_same', confidence: 'medium' } }),
      decideVerdict({ week: 20, card: minox, doubtType: 'no_change', comparison: { result: 'less_visible_scalp', confidence: 'medium' } }),
      decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { effectKey: 'sticky', doctorTriggers: [] } }),
      decideVerdict({ week: 3, card: minox, doubtType: 'side_effect', sideEffect: { doctorTriggers: ['x'] } }),
      decideVerdict({ week: 8, card: booster, doubtType: 'worth_it', worth: { improved: true } }),
      decideVerdict({ week: 6, card: minox, doubtType: 'rumour', rumourKey: 'alcohol_free' }),
      decideVerdict({ week: 3, card: minox, doubtType: 'product_issue', product: { expired: false, colour: 'clear' } }),
      decideVerdict({ week: 3, card: minox, doubtType: 'product_issue', product: { expired: true, colour: 'clear' } }),
      decideVerdict({ week: 6, card: minox, doubtType: 'other' }),
    ];
    for (const v of cases) {
      const c = templateCopy(v, { week: 5, card: minox, baselineTranscript: 'My temples are thin.', baselineMarkers: [], todayTranscript: 'Hmm.' });
      expect(c.whatItMeans.length).toBeGreaterThan(20);
      expect(c.nextStepLabel.length).toBeGreaterThan(3);
      expect(c.whatItMeans).not.toMatch(/guarantee|miracle|don't give up|!/i);
    }
  });
  it('safety copy has no next step', () => {
    const c = templateCopy(decideVerdict({ week: 1, card: minox, doubtType: 'other', redFlag: 'medical' }), {
      week: 1, card: minox, baselineTranscript: '', baselineMarkers: [], todayTranscript: '',
    });
    expect(c.whatItMeans).toMatch(/112/);
    expect(c.nextStepLabel).toBe('');
  });
  it('pickQuote keeps ≤ 15 words', () => {
    expect(pickQuote('a b c d e f g h i j k l m n o p q r s')!.split(' ').length).toBeLessThanOrEqual(15);
  });
});

describe('product cards', () => {
  it('at least 5 cards across 4 categories, nudges ≤ 3, sources flagged', () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(PRODUCTS.map((p) => p.category)).size).toBe(4);
    for (const p of PRODUCTS) {
      expect(p.nudges.length).toBeLessThanOrEqual(3);
      expect(['verified', 'to_verify']).toContain(p.sourceStatus);
      expect(p.phases.length).toBeGreaterThan(1);
      expect(p.redFlags.length).toBeGreaterThan(0);
    }
  });
});

import { generateSeed } from '@/content/insights-seed';
describe('insights seed', () => {
  it('is deterministic and ~360 events (incl. reorders)', () => {
    const a = generateSeed(1_700_000_000_000);
    const b = generateSeed(1_700_000_000_000);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(280);
    expect(a.length).toBeLessThanOrEqual(390);
    expect(a.filter((e) => e.kind === 'batch' && e.batch === 'GX2611').length).toBe(2);
  });
});

import { matchFaq } from '@/lib/answers/faq';
describe('how-to questions go to the product guide, worries stay with the rules', () => {
  const card = getProduct('minoxidil-5');
  it.each([
    ['Can I apply it on wet hair?', 'question'],
    ['I missed 3 days, what should I do?', 'question'],
    ['Can I go to the gym after applying?', 'question'],
    ['Can I drink alcohol while using it?', 'question'],
    ['My hair fall has increased, should I stop?', 'shedding_increase'],
    ['I read alcohol-based minoxidil is bad', 'rumour'],
    ['Nothing is changing, is it working?', 'no_change'],
    ['My scalp is itchy after applying', 'side_effect'],
  ])('%s → %s', (text, type) => expect(classifyDoubtFallback(text, card).doubtType).toBe(type));
  it('answers from the guide, and admits when the guide has no answer', () => {
    expect(matchFaq('can i apply on wet hair', card)?.a).toMatch(/dry or towel-dried scalp/);
    expect(matchFaq('I forgot to apply for 3 days', card)?.a).toMatch(/Don’t double up/);
    expect(matchFaq('what is the capital of france', card)).toBeNull();
  });
});

describe('guide answers pick the right entry', () => {
  it('skipping on purpose is not the same as a missed dose', () => {
    expect(matchFaq('is it fine if I skip it on weekends', getProduct('minoxidil-5'))?.q).toMatch(/on purpose/);
  });
  it('"BP tablets" finds the medicines entry for the energy gummies', () => {
    expect(matchFaq('I take BP tablets, can I take these too?', getProduct('t-booster'))?.q).toMatch(/other medicines/);
  });
});
