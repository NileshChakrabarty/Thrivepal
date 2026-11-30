import { z } from 'zod';
import { aiRoute, b64 } from '@/lib/server/aiRoute';
import { generateJSON, img } from '@/lib/server/gemini';
import { CompareSchema } from '@/lib/ai/schemas';

export const POST = aiRoute(
  z.object({ dayOne: b64, today: b64, view: z.string().max(30), metrics: z.record(z.string(), z.unknown()).optional() }),
  async ({ dayOne, today, view, metrics }) =>
    generateJSON({
      schema: CompareSchema,
      temperature: 0.2,
      system: 'You compare two photos of the same scalp/beard view taken weeks apart. Report only visible scalp (or patchiness) trend. No counts, no stages, no diagnosis.',
      parts: [
        { text: `View: ${view}. Image 1 = day one. Image 2 = today.` },
        img(dayOne),
        img(today),
        { text: `Capture metrics: ${JSON.stringify(metrics ?? {})}. If lighting/angle differ a lot or the area isn't visible, use "unclear" or low confidence. notes: one plain sentence.` },
      ],
    }),
  6_000_000,
);
