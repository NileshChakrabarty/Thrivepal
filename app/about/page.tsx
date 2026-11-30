import type { Metadata } from 'next';
import Link from 'next/link';
import { PRODUCTS } from '@/content/products';
import { InkButton } from '@/components/primitives/base';

export const metadata: Metadata = { title: 'About' };

export default function About() {
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-8 pt-4 md:pt-8" data-testid="about">
      <header>
        <h1 className="text-h1">About</h1>
        <p className="mt-2 text-ink-soft">Not medical advice. Not an official Man Matters product.</p>
      </header>

      <section className="rounded-[28px] border-2 border-ink bg-blush p-5 text-on-color md:p-7">
        <h2 className="text-h2">In an emergency</h2>
        <p className="mt-2 text-[16px] font-medium leading-[24px]">Call 112. If you’re struggling emotionally, Tele-MANAS is free on 14416, all day, every day.</p>
      </section>

      <section>
        <h2 className="text-h2">Where the facts come from</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Answers follow fixed rules for each product. A doctor hasn’t reviewed this information yet.</p>
        <ul className="mt-3 flex flex-col divide-y-2 divide-line rounded-[24px] border-2 border-line bg-card px-5">
          {PRODUCTS.map((p) => (
            <li key={p.id} className="py-2.5 text-[14px] leading-[20px]">
              <span className="block">{p.name}</span>
              {p.sources.map((s, i) => (
                <a key={s.url} href={s.url} className="font-semibold text-teal-ink underline underline-offset-2" rel="noreferrer noopener" target="_blank">{s.title}{i < p.sources.length - 1 ? ', ' : ''}</a>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-h2">The examples</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Kabir, Arjun, Rohan and Dev aren’t real people. Their pictures are drawings and their voices are computer-made.</p>
      </section>

      <div className="mt-auto flex max-w-[400px] flex-col gap-4 pt-4">
        <InkButton href="/">Done</InkButton>
        <p className="text-small text-ink-soft">
          A concept for the Mosaic Fellowship. ·{' '}
          <Link href="/insights" className="font-semibold text-teal-ink underline underline-offset-2" data-testid="for-mosaic">For Mosaic</Link>
        </p>
      </div>
    </article>
  );
}
