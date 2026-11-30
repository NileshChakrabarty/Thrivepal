import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SignUpScreen } from '@/components/screens/Auth';

export const metadata: Metadata = { title: 'Create account' };

export default function Page() {
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <SignUpScreen />
    </Suspense>
  );
}
