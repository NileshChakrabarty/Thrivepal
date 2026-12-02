// Whisper settings. The app is English only: language "en" keeps every transcript in English, and a short
// prompt biases the spelling of product names and the red-flag words. The prompt is never shown or stored.
export type SpeechLanguage = 'en';

const ENGLISH_PROMPT = 'Minoxidil, finasteride, biotin, shilajit, dandruff, beard, energy. Chest pain, heart racing, dizzy, fainting.';

export function whisperParams(_lang: SpeechLanguage = 'en'): { language: 'en'; prompt: string } {
  return { language: 'en', prompt: ENGLISH_PROMPT };
}

export const toSpeechLanguage = (_v: unknown): SpeechLanguage => 'en';
