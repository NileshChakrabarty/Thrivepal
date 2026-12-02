'use client';
// "How do I…?" questions: answered from the product's guide only. AI first (it understands any phrasing),
// the on-device match when AI is unavailable, and an honest "not in your guide — ask a doctor" otherwise.
import { callAI } from './ai/client';
import { AskSchema } from './ai/schemas';
import { matchFaq } from './faq';
import type { ProductCard } from './types';

export interface InfoAnswer { covered: boolean; answer: string; basedOn?: string; source: 'ai' | 'guide' }

export async function askProduct(question: string, card: ProductCard, productName: string): Promise<InfoAnswer> {
  const ai = await callAI('ask', { question, productId: card.id, productName }, AskSchema, 8000);
  if (ai.data?.covered && ai.data.answer.trim()) return { covered: true, answer: ai.data.answer.trim(), basedOn: ai.data.basedOn, source: 'ai' };
  const local = matchFaq(question, card);
  if (local) return { covered: true, answer: local.a, basedOn: local.q, source: 'guide' };
  return { covered: false, answer: '', source: ai.data ? 'ai' : 'guide' };
}
