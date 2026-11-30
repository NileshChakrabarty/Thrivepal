import type { Metadata } from 'next';
import { DoubtFlow } from '@/components/screens/DoubtFlow';

export const metadata: Metadata = { title: 'Something feels off' };

export default function Page() {
  return <DoubtFlow />;
}
