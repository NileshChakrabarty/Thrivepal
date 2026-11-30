import type { Metadata } from 'next';
import { Decide } from '@/components/screens/Decide';

export const metadata: Metadata = { title: 'Decide' };

export default function Page() {
  return <Decide />;
}
