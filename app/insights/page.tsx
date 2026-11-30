import type { Metadata } from 'next';
import { Insights } from '@/components/screens/Insights';

export const metadata: Metadata = { title: 'For Mosaic' };

export default function Page() {
  return <Insights />;
}
