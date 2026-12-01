import { describe, expect, it } from 'vitest';
import { hasDevanagari, romanize } from '@/lib/voice/romanize';

describe('romanize: Hindi script → Hinglish in English letters', () => {
  it.each([
    ['बाल झड़ रहे हैं', 'Baal jhad rahe hain'],
    ['भाई हेयर फॉल बढ़ गया है, क्या ये नॉर्मल है?', 'Bhai hair fall badh gaya hai, kya ye normal hai?'],
    ['मैं इसे छोड़ना चाहता हूँ', 'Main ise chhodna chaahta hoon'],
    ['कुछ नहीं बदल रहा', 'Kuch nahi badal raha'],
    ['समझ नहीं आ रहा', 'Samajh nahi aa raha'],
    ['सीने में दर्द', 'Seene mein dard'],
  ])('%s', (hi, en) => {
    const out = romanize(hi);
    expect(hasDevanagari(out)).toBe(false);
    expect(out.toLowerCase()).toBe(en.toLowerCase());
  });
  it('leaves English and mixed Roman text alone', () => {
    expect(romanize('Bhai, hair fall badh gaya')).toBe('Bhai, hair fall badh gaya');
  });
  it('mixed scripts: only the Hindi part changes', () => {
    expect(romanize('minoxidil लगाने के बाद itching')).toBe('minoxidil lagane ke baad itching');
  });
});

import { tidyHinglish } from '@/lib/voice/romanize';
describe('tidyHinglish: one spelling for common words, English untouched', () => {
  it.each([
    ['Mujhe koi difference naheen dikh raha.', 'Mujhe koi difference nahi dikh raha.'],
    ['Mera scalp bahoot sticky aur itchy ho gaya hai', 'Mera scalp bahut sticky aur itchy ho gaya hai'],
    ['Mujhi product switch karna chaheye?', 'Mujhe product switch karna chahiye?'],
    ['Should I switch the product?', 'Should I switch the product?'],
    ['Hey bhai, is this normal?', 'Hey bhai, is this normal?'],
  ])('%s', (raw, out) => expect(tidyHinglish(raw)).toBe(out));
});
