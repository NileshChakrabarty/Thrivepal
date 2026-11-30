import type { Metadata } from 'next';
import { Insights } from '@/components/screens/Insights';

export const metadata: Metadata = { title: 'For Mosaic' };

export default function Page() {
  return (
    <article className="flex flex-col gap-10 pt-4">
      <header>
        <p className="label-mono mb-2 text-ink-soft">For Mosaic · anonymised demo data</p>
        <h1 className="text-h1">What customers are telling us.</h1>
      </header>
      <Insights />
    </article>
  );
}
