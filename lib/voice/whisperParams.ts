// Whisper settings per answer language (QA-03). Measured on Groq whisper-large-v3 (Nov 2026):
//  - language "hi" alone turns English speech into Devanagari gibberish ("chest pain" lost);
//  - no language turns "chest pain" into "chased pain";
//  - "hi" + a short romanised Hinglish prompt keeps English as English and Hinglish in Roman letters,
//    and gets the red-flag words right. The prompt only biases spelling; it is never shown or stored.
export type SpeechLanguage = 'en' | 'hinglish' | 'hi';

const HINGLISH_PROMPT =
  'Hinglish: bhai, hair fall badh gaya hai, kya ye normal hai? Minoxidil, dandruff, beard, energy. Chest pain, heart racing, dizzy, chakkar, seene mein dard.';
const ENGLISH_PROMPT = 'Minoxidil, dandruff, beard, energy. Chest pain, heart racing, dizzy.';

export function whisperParams(lang: SpeechLanguage): { language: 'en' | 'hi'; prompt?: string } {
  if (lang === 'en') return { language: 'en', prompt: ENGLISH_PROMPT };
  // Hindi and Hinglish speakers both get the romanised prompt: answers are read in English letters.
  return { language: 'hi', prompt: HINGLISH_PROMPT };
}

export const toSpeechLanguage = (v: unknown): SpeechLanguage => (v === 'en' || v === 'hi' ? v : 'hinglish');
