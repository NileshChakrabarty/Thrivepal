import { z } from 'zod';
import { aiRoute } from '@/lib/server/aiRoute';
import { generateJSON } from '@/lib/server/llm';
import { ClassifySchema } from '@/lib/ai/schemas';

export const POST = aiRoute(
  z.object({
    text: z.string().min(1).max(2000),
    productId: z.string().max(40),
    effects: z.array(z.string()).max(12),
    rumours: z.array(z.object({ key: z.string(), claim: z.string() })).max(12),
  }),
  async ({ text, effects, rumours }) =>
    generateJSON({
      schema: ClassifySchema,
      temperature: 0.1,
      system:
        'Classify a worried message from a man on treatment. doubtType: shedding_increase (more hair fall), no_change (not seeing results), side_effect (sticky, dry, itchy, irritation, stomach etc.), worth_it (value/price), product_issue (bottle/pack colour, smell, expiry, batch), rumour (something read or heard), question (how to use it: applying, missed doses, washing, timing, combining with other things — information, NOT a worry about results or side effects), other. ' +
        'mentionsRedFlag = true for chest pain, palpitations/racing heart, dizziness, fainting, severe rash or swelling of face/lips, breathing trouble, yellow eyes/skin, or any self-harm/suicidal statement; redFlagKind accordingly. ' +
        'needsCapture: aligned_photo for shedding and no_change, closeup for side_effect, bottle for product_issue, none otherwise.',
      parts: [{ text: `Known side-effect keys: ${effects.join(', ')}. Known rumour keys: ${rumours.map((r) => `${r.key} = "${r.claim}"`).join('; ')}. Use only these keys in symptomKeys/rumourKey (rumourKey null if none fits).\nMessage:\n"""${text}"""` }],
    }),
);
