import type { Metadata } from 'next';
import { Story } from '@/components/story/Story';

export const metadata: Metadata = { title: 'See how it works' };

export default function Page() {
  return <Story />;
}
