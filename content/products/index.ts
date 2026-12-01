import type { ProductCard } from '@/lib/types';
import minoxidil from './minoxidil-5.json';
import biotin from './biotin-gummies.json';
import beard from './beard-minoxidil.json';
import booster from './t-booster.json';
import keto from './keto-shampoo.json';
import dht from './dht-shampoo.json';
import oral from './oral-minoxidil.json';
import serum from './hair-serum.json';

export const PRODUCTS = [minoxidil, oral, serum, biotin, beard, booster, keto, dht] as unknown as ProductCard[];

export function getProduct(id: string): ProductCard {
  const p = PRODUCTS.find((c) => c.id === id);
  if (!p) throw new Error(`Unknown product card: ${id}`);
  return p;
}

export function findProduct(id?: string | null): ProductCard | undefined {
  return id ? PRODUCTS.find((c) => c.id === id) : undefined;
}
