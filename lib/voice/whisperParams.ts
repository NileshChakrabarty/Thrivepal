// Whisper settings (QA-03, re-measured Dec 2026 on Groq whisper-large-v3 with Hinglish and Hindi clips):
//  - language "hi" (even with a Roman prompt) often returns Devanagari, and real voices get English words
//    written in Hindi script ("हेयर फॉल") — exactly what he can't read;
//  - language "en" + a romanised Hinglish prompt returned every clip in English letters: English words stay
//    English ("scalp", "itchy", "switch the product"), Hindi words are transliterated, not translated
//    ("Mujhe koi difference nahi dikh raha"), and red-flag words stay right.
// The prompt only biases spelling; it is never shown or stored.
export type SpeechLanguage = 'en' | 'hinglish' | 'hi';

const HINGLISH_PROMPT =
  'Hinglish: bhai, hair fall badh gaya hai, kya ye normal hai? Minoxidil, dandruff, beard, energy. Chest pain, heart racing, dizzy, chakkar, seene mein dard.';
const ENGLISH_PROMPT = 'Minoxidil, dandruff, beard, energy. Chest pain, heart racing, dizzy.';

export function whisperParams(lang: SpeechLanguage): { language: 'en' | 'hi'; prompt?: string } {
  if (lang === 'en') return { language: 'en', prompt: ENGLISH_PROMPT };
  // Hindi and Hinglish speakers: English letters out, Hindi words kept as spoken.
  return { language: 'en', prompt: HINGLISH_PROMPT };
}

export const toSpeechLanguage = (v: unknown): SpeechLanguage => (v === 'en' || v === 'hi' ? v : 'hinglish');
