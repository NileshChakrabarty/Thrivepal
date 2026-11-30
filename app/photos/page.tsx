import type { Metadata } from 'next';
import { MyPhotos } from '@/components/screens/Lists';

export const metadata: Metadata = { title: 'My photos' };

export default function Page() {
  return <MyPhotos />;
}
