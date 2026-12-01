import type { Metadata } from 'next';
import { AddTreatment } from '@/components/screens/AddTreatment';

export const metadata: Metadata = { title: 'Add a treatment' };

export default function Page() {
  return <AddTreatment />;
}
