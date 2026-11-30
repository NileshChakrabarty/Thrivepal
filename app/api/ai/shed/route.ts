import { z } from 'zod';
import { aiRoute, b64 } from '@/lib/server/aiRoute';
import { generateJSON, img } from '@/lib/server/gemini';
import { ShedSchema } from '@/lib/ai/schemas';

export const POST = aiRoute(z.object({ image: b64 }), async ({ image }) =>
  generateJSON({
    schema: ShedSchema,
    temperature: 0.1,
    parts: [img(image), { text: 'Estimate how many shed hairs are visible on this surface (drain, pillow, comb or tissue). range = [low, high] plausible count. surfaceOk = false if the surface is cluttered, hairs are not visible, or this is not a photo of shed hairs.' }],
  }),
);
