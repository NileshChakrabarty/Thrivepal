import { InkButton } from '@/components/primitives/base';

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="mx-auto flex min-h-[60vh] w-full max-w-[760px] flex-col items-center justify-center px-5 py-16 text-center" data-testid="not-found">
      <p className="label-mono mb-3 text-teal-ink">A little off track</p>
      <h1 id="not-found-title" tabIndex={-1} className="font-display text-[38px] font-extrabold leading-[44px] tracking-tight md:text-[52px] md:leading-[58px]">This page isn’t here.</h1>
      <p className="mt-4 max-w-[440px] text-[18px] leading-7 text-ink-soft">No worries. Your answers and treatment are still safe. Head back home and we’ll pick up where you left off.</p>
      <div className="mt-8 w-full max-w-[320px]"><InkButton href="/">Back to home</InkButton></div>
    </section>
  );
}
