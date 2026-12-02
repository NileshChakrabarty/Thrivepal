'use client';
// "/" for a visitor: a website, not a login wall. In five seconds he should know what it is (a straight answer
// about his treatment), see one (the card on the right), and have exactly one thing to do (create an account) —
// with a way to just look around. Everything below the fold answers "why should I trust this?".
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, EyeOff, Lock, Trash2 } from 'lucide-react';
import { PERSONAS } from '@/content/personas';
import { CATALOG } from '@/content/catalog';
import Image from 'next/image';
import { startSample } from '@/lib/data/journey';
import { InkButton, cx } from '@/components/ui/base';
import { Growth, Spot, type SpotKind } from '@/components/illustrations/Spots';

// Three real products around the hero answer: hair, beard and energy, slightly tilted.
const HERO_PRODUCTS = [
  { id: '1613', style: { left: -58, top: -46, transform: 'rotate(-8deg)', zIndex: 2 }, d: '260ms' },
  { id: '2024397', style: { right: -78, top: 210, transform: 'rotate(7deg)', zIndex: 0 }, d: '360ms' },
  { id: '3526736', style: { left: -58, bottom: -46, transform: 'rotate(5deg)', zIndex: 2 }, d: '460ms' },
] as { id: string; style: React.CSSProperties; d: string }[];

const MOMENTS = [
  { when: 'The pack arrives', feels: '“How will I even know if this works?”', says: 'One photo of the spot that worries you, and what’s bothering you. 30 seconds.', button: 'Take my first photo', tone: 'bg-[#cdebff]', gain: 'a starting point for every later answer — and a reason to come back.' },
  { when: 'Weeks 2–8 · 11 pm', feels: '“More hair is falling. Is it making it worse?”', says: 'This is normal for week 5. Your temple looks the same as on your first day.', button: 'Okay, I’ll keep going', tone: 'bg-normal-soft', gain: 'customers who would have quit or switched brands keep going.' },
  { when: 'Refill due', feels: '“Is this even worth ₹1,000?”', says: 'You’ve improved since you started. About 6 days left — delivery takes a few.', button: 'Reorder the same product', tone: 'bg-[#ffefcc]', gain: 'an honest reason to reorder, on time, tagged so it shows in analytics.' },
  { when: 'At the cancel button', feels: '“I want to stop.”', says: 'Week 3 is too early to judge. Or, if it truly isn’t working: talk to a Man Matters doctor.', button: 'Talk to a doctor', tone: 'bg-doctor-soft', gain: 'an honest save, or a doctor consultation instead of a silent exit.' },
] as const;

const CONCERN_CARDS = [
  { id: 'hair', title: 'Hair fall & regrowth', body: 'Minoxidil, finasteride, serums, gummies, shampoos and kits.', tracks: 'Same-spot scalp photos' },
  { id: 'beard', title: 'Beard', body: 'Growth serums, roll-ons, gummies and kits for patchy beards.', tracks: 'Same-side beard photos' },
  { id: 'dandruff', title: 'Dandruff', body: 'Anti-dandruff shampoos and scalp care.', tracks: 'Scalp close-ups' },
  { id: 'energy', title: 'Energy & stamina', body: 'Shilajit gummies for daily energy and stamina.', tracks: 'How you feel, sleep, steps' },
] as const;

const QUIT = [
  { n: '11 pm', title: 'You judge from memory.', body: 'At the mirror, late at night, with nothing to compare against.' },
  { n: 'Week 2–8', title: 'Normal looks like failure.', body: 'Minoxidil often increases hair fall early on. It feels like it isn’t working.' },
  { n: '“Just switch”', title: 'A friend’s advice resets the clock.', body: 'Another brand, the same drug — and the hard weeks start again.' },
];

const STEPS: { spot: SpotKind; title: string; body: string }[] = [
  { spot: 'calendar', title: 'Pick your product', body: 'Choose it from the Man Matters catalogue and say when you started. One photo, if it’s hair or beard.' },
  { spot: 'voice', title: 'Say what’s worrying you', body: 'Speak it, type it, or tap a common worry. At most one follow-up question.' },
  { spot: 'answers', title: 'Get one straight answer', body: 'Your first day beside today, why in two sentences, and the one thing to do next.' },
];

const ANSWERS = [
  { cls: 'bg-normal-soft', dot: 'bg-normal', title: 'You’re on track.', body: 'What you’re seeing is normal for your week. Keep going — I’ll check in when it’s worth looking again.' },
  { cls: 'bg-early-soft', dot: 'bg-early', title: 'Too early to tell.', body: 'Nothing can be judged yet. I’ll say which week can, and why.' },
  { cls: 'bg-doctor-soft', dot: 'bg-doctor', title: 'Talk to a doctor.', body: 'Given a fair try and it isn’t working, or something needs a look. A Man Matters doctor can help, and I’ll write the notes.' },
];

