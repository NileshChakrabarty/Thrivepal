import { z } from 'zod';
import { aiRoute } from '@/lib/server/aiRoute';
import { generateJSON } from '@/lib/server/llm';
import { AnswerCopySchema } from '@/lib/ai/schemas';

const Input = z.object({
  verdict: z.enum(['on_track', 'too_early', 'talk_to_doctor']),
  verdictLabel: z.string().max(60).optional(),
  ruleId: z.string().max(40),
  week: z.number().int().min(0).max(200),
  product: z.string().max(120),
  language: z.string().optional(), // ignored: answers are English only
  baselineTranscript: z.string().max(2000),
  todayTranscript: z.string().max(2000),
  templateDraft: z.record(z.string(), z.unknown()),
}).passthrough();

export const POST = aiRoute(Input, async (body) =>
  generateJSON({
    schema: AnswerCopySchema,
    temperature: 0.3,
    budgetMs: 8000,
    system:
      'You write the words on a single answer card. Talk to him about his situation, second person, like a sensible older brother who knows the medicine. Plain words, short sentences. ' +
      'Never describe the app. Never use these words: day one, baseline, journey, doubt, verdict, signal, moment, insight. Say "when you started" instead of "day one". ' +
      'NEVER change or contradict the verdict. Never promise results. Never diagnose. Never mention other customers. No fear, no guilt, no exclamation marks, no emoji, no upsell, no "don\'t give up". ' +
      'whereYouAre ≤ 12 words. whatItMeans: at most 2 sentences, ≤ 35 words, specific to him. nextStepLabel ≤ 6 words and must keep the same action and week number as the draft. ' +
      'thenQuote ≤ 15 words copied VERBATIM from baselineTranscript. nowQuote ≤ 15 words copied VERBATIM from todayTranscript. ' +
      'Write in plain, simple English only — no Hindi or Hinglish words. ' +
      'Never recommend, compare or rank other products, brands or treatments, and never tell him to focus on one over another. ' +
      'Say "prescribed" only when isRx is true; otherwise say "as directed on the pack". ' +
      'whatItMeans must agree with the verdict: if the verdict is too_early, never say it is time to decide or that he is in a later stage.',
    parts: [{ text: `Facts (JSON):\n${JSON.stringify(body)}\n\nThe templateDraft is a correct, safe draft — improve its specificity and warmth without changing its meaning.` }],
  }),
);
