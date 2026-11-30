import type { Metadata } from 'next';
import { PastAnswers } from '@/components/screens/Lists';

export const metadata: Metadata = { title: 'Past answers' };

export default function Page() {
  return <PastAnswers />;
}
