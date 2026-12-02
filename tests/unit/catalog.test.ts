import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG, CONCERNS, shopUrl, skuOf, treatmentShort } from '@/content/catalog';
import { findProduct } from '@/content/products';

describe('Man Matters catalogue', () => {
  it('every product has a guidance card, a self-hosted image and a manmatters.com product link', () => {
    expect(CATALOG.length).toBeGreaterThan(30);
    for (const s of CATALOG) {
      expect(findProduct(s.guide), s.name).toBeTruthy();
      expect(existsSync(`public${s.img}`), s.img).toBe(true);
      expect(s.url).toMatch(/^https:\/\/manmatters\.com\/dp\//);
      expect(CONCERNS.map((c) => c.id)).toContain(s.concern);
      expect(s.price).toBeGreaterThan(0);
    }
  });
  it('a treatment without an exact product falls back to the closest one for its guide', () => {
    expect(skuOf({ productId: 'minoxidil-5' })?.guide).toBe('minoxidil-5');
    expect(shopUrl({ productId: 'nope' })).toMatch(/^https:\/\/manmatters\.com\/\?utm_source=thrivepal&/);
  });
  it('short names drop pack sizes in brackets', () => {
    const s = CATALOG.find((x) => /\(.*\)/.test(x.name))!;
    expect(treatmentShort({ skuId: s.id, productId: s.guide })).not.toMatch(/\(/);
  });
});
