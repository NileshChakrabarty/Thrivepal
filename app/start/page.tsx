import type { Metadata } from 'next';
import { DayZero } from '@/components/screens/DayZero';

export const metadata: Metadata = { title: 'Day one' };

export default function Page() {
  return <DayZero />;
}
