import { z } from 'zod';
import { aiRoute, b64 } from '@/lib/server/aiRoute';
import { generateJSON, img } from '@/lib/server/gemini';
import { LabelSchema } from '@/lib/ai/schemas';

export const POST = aiRoute(
  z.object({ image: b64, products: z.array(z.object({ id: z.string(), name: z.string() })).max(20) }),
  async ({ image, products }) =>
    generateJSON({
      schema: LabelSchema,
      temperature: 0.1,
      parts: [
        img(image),
        { text: `Read this product pack/bottle label. Known products (id: name):\n${products.map((p) => `${p.id}: ${p.name}`).join('\n')}\nReturn productIdFromList only if clearly one of these, else null. batch = the batch/lot code exactly as printed, else null. expiry as YYYY-MM, else null. liquidColour = colour of any visible liquid, else "unknown".` },
      ],
    }),
);
