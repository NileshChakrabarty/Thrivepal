// Structured-output contracts — shared by server (Groq JSON schema + Zod re-validation) and client.
import { z } from 'zod';

const conf = z.enum(['low', 'medium', 'high']);

export const LabelSchema = z.object({
  productGuess: z.string(),
  productIdFromList: z.string().nullable(),
  batch: z.string().nullable(),
  expiry: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  liquidColour: z.enum(['clear', 'light_yellow', 'yellow', 'dark', 'unknown']),
  confidence: conf,
});
export type LabelResult = z.infer<typeof LabelSchema>;

export const CompareSchema = z.object({
  comparison: z.enum(['less_visible_scalp', 'about_same', 'more_visible_scalp', 'unclear']),
  notes: z.string(),
  confidence: conf,
});
export type CompareResult = z.infer<typeof CompareSchema>;

export const CloseupSchema = z.object({
  flakes: z.number().int().min(0).max(3),
  redness: z.number().int().min(0).max(3),
  notes: z.string(),
  confidence: conf,
});
export type CloseupResult = z.infer<typeof CloseupSchema>;

export const BaselineSchema = z.object({
  markers: z.array(z.object({ label: z.string().max(40), dimension: z.string() })).max(5),
  hopes: z.string(),
  mood: z.enum(['worried', 'neutral', 'hopeful']),
});
export type BaselineResult = z.infer<typeof BaselineSchema>;

export const ClassifySchema = z.object({
  doubtType: z.enum(['shedding_increase', 'no_change', 'side_effect', 'worth_it', 'product_issue', 'rumour', 'question', 'other']),
  details: z.object({
    symptomKeys: z.array(z.string()).optional(),
    rumourKey: z.string().nullable().optional(),
    mentionsRedFlag: z.boolean(),
    redFlagKind: z.enum(['none', 'medical', 'self_harm']).optional(),
    moneyMentioned: z.boolean().optional(),
    sentiment: z.enum(['worried', 'neutral', 'hopeful']),
  }),
  needsCapture: z.enum(['drain', 'aligned_photo', 'closeup', 'bottle', 'none']),
});
export type ClassifyResult = z.infer<typeof ClassifySchema>;

export const AnswerCopySchema = z.object({
  whereYouAre: z.string().max(200),
  whatItMeans: z.string().max(420),
  nextStepLabel: z.string().max(70),
  thenQuote: z.string().max(140),
  nowQuote: z.string().max(140),
});
export type AnswerCopyResult = z.infer<typeof AnswerCopySchema>;

/** A grounded answer to a how-to question: only from the product's guide, or "not covered". */
export const AskSchema = z.object({
  covered: z.boolean(),
  answer: z.string().max(450),
  basedOn: z.string().max(160).optional(),
});
export type AskResult = z.infer<typeof AskSchema>;
