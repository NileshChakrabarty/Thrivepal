import 'server-only';
// Hindi script in a transcript → Hinglish in English letters. A model first (it knows "हेयर फॉल" is "hair fall"),
// the rule-based romaniser if the model is busy, slow, or slips back into Devanagari.
import { z } from 'zod';
import { generateJSON, llmKey } from './llm';
import { hasDevanagari, tidyHinglish } from '@/lib/voice/romanize';

const Out = z.object({ text: z.string().max(2000) });

export async function toHinglish(text: string): Promise<string> {
  if (!hasDevanagari(text)) return tidyHinglish(text);
  if (llmKey()) {
    try {
      const r = await generateJSON({
        schema: Out,
        temperature: 0,
        budgetMs: 5000,
        system:
          'Transliterate this voice-note transcript into Hinglish written only in English (Latin) letters, the way young Indians text. ' +
          'Keep the exact words and meaning; do not translate Hindi words into English and do not add anything. ' +
          'English words spoken in Hindi script go back to normal English spelling ("हेयर फॉल" → "hair fall", "डॉक्टर" → "doctor"). Never output Devanagari.',
        parts: [{ text: JSON.stringify({ transcript: text }) }],
      });
      if (r.text.trim() && !hasDevanagari(r.text)) return tidyHinglish(r.text.trim());
    } catch { /* fall through */ }
  }
  return tidyHinglish(text);
}
