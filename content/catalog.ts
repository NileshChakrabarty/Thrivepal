// Man Matters treatment products (from manmatters.com/sitemap-products.xml, 1 Dec 2026), each mapped to the
// guidance card Thrivepal uses for it (what's normal week by week, side effects, when to judge).
// Images are Man Matters' own product photos, self-hosted in /public/mm; links go to the product page.
// Not covered yet: skin, fitness and everyday products (body wash, deodorant, creatine, shakers).
import raw from './catalog.json';
import { findProduct } from './products';
import type { Journey, ProductCard } from '@/lib/types';

export type Concern = 'hair' | 'beard' | 'dandruff' | 'energy';
export interface Sku { id: string; name: string; price: number; url: string; img: string; concern: Concern; guide: string }

export const CATALOG = raw as Sku[];
export const CONCERNS: { id: Concern; label: string }[] = [
  { id: 'hair', label: 'Hair fall & regrowth' },
  { id: 'beard', label: 'Beard' },
  { id: 'dandruff', label: 'Dandruff' },
  { id: 'energy', label: 'Energy & stamina' },
];
export const MM_HOME = 'https://manmatters.com/';
/** Man Matters' verified doctors (hair, skin, nutrition) and how their consultation works — checked 3 Dec 2026. */
export const MM_DOCTORS = 'https://manmatters.com/pages/experts-landing';
/** The doctors page, tagged so Man Matters can see which consultations Thrivepal sent (no personal data). */
export const doctorUrl = (from: string) => {
  const u = new URL(MM_DOCTORS);
  u.searchParams.set('utm_source', 'thrivepal');
  u.searchParams.set('utm_medium', 'doctor');
  u.searchParams.set('utm_campaign', from);
  return u.toString();
};

export const findSku = (id?: string | null) => (id ? CATALOG.find((s) => s.id === id) : undefined);
/** The closest catalogue item for a guide (examples and older treatments have no exact product). */
export const skuForGuide = (guide: string) => CATALOG.find((s) => s.guide === guide);

/** The exact product this treatment is about, or the closest match for its guide. */
export function skuOf(j: Pick<Journey, 'skuId' | 'productId'>): Sku | undefined {
  return findSku(j.skuId) ?? skuForGuide(j.productId);
}
/** What he calls it: the product's real name when we know it. */
export function treatmentName(j: Pick<Journey, 'skuId' | 'productId'>, card?: ProductCard) {
  return findSku(j.skuId)?.name ?? card?.shortName ?? findProduct(j.productId)?.shortName ?? 'Your treatment';
}
/** Short label for chips and the top bar. */
export function treatmentShort(j: Pick<Journey, 'skuId' | 'productId'>, card?: ProductCard) {
  const n = findSku(j.skuId)?.name;
  if (!n) return card?.shortName ?? findProduct(j.productId)?.shortName ?? 'Your treatment';
  return n.replace(/\s*\((?:[^()]*)\)\s*/g, ' ').replace(/\s+-\s+.*$/, '').replace(/\s+/g, ' ').trim();
}
/** Where to reorder: the product page on manmatters.com. */
/** The exact product page, tagged so Man Matters can see which reorders Thrivepal brought back (no personal data). */
export const shopUrl = (j: Pick<Journey, 'skuId' | 'productId'>, medium: 'refill' | 'smaller_pack' | 'product' = 'refill') => {
  const u = new URL(skuOf(j)?.url ?? MM_HOME);
  u.searchParams.set('utm_source', 'thrivepal');
  u.searchParams.set('utm_medium', medium);
  u.searchParams.set('utm_campaign', j.productId);
  return u.toString();
};
