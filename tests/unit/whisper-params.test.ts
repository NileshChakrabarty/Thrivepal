// Regression for QA-03: the default Hinglish setting must not send speech to Whisper as bare Hindi.
import { describe, expect, it } from 'vitest';
import { toSpeechLanguage, whisperParams } from '@/lib/voice/whisperParams';

describe('whisperParams', () => {
  it('Hinglish (the default) = hi + a romanised prompt with the red-flag words', () => {
    const p = whisperParams('hinglish');
    expect(p.language).toBe('hi');
    expect(p.prompt).toMatch(/bhai/);
    expect(p.prompt).toMatch(/chest pain/i);
  });
  it('English = en', () => expect(whisperParams('en').language).toBe('en'));
  it('Hindi = hi without a Roman prompt', () => expect(whisperParams('hi')).toEqual({ language: 'hi' }));
  it('unknown or missing setting falls back to Hinglish', () => {
    expect(toSpeechLanguage(null)).toBe('hinglish');
    expect(toSpeechLanguage('xx')).toBe('hinglish');
    expect(toSpeechLanguage('en')).toBe('en');
  });
});
