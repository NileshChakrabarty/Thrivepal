import { z } from 'zod';
import { aiRoute } from '@/lib/server/aiRoute';
import { generateJSON } from '@/lib/server/gemini';
import { BaselineSchema } from '@/lib/ai/schemas';

export const POST = aiRoute(
  z.object({ text: z.string().min(1).max(2000), productId: z.string().max(40), dimensions: z.array(z.string()).max(10) }),
  async ({ text, dimensions }) =>
    generateJSON({
      schema: BaselineSchema,
      temperature: 0.2,
      parts: [{ text: `A man describes where he is on day one of treatment (English, Hinglish or Hindi). Extract up to 5 concrete markers he could compare against later. Each label ≤ 4 words, plain English, his situation not advice (e.g. "Thinning at temples", "Avoids group photos"). dimension must be one of: ${dimensions.join(', ')}, or "custom". hopes: his hope in ≤ 12 words. Text:\n"""${text}"""` }],
    }),
);
