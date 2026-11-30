import { Suspense, use } from 'react';
import type { Metadata } from 'next';
import { DoctorSummary } from '@/components/screens/DoctorSummary';

export const metadata: Metadata = { title: 'Doctor summary' };

function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DoctorSummary id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
      <Inner params={params} />
    </Suspense>
  );
}
