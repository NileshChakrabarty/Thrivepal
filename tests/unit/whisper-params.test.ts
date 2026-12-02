// The app is English only: speech always goes to Whisper as English, with the red-flag words in the prompt.
import { describe, expect, it } from 'vitest';
import { toSpeechLanguage, whisperParams } from '@/lib/voice/whisperParams';

describe('whisperParams', () => {
  it('always English, with the red-flag words', () => {
    const p = whisperParams();
    expect(p.language).toBe('en');
    expect(p.prompt).toMatch(/chest pain/i);
    expect(p.prompt).not.toMatch(/bhai|hinglish/i);
  });
  it('any stored setting becomes English', () => {
    expect(toSpeechLanguage(null)).toBe('en');
    expect(toSpeechLanguage('hinglish')).toBe('en');
    expect(toSpeechLanguage('hi')).toBe('en');
  });
});
