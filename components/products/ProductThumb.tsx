'use client';
// The exact Man Matters product, as a small photo beside its name. Hidden in discreet mode, like the name.
import Image from 'next/image';
import { skuOf } from '@/content/catalog';
import type { Journey } from '@/lib/types';
import { cx } from '@/components/ui/base';

export function ProductThumb({ journey, size = 40, className }: { journey: Journey; size?: number; className?: string }) {
  const sku = skuOf(journey);
  if (!sku) return null;
  return (
    <span className={cx('discreet-hide relative inline-block shrink-0 overflow-hidden rounded-[10px] bg-[#eef3fb] ring-1 ring-ink/10', className)} style={{ width: size, height: size }}>
      <Image src={sku.img} alt="" fill sizes={`${size}px`} className="object-cover" />
    </span>
  );
}
