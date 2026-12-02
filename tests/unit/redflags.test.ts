// Regression for QA-02 (and a guard against over-matching): red-flag phrases in English, Hinglish and Hindi.
import { describe, expect, it } from 'vitest';
import { detectRedFlag } from '@/lib/answers/classify';

describe('self-harm phrases → self_harm', () => {
  for (const p of [
    'mujhe jeene ka mann nahi karta', 'jeene ka man nahi hai', 'jine ki ichha nahi rahi', 'main marna chahta hoon', 'mar jana chahta hu',
    'zindagi se tang aa gaya hoon', 'khudkushi ke baare mein soch raha hoon', 'sab khatam kar dun', 'I don’t feel like living', "I don't feel like living anymore",
    'life is not worth living', 'better off dead', 'I want to take my own life', 'I want to kill myself',
    'मुझे जीने का मन नहीं करता', 'मैं मर जाना चाहता हूँ', 'खुदकुशी', 'जिंदगी से तंग आ गया हूँ',
  ]) it(p, () => expect(detectRedFlag(p.replace('’', "'"))).toBe('self_harm'));
});

describe('medical red flags → medical', () => {
  for (const p of ['I have chest pain', 'seene mein dard ho raha hai', 'dil bahut tez dhadak raha hai', 'mujhe chakkar aa rahe hain', 'chehra sooj gaya hai', 'my heart is racing'])
    it(p, () => expect(detectRedFlag(p)).toBe('medical'));
});

describe('ordinary sentences are not red flags', () => {
  for (const p of ['my hair fall has increased', 'mera mann nahi karta lagane ka', 'is it worth the money', 'I feel like it is not working', 'kuch farak nahi pada', 'jeans are tight', 'I live in Pune', 'the bottle smells different'])
    it(p, () => expect(detectRedFlag(p)).toBeNull());
});

