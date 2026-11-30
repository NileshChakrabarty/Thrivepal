import { z } from 'zod';
import { aiRoute } from '@/lib/server/aiRoute';
import { generateJSON } from '@/lib/server/gemini';
import { AnswerCopySchema } from '@/lib/ai/schemas';

const Input = z.object({
  verdict: z.enum(['on_track', 'too_early', 'talk_to_doctor']),
  verdictLabel: z.string().max(60).optional(),
  ruleId: z.string().max(40),
  week: z.number().int().min(0).max(200),
  product: z.string().max(120),
  language: z.enum(['en', 'hinglish', 'hi']),
  baselineTranscript: z.string().max(2000),
  todayTranscript: z.string().max(2000),
  templateDraft: z.record(z.string(), z.unknown()),
}).passthrough();

export const POST = aiRoute(Input, async (body) =>
  generateJSON({
    schema: AnswerCopySchema,
    temperature: 0.5,
    budgetMs: 8000,
    system:
      'You write the words on a single answer card. Warm, plain, second person, short sentences, like a sensible older brother who knows the medicine. ' +
      'NEVER change or contradict the verdict. Never promise results. Never diagnose. Never mention other customers. No fear, no guilt, no exclamation marks, no emoji, no upsell, no "don\'t give up". ' +
      'whereYouAre ≤ 20 words, specific to his week and phase. whatItMeans ≤ 45 words, specific to him. nextStepLabel ≤ 8 words and must keep the same action and week number as the draft. ' +
      'thenQuote ≤ 15 words copied VERBATIM from baselineTranscript. nowQuote ≤ 15 words copied VERBATIM from todayTranscript. ' +
      'Language: en = simple English; hinglish = simple English with at most one light Hinglish touch (e.g. "Bhai,"); hi = simple Hindi in Devanagari (quotes stay verbatim).',
    parts: [{ text: `Facts (JSON):\n${JSON.stringify(body)}\n\nThe templateDraft is a correct, safe draft — improve its specificity and warmth without changing its meaning.` }],
  }),
);
