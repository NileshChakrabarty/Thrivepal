import type { Metadata } from 'next';
import Link from 'next/link';
import { PRODUCTS } from '@/content/products';
import { InkButton, PageHeader } from '@/components/ui/base';
import { ServiceLink } from '@/components/ui/ServiceLink';
import type { MmService } from '@/content/catalog';

export const metadata: Metadata = { title: 'About' };

/** Where each Man Matters service shows up in Thrivepal. */
const SERVICE_MAP: { service: MmService; when: string }[] = [
  { service: 'doctors', when: 'When an answer says “talk to a doctor” — with your notes ready to show' },
  { service: 'bloodTest', when: 'Hair not changing at the fair-judge week, or a sudden heavy shed' },
  { service: 'hairTest', when: 'Stopping because it isn’t working — find out why first' },
  { service: 'contact', when: 'Something wrong with a pack: smell, texture, leaks' },
  { service: 'help', when: 'Order, delivery or refund questions when you reorder' },
  { service: 'evidence', when: 'How Man Matters tests its own treatments' },
  { service: 'blog', when: 'Doctor-reviewed reading, if you want more' },
];

const PRINCIPLES = [
  { title: 'Your first day is the yardstick', body: 'Every answer compares today with your own words and photos from the day you started — not with memory.' },
  { title: 'One straight answer', body: 'Fixed rules decide it: on track, too early to tell, or talk to a doctor. Never a hair count, never a guess dressed up.' },
  { title: 'Leaving is easy', body: 'No streaks, no guilt, no hidden cancel. If it isn’t working, I’ll say so and point you to a doctor.' },
];

export default function About() {
  return (
    <article className="flex w-full max-w-[860px] flex-1 flex-col gap-6" data-testid="about">
      <PageHeader className="!pb-0" eyebrow="About thrivepal" title="Why this exists" sub="Hair, beard and energy treatments take 3–6 months to show. Most people quit in months 1–3 — judging from memory, late at night, or because a normal side effect looked like failure. thrivepal is there for those nights." />

      <ol className="grid gap-4 md:grid-cols-3">
        {PRINCIPLES.map((p, i) => (
          <li key={p.title} className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)]">
            <span className="grid size-9 place-items-center rounded-full bg-marigold font-display text-[16px] font-extrabold text-on-color" aria-hidden="true">{i + 1}</span>
            <h2 className="mt-3 font-display text-[19px] font-bold leading-6">{p.title}</h2>
            <p className="mt-1 text-[15px] leading-6 text-ink-soft">{p.body}</p>
          </li>
        ))}
      </ol>

      <section className="rounded-[20px] border border-ink/10 bg-blush p-5 text-on-color md:p-7">
        <h2 className="text-h2">In an emergency</h2>
        <p className="mt-2 text-[16px] font-medium leading-[24px]">Call 112. If you’re struggling emotionally, Tele-MANAS is free on 14416, all day, every day.</p>
      </section>

      <section>
        <h2 className="text-h2">Where the facts come from</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Answers follow fixed rules for each product. A doctor hasn’t reviewed this information yet.</p>
        <ul className="mt-3 flex flex-col divide-y divide-line rounded-[18px] border border-line bg-card px-5">
          {PRODUCTS.map((p) => (
            <li key={p.id} className="py-2.5 text-[14px] leading-[20px]">
              <span className="block">{p.name}</span>
              {p.sources.map((s, i) => (
                <a key={s.url} href={s.url} className="inline-flex min-h-7 items-center font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" rel="noreferrer noopener" target="_blank">{s.title}{i < p.sources.length - 1 ? ', ' : ''}</a>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section data-testid="about-mm">
        <h2 className="text-h2">On top of Man Matters</h2>
        <p className="mt-2 text-[15px] leading-[23px]">Thrivepal doesn’t sell or treat anything. When the honest answer is “a doctor should look”, “check your blood” or “tell them about this pack”, it takes you to the Man Matters service that does that — and only then.</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {SERVICE_MAP.map((x) => (
            <li key={x.service}><ServiceLink service={x.service} from="about" why={x.when} /></li>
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
          <Link href="/insights" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="for-mosaic">For Mosaic</Link>
        </p>
      </div>
    </article>
  );
}
