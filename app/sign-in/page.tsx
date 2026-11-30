import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SignInScreen } from '@/components/screens/Auth';

export const metadata: Metadata = { title: 'Sign in' };

export default function Page() {
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <SignInScreen />
    </Suspense>
  );
}
