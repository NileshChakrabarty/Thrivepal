import Link from 'next/link';
import { Spot } from '@/components/illustrations/Spots';

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col items-center justify-center py-16 text-center" data-testid="not-found">
      <Spot kind="stop" className="size-36" />
      <h1 className="text-h1 mt-4">This page isn’t here.</h1>
      <p className="mt-2 text-ink-soft">The link may be old. Everything you need starts from home.</p>
      <Link href="/" className="tp-press mt-6 inline-flex min-h-[52px] items-center rounded-full bg-ink px-7 text-[17px] font-bold text-cream">Go to home</Link>
    </div>
  );
}
