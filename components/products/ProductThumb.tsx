'use client';
// The exact Man Matters product, as a small photo beside its name. With `link`, it opens that product on
// manmatters.com (new tab, tagged). Hidden in discreet mode, like the name.
import Image from 'next/image';
import { shopUrl, skuOf } from '@/content/catalog';
import type { Journey } from '@/lib/types';
import { cx } from '@/components/ui/base';

export function ProductThumb({ journey, size = 40, className, link = false }: { journey: Journey; size?: number; className?: string; link?: boolean }) {
  const sku = skuOf(journey);
  if (!sku) return null;
  const cls = cx('discreet-hide relative inline-block shrink-0 overflow-hidden rounded-[10px] bg-[#eef3fb] ring-1 ring-ink/10', link && 'transition-transform hover:scale-105', className);
  const img = <Image src={sku.img} alt="" fill sizes={`${size}px`} className="object-cover" />;
  return link
    ? <a href={shopUrl(journey, 'product')} target="_blank" rel="noopener noreferrer" className={cls} style={{ width: size, height: size }} aria-label={`${sku.name} on Man Matters`} data-testid="product-link">{img}</a>
    : <span className={cls} style={{ width: size, height: size }}>{img}</span>;
}
