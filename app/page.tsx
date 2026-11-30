import Link from 'next/link';
import { PERSONAS } from '@/content/personas';
import { getProduct } from '@/content/products';
import { LinePortrait } from '@/components/illustrations';

const TILT = ['-rotate-[2.2deg]', 'rotate-[1.6deg]', 'rotate-[1.2deg]', '-rotate-[2.6deg]'];

export default function Landing() {
  return (
    <div className="flex flex-col pt-6">
      <h1 className="font-serif text-[46px] leading-[48px] tracking-[-0.015em] text-ink">
        Is it working?
        <br />
        <span className="italic">Ask your day one.</span>
      </h1>
      <p className="mt-5 max-w-[32ch] text-[17px] leading-[25px] text-ink-soft">
        A quiet companion for your Man Matters treatment. 90 seconds to start. Then it waits until you need it.
      </p>

      <section aria-labelledby="samples" className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="samples" className="label-mono text-ink">Try a sample journey</h2>
          <span className="label-mono text-ink-soft">no sign-up</span>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
          {PERSONAS.map((p, i) => {
            const card = getProduct(p.productId);
            return (
              <li key={p.id}>
                <Link
                  href={`/doubt?sample=${p.id}`}
                  data-testid={`persona-${p.id}`}
                  className={`group block h-full rounded-[10px] border border-rule bg-sheet p-3 shadow-[0_1px_0_rgba(27,26,23,0.05)] transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] hover:rotate-0 focus-visible:rotate-0 active:rotate-0 ${TILT[i]}`}
                >
                  <div className="flex items-start justify-between border-b border-rule pb-2">
                    <span>
                      <span className="block font-serif text-[20px] leading-6 text-ink">{p.name}, {p.age}</span>
                      <span className="label-mono text-[10px] text-ink-soft">{p.label}</span>
                    </span>
                    <LinePortrait variant={p.portrait.variant} className="-mr-1 -mt-1 size-11 shrink-0 text-ink" />
                  </div>
                  <p className="mt-2 font-serif text-[16px] italic leading-[20px] text-ink">“{p.doubt.text}”</p>
                  <p className="label-mono mt-2 text-[10px] text-ink-soft">{card.shortName}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Link href="/start" className="mt-8 inline-flex min-h-11 items-center self-start font-serif text-[22px] text-kohl underline decoration-rule-strong decoration-1 underline-offset-[6px] hover:decoration-kohl" data-testid="start-my-own">
        Start my own →
      </Link>

      <section aria-label="How it works" className="mt-12">
        <h2 className="label-mono mb-4 text-ink-soft">How it works</h2>
        <div className="relative">
          <svg viewBox="0 0 300 16" className="h-4 w-full" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="8" x2="300" y2="8" stroke="var(--ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            {Array.from({ length: 31 }, (_, i) => (
              <line key={i} x1={i * 10} x2={i * 10} y1={i === 0 || i === 15 || i === 30 ? 1 : 5} y2={i === 0 || i === 15 || i === 30 ? 15 : 11} stroke={i === 0 || i === 15 || i === 30 ? 'var(--ink)' : 'var(--rule-strong)'} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <ol className="mt-3 grid grid-cols-3 gap-2">
            <li>
              <span className="block font-serif text-[19px] leading-6">day one</span>
              <span className="text-small block text-ink-soft">Pack, photos, your own words.</span>
            </li>
            <li className="text-center">
              <span className="block font-serif text-[19px] italic leading-6 text-ink-soft">silence</span>
              <span className="text-small block text-ink-soft">No streaks. No daily tasks.</span>
            </li>
            <li className="text-right">
              <span className="block font-serif text-[19px] leading-6">ask when it matters</span>
              <span className="text-small block text-ink-soft">One honest card.</span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
