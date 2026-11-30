import { Suspense, use } from 'react';
import type { Metadata } from 'next';
import { AnswerScreen } from '@/components/screens/AnswerScreen';

export const metadata: Metadata = { title: 'Your answer' };

function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AnswerScreen id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <Inner params={params} />
    </Suspense>
  );
}
