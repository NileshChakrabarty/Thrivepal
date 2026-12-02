import { describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const { cleanTranscript } = await import('@/lib/server/whisper');

describe('speech-to-text never invents words on silence', () => {
  it('drops a transcript that is only a stock filler phrase', () => {
    for (const t of ['Thank you.', 'Thanks for watching!', ' you ', '[Music]', 'Bye.']) expect(cleanTranscript({ text: t })).toBe('');
  });
  it('drops segments Whisper itself says are not speech', () => {
    expect(cleanTranscript({ segments: [{ text: ' Thank you.', no_speech_prob: 0.9, avg_logprob: -1 }] })).toBe('');
    expect(cleanTranscript({ segments: [{ text: ' My hair is falling more', no_speech_prob: 0.02, avg_logprob: -0.2 }, { text: ' Thank you.', no_speech_prob: 0.92, avg_logprob: -0.9 }] })).toBe('My hair is falling more');
  });
  it('keeps real speech, including "thank you" inside a sentence', () => {
    expect(cleanTranscript({ text: 'Thank you, but my scalp itches since week two' })).toBe('Thank you, but my scalp itches since week two');
    expect(cleanTranscript({ segments: [{ text: ' Is shedding normal at week 3?', no_speech_prob: 0.1, avg_logprob: -0.3 }] })).toBe('Is shedding normal at week 3?');
  });
});
