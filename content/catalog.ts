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

/** Other Man Matters services Thrivepal points to when they are the natural next step — never as an upsell.
 *  Each was opened and read on 3 Dec 2026; the line says what the page itself offers. */
export const MM_SERVICES = {
  doctors: { url: 'https://manmatters.com/pages/experts-landing', name: 'Man Matters doctors', what: 'Verified hair, skin and nutrition doctors you can consult.' },
  bloodTest: { url: 'https://manmatters.com/pages/blood-test-notify', name: 'Man Matters blood test', what: 'Checks thyroid, stored iron and key vitamins. At-home sample collection, report in about 24 hours.' },
  hairTest: { url: 'https://manmatters.com/hair-platform', name: 'Man Matters hair test', what: 'A doctor-led hair test that looks at what is behind your hair fall before you pick a treatment.' },
  contact: { url: 'https://manmatters.com/contactus', name: 'Man Matters support', what: 'Chat with their team on the Man Matters app about an order, a pack or a refund.' },
  help: { url: 'https://manmatters.com/faq', name: 'Man Matters help', what: 'Orders and returns, shipping and delivery, payments.' },
  evidence: { url: 'https://manmatters.com/clinical-excellence', name: 'Man Matters clinical evidence', what: 'Their published trials and how their treatments are tested.' },
  blog: { url: 'https://manmatters.com/blog/', name: 'Man Matters blog', what: 'Doctor-reviewed guides on hair, beard, skin and health.' },
} as const;
export type MmService = keyof typeof MM_SERVICES;

/** A Man Matters service page, tagged so Man Matters can see Thrivepal sent him there (no personal data). */
export const serviceUrl = (service: MmService, from: string) => {
  const u = new URL(MM_SERVICES[service].url);
  u.searchParams.set('utm_source', 'thrivepal');
  u.searchParams.set('utm_medium', service);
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