export function Welcome() {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  const open = async (id: string) => {
    setOpening(id);
    await startSample(id);
    router.push('/');
  };
  return (
    <div className="flex flex-col" data-testid="welcome">
      {/* Hero */}
      <section className="grid items-center gap-10 pb-16 pt-6 md:pt-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14 lg:pb-24">
        <div className="tp-rise">
          <p className="eyebrow">For anyone on a Man Matters treatment · Free</p>
          <h1 className="text-hero mt-3 text-balance">Before you quit or switch, ask.</h1>
          <p className="mt-4 max-w-[560px] text-[18px] leading-7 text-ink-soft md:text-[19px] md:leading-8">
            Thrivepal tells you if what you’re seeing is normal for your week — with your own first day as proof, not your memory.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <InkButton href="/sign-up" testId="welcome-sign-up" className="whitespace-nowrap sm:w-auto">Create a free account</InkButton>
            <InkButton href="/sign-in" variant="outline" testId="welcome-sign-in" className="whitespace-nowrap sm:w-auto">I have an account</InkButton>
          </div>
          <Link href="/story" className="group mt-5 inline-flex min-h-11 items-center gap-2 text-[16px] font-bold text-ink" data-testid="see-example">
            <span className="underline decoration-marigold decoration-2 underline-offset-[6px]">Just looking? See how it works</span>
            <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <AnswerPreview />
      </section>

      {/* Why people quit */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="quit-h">
        <p className="eyebrow">The problem</p>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h2 id="quit-h" className="text-display mt-2 max-w-[640px] text-balance">These treatments take 3–6 months. Most people quit in the first three.</h2>
          <div className="flex items-end gap-1" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((st) => <Growth key={st} stage={st} className={cx('size-16 md:size-20', st < 2 ? '' : 'opacity-40 grayscale')} />)}
          </div>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {QUIT.map((q) => (
            <li key={q.title} className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
              <p className="font-display text-[28px] font-extrabold leading-8 text-tomato">{q.n}</p>
              <h3 className="mt-3 font-display text-[19px] font-bold leading-6">{q.title}</h3>
              <p className="mt-1 text-[15px] leading-6 text-ink-soft">{q.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Where it lives in Man Matters — the four times people quit, and what changes */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="moments-h" data-testid="moments">
        <p className="eyebrow">Where it lives in Man Matters</p>
        <h2 id="moments-h" className="text-display mt-2 max-w-[760px] text-balance">Four times people quit. Thrivepal is there for each.</h2>
        <p className="mt-3 max-w-[680px] text-[16px] leading-7 text-ink-soft">Not another app to remember: it sits inside Man Matters, where customers already are — after delivery, on the worried nights, at reorder, and at the cancel button.</p>
        <ol className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {MOMENTS.map((m, i) => (
            <li key={m.when} className="tp-rise flex flex-col overflow-hidden rounded-[22px] border border-line bg-card shadow-[var(--shadow-card)]" style={{ ['--d' as string]: `${i * 80}ms` }}>
              <div className="flex items-center gap-3 px-5 pt-5">
                <span className="grid size-8 place-items-center rounded-full bg-ink font-display text-[15px] font-extrabold text-cream" aria-hidden="true">{i + 1}</span>
                <span className="eyebrow">{m.when}</span>
              </div>
              <p className="px-5 pt-2 font-display text-[18px] font-bold leading-6">{m.feels}</p>
              {/* What he sees: drawn in Thrivepal's own style, never Man Matters' branding */}
              <div className="mx-5 mt-4 rounded-[16px] bg-wash p-3">
                <div className={cx('rounded-[12px] p-3 text-on-color', m.tone)}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-on-color/70">thrivepal</p>
                  <p className="mt-1 text-[14px] font-bold leading-5">{m.says}</p>
                  <p className="mt-2 inline-flex rounded-full bg-ink px-3 py-1 text-[12px] font-bold text-cream">{m.button}</p>
                </div>
              </div>
              <p className="mt-auto px-5 pb-5 pt-4 text-[13px] leading-5 text-ink-soft"><span className="font-bold text-ink">For Man Matters: </span>{m.gain}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col gap-4 rounded-[22px] bg-ink px-6 py-6 text-cream md:flex-row md:items-center md:justify-between md:px-8" data-testid="measured">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-cream/70">What Man Matters can measure</p>
            <p className="mt-1 max-w-[640px] font-display text-[20px] font-bold leading-7">Customers who kept going through the shedding weeks · reorders sent to the exact product · people sent to a doctor instead of leaving.</p>
          </div>
          <Link href="/insights" className="tp-press inline-flex min-h-12 shrink-0 items-center gap-2 self-start rounded-full bg-marigold px-6 font-bold text-on-color md:self-auto" data-testid="see-numbers">See the numbers <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" /></Link>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="how-h">
        <p className="eyebrow">How it works</p>
        <h2 id="how-h" className="text-display mt-2 max-w-[720px] text-balance">Three steps. No forms after the first.</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-[20px] bg-wash p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-full bg-ink font-display text-[17px] font-extrabold text-cream" aria-hidden="true">{i + 1}</span>
                <Spot kind={s.spot} className="size-24" />
              </div>
              <h3 className="mt-4 font-display text-[20px] font-bold leading-6">{s.title}</h3>
              <p className="mt-1 text-[15px] leading-6 text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Whatever he's treating */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="concern-h">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Whatever you’re treating</p>
            <h2 id="concern-h" className="text-display mt-2 max-w-[720px] text-balance">Built around {CATALOG.length} Man Matters products.</h2>
          </div>
          <p className="max-w-[360px] text-[15px] text-ink-soft">Each one has its own weeks, what’s normal when, and when it can be fairly judged.</p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="concerns">
          {CONCERN_CARDS.map((c) => {
            const items = CATALOG.filter((x) => x.concern === c.id);
            // Three different kinds of product, not three sizes of one.
            const pics = items.filter((x, i) => items.findIndex((y) => y.guide === x.guide) === i).concat(items).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
            return (
              <li key={c.id} className="group flex flex-col overflow-hidden rounded-[22px] border border-line bg-card shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-sticker)]">
                <div className="relative h-[150px] overflow-hidden bg-[#eef3fb]">
                  {pics.map((x, i) => (
                    <a key={x.id} href={`${x.url}?utm_source=thrivepal&utm_medium=product&utm_campaign=home`} target="_blank" rel="noopener noreferrer" aria-label={`${x.name} on Man Matters`}
                      className="absolute top-4 h-[118px] w-[150px] overflow-hidden rounded-[14px] border-2 border-white shadow-[var(--shadow-card)] transition-transform duration-300 hover:z-10 hover:-translate-y-1 hover:scale-105"
                      style={{ left: `${12 + i * 26}%`, transform: `rotate(${(i - 1) * 6}deg)`, zIndex: i === 1 ? 2 : 1 }} data-testid="concern-product">
                      <Image src={x.img} alt="" fill sizes="150px" className="object-cover" />
                    </a>
                  ))}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="eyebrow">{items.length} products</p>
                  <h3 className="mt-1 font-display text-[20px] font-bold leading-6">{c.title}</h3>
                  <p className="mt-1 text-[14px] leading-5 text-ink-soft">{c.body}</p>
                  <p className="mt-auto pt-4 text-[13px] font-semibold"><span className="rounded-full bg-wash px-2.5 py-1">{c.tracks}</span></p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[13px] text-ink-soft">Product photos from manmatters.com, used only to show which product you mean.</p>
      </section>

      {/* The three answers */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="ans-h">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
          <div>
            <p className="eyebrow">The answer</p>
            <h2 id="ans-h" className="text-display mt-2 text-balance">Only three things it will ever tell you.</h2>
            <p className="mt-3 text-[16px] leading-7 text-ink-soft">Fixed rules for each product decide which one — not a mood, and not a sales target. It never counts hairs or guesses a “stage” from a photo.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {ANSWERS.map((a) => (
              <li key={a.title} className={cx('flex gap-4 rounded-[20px] p-5 text-on-color md:p-6', a.cls)}>
                <span className={cx('mt-1.5 size-4 shrink-0 rounded-full', a.dot)} aria-hidden="true" />
                <span>
                  <span className="block font-display text-[21px] font-bold leading-7">{a.title}</span>
                  <span className="mt-1 block text-[15px] leading-6 text-on-color/80">{a.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Examples */}
      <section className="border-t border-line py-14 md:py-20" aria-labelledby="ex-h">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Try it without an account</p>
            <h2 id="ex-h" className="text-display mt-2">Open an example.</h2>
          </div>
          <Link href="/story" className="group inline-flex min-h-11 items-center gap-2 text-[16px] font-bold">
            <span className="underline decoration-marigold decoration-2 underline-offset-[6px]">Or follow a guided story</span>
            <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PERSONAS.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => open(p.id)} disabled={!!opening} className="tp-press group flex h-full w-full flex-col rounded-[20px] border border-line bg-card p-5 text-left shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-sticker)] disabled:opacity-60" data-testid={`welcome-example-${p.id}`}>
                <span className="eyebrow">{p.name}, {p.age} · {p.banner}</span>
                <span className="mt-3 flex-1 font-display text-[18px] font-bold leading-6">“{p.doubt.text}”</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-bold">
                  {opening === p.id ? 'Opening…' : 'See his answer'} <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-ink-soft">Examples aren’t real people. Nothing you do in them is saved to an account.</p>
      </section>

      {/* Privacy */}
      <section className="mb-6 rounded-[24px] bg-ink px-6 py-10 text-cream md:px-12 md:py-14" aria-labelledby="priv-h">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-cream/70">Private by default</p>
            <h2 id="priv-h" className="mt-2 font-display text-[30px] font-extrabold leading-9 md:text-[38px] md:leading-[44px]">Nobody needs to know you’re on it.</h2>
            <div className="mt-6 max-w-[360px]">
              <Link href="/sign-up" className="tp-press flex min-h-[52px] items-center justify-center rounded-full bg-marigold px-7 text-[17px] font-bold text-on-color">Create a free account</Link>
            </div>
          </div>
          <ul className="grid gap-5 sm:grid-cols-3">
            {[
              { icon: <EyeOff size={20} strokeWidth={2.25} />, t: 'Discreet mode', b: 'One tap hides product names and covers photos.' },
              { icon: <Trash2 size={20} strokeWidth={2.25} />, t: 'Delete anything', b: 'Photos, voice notes, answers — or everything at once.' },
              { icon: <Lock size={20} strokeWidth={2.25} />, t: 'Nothing at a glance', b: 'Tab titles and screens never name what you’re treating.' },
            ].map((x) => (
              <li key={x.t}>
                <span className="grid size-10 place-items-center rounded-[12px] bg-cream/10 text-marigold" aria-hidden="true">{x.icon}</span>
                <p className="mt-3 font-bold">{x.t}</p>
                <p className="mt-1 text-[14px] leading-5 text-cream/75">{x.b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

/** What an answer looks like — drawn from Kabir's example, so it's honest about the product. */
function AnswerPreview() {
  return (
    <figure className="tp-pop relative mx-auto w-full max-w-[480px] lg:mx-0" style={{ ['--d' as string]: '120ms' }} aria-label="An example answer">
      <div className="absolute -right-3 -top-3 hidden h-full w-full rounded-[28px] bg-marigold/40 md:block" aria-hidden="true" />
      {HERO_PRODUCTS.map((h) => {
        const x = CATALOG.find((c) => c.id === h.id);
        return x ? (
          <a key={h.id} href={`${x.url}?utm_source=thrivepal&utm_medium=product&utm_campaign=home`} target="_blank" rel="noopener noreferrer" className="tp-pop absolute hidden h-[72px] w-[96px] overflow-hidden rounded-[14px] border-[3px] border-white shadow-[var(--shadow-sticker)] transition-transform hover:scale-105 lg:block" style={{ ...h.style, ['--d' as string]: h.d }} aria-label={`${x.name} on Man Matters`}>
            <Image src={x.img} alt="" fill sizes="96px" className="object-cover" />
          </a>
        ) : null;
      })}
      <div className="relative rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-sticker)] md:p-7">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Week 5 · Minoxidil 5%</span>
          <span className="rounded-full bg-wash px-2.5 py-0.5 text-[12px] font-bold">Example</span>
        </div>
        <p className="mt-4 rounded-[14px] bg-wash px-4 py-3 text-[15px] leading-6">
          <span className="font-bold">You asked: </span>“My hair fall has increased a lot. Should I switch?”
        </p>
        <div className="mt-5 flex items-start gap-3">
          <span className="mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-normal text-on-color" aria-hidden="true">✓</span>
          <div>
            <p className="font-display text-[24px] font-extrabold leading-7">This is normal for week 5.</p>
            <p className="mt-1 text-[15px] leading-6 text-ink-soft">More hair fall in weeks 2–8 is common with minoxidil, and it usually passes. Your temple looks the same as on your first day.</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
          <div className="rounded-[14px] border border-line p-3"><p className="font-bold">Your first day</p><p className="text-ink-soft">“My temples are going back.”</p></div>
          <div className="rounded-[14px] border border-line p-3"><p className="font-bold">Today</p><p className="text-ink-soft">Left temple: about the same. Fairly sure.</p></div>
        </div>
        <p className="mt-5 rounded-[14px] bg-normal-soft px-4 py-3 text-[15px] font-semibold text-on-color">Keep going. I’ll check in with you at week 10.</p>
      </div>
    </figure>
  );
}
