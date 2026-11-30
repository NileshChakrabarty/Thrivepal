import { z } from 'zod';
import { aiRoute, b64 } from '@/lib/server/aiRoute';
import { generateJSON, img } from '@/lib/server/gemini';
import { CloseupSchema } from '@/lib/ai/schemas';

export const POST = aiRoute(z.object({ image: b64 }), async ({ image }) =>
  generateJSON({
    schema: CloseupSchema,
    temperature: 0.1,
    parts: [img(image), { text: 'Close-up of scalp or skin. Rate visible flakes 0-3 and visible redness 0-3. notes: one neutral sentence describing what is visible, no diagnosis.' }],
  }),
);
