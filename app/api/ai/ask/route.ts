import { z } from 'zod';
import { aiRoute } from '@/lib/server/aiRoute';
import { generateJSON } from '@/lib/server/llm';
import { AskSchema } from '@/lib/ai/schemas';
import { findProduct } from '@/content/products';

// Information questions, answered ONLY from this product's guide (how to use it, missed doses, combining,
// what to expect). Decisions — keep going, stop, see a doctor — are never made here; the rules make those.
export const POST = aiRoute(
  z.object({ question: z.string().min(1).max(600), productId: z.string().max(40), productName: z.string().max(160) }),
  async ({ question, productId, productName }) => {
    const card = findProduct(productId);
    if (!card) return { covered: false, answer: '' };
    const guide = {
      product: productName,
      prescriptionOnly: !!card.isRx,
      howToUse: card.faq ?? [],
      whatToExpect: card.expectations,
      commonEffects: card.commonEffects.map((e) => ({ effect: e.label, tips: e.tips, seeADoctorIf: e.seeDoctorIf })),
      storage: card.storage,
      myths: card.rumours.map((r) => ({ claim: r.claim, answer: r.answer })),
    };
    return generateJSON({
      schema: AskSchema,
      temperature: 0.1,
      budgetMs: 6000,
      system:
        'You answer one practical question about a Man Matters product, using ONLY the facts in the product guide JSON. ' +
        'If the guide does not clearly answer it, set covered=false and answer="" — never guess, never use outside knowledge. ' +
        'If covered: at most 3 short sentences, second person, plain English, warm and direct. basedOn = the guide entry you used. ' +
        'Never change or suggest a dose beyond the guide, never diagnose, never recommend other products or brands, never promise results. ' +
        'For prescription products, defer dosing to his doctor. Do not decide whether he should continue or stop.',
      parts: [{ text: `Product guide (JSON):\n${JSON.stringify(guide)}\n\nHis question:\n"""${question}"""` }],
    });
  },
);
