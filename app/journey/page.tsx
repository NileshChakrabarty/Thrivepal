import type { Metadata } from 'next';
import { JourneyHome } from '@/components/screens/JourneyHome';

export const metadata: Metadata = { title: 'Your journey' };

export default function Page() {
  return <JourneyHome />;
}
