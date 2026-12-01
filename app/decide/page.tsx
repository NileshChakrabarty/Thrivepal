import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Decide } from '@/components/screens/Decide';

export const metadata: Metadata = { title: 'Refill or stop' };

export default function Page() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <Decide />
    </Suspense>
  );
}
