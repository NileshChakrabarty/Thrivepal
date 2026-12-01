'use client';
// The top of Home for a signed-in user: hello, every treatment he's on (tap to switch, or add another),
// and three things worth knowing today for the one he's looking at — next check-in, refill, last answer.
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarCheck, MessageCircle, Package, Plus, X } from 'lucide-react';
import { skuOf, treatmentShort } from '@/content/catalog';
import { findProduct } from '@/content/products';
import { useSession } from '@/lib/auth-client';
import { db } from '@/lib/db';
import { JUST_ADDED, switchTreatment, useMyJourneys } from '@/lib/journey';
import { answerHeadline } from '@/lib/copy';
import { appNow } from '@/lib/settings';
import { daysOfSupplyLeft, shouldRefillEarly } from '@/lib/supply';
import { nextCheckWeek } from '@/lib/verdict';
import { weekOf } from '@/lib/time';
import type { Journey, ProductCard } from '@/lib/types';
import { cx } from '@/components/primitives/base';

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function supplyLeft(j: Journey, card: ProductCard) {
  const standardDose = card.doseOptions?.includes('twice') ? 'twice' : 'once';
  return daysOfSupplyLeft({ startDate: j.startDate, lastRefillDate: j.lastRefillDate, packDays: j.packDays, doseFrequency: j.doseFrequency, standardDose }, appNow());
}

export function HomeTop({ journey, card, week }: { journey: Journey; card: ProductCard; week: number }) {
  const { data: session } = useSession();
  const mine = useMyJourneys();
  const [added, setAdded] = useState<string | null>(null);
  useEffect(() => { try { setAdded(sessionStorage.getItem(JUST_ADDED)); } catch {} }, []);
  const dismiss = () => { try { sessionStorage.removeItem(JUST_ADDED); } catch {} setAdded(null); };
  const last = useLiveQuery(async () => (await db().answers.where('journeyId').equals(journey.id).sortBy('createdAt')).filter((a) => !a.safety).pop() ?? null, [journey.id]);

  const first = session?.user.name?.split(' ')[0];
  const left = supplyLeft(journey, card);
  const checkAt = last?.nextStep.checkAtWeek && last.nextStep.checkAtWeek > week ? last.nextStep.checkAtWeek : nextCheckWeek(card, week + 1);
  const until = Math.max(0, checkAt - week);
  const addedJourney = added ? mine?.find((j) => j.id === added) : undefined;

  return (
    <div className="flex flex-col gap-5 pt-2 md:pt-4" data-testid="home-top">
      {addedJourney && (
        <div className="tp-drop flex items-start gap-3 rounded-[22px] border-2 border-ink bg-mint p-4 text-on-color" role="status" data-testid="just-added">
          <p className="flex-1 text-[16px] font-semibold leading-6">
            Added <span className="font-bold">{treatmentShort(addedJourney)}</span>. Using anything else from Man Matters?{' '}
            <Link href="/add" onClick={dismiss} className="font-bold underline underline-offset-4" data-testid="add-another">Add it too</Link>
          </p>
          <button type="button" onClick={dismiss} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-card/60" aria-label="Dismiss"><X size={18} strokeWidth={2.25} /></button>
        </div>
      )}

      <div>
        <p className="text-[15px] font-semibold text-ink-soft">{greeting(appNow())}{first ? `, ${first}` : ''}</p>
        <h1 className="font-display text-[28px] font-extrabold leading-8 md:text-[34px] md:leading-10">{mine && mine.length > 1 ? `You’re on ${mine.length} treatments.` : 'Here’s where you are.'}</h1>
      </div>

      <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4" aria-label="Your treatments" data-testid="treatments">
        {(mine ?? [journey]).map((j) => {
          const c = findProduct(j.productId);
          if (!c) return null;
          const w = weekOf(j.startDate, appNow());
          const on = j.id === journey.id;
          const sku = skuOf(j);
          const pct = Math.min(100, Math.round((w / c.courseWeeks) * 100));
          return (
            <li key={j.id} className="w-[250px] shrink-0 snap-start md:w-auto">
              <button type="button" onClick={() => switchTreatment(j.id)} aria-pressed={on} className={cx('tp-press flex h-full w-full items-center gap-3 rounded-[22px] border-2 bg-card p-3 text-left', on ? 'border-ink shadow-[var(--shadow-sticker)]' : 'border-line hover:border-ink')} data-testid={`treatment-${j.id}`}>
                <span className="relative size-[64px] shrink-0 overflow-hidden rounded-[14px] border-2 border-ink bg-[#eef3fb]">
                  {sku && <Image src={sku.img} alt="" fill sizes="64px" className="object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="discreet-hide line-clamp-2 text-[14px] font-bold leading-[18px]">{treatmentShort(j, c)}</span>
                  <span className="discreet-only text-[14px] font-bold">Treatment</span>
                  <span className="mt-1 flex items-center justify-between text-[13px] font-semibold text-ink-soft"><span>Week {w}</span>{on && <span className="rounded-full bg-ink px-2 text-[11px] text-cream">Showing</span>}</span>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full border border-ink/60 bg-cream" aria-hidden="true"><span className="block h-full bg-marigold" style={{ width: `${pct}%` }} /></span>
                </span>
              </button>
            </li>
          );
        })}
        <li className="w-[170px] shrink-0 snap-start md:w-auto">
          <Link href="/add" className="tp-press flex h-full min-h-[92px] w-full items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-line-strong bg-card/60 p-3 text-[15px] font-bold text-ink hover:border-ink" data-testid="add-treatment">
            <Plus size={20} strokeWidth={2.5} aria-hidden="true" /> Add a treatment
          </Link>
        </li>
      </ul>

      <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0" data-testid="today">
        <Tile icon={<CalendarCheck size={20} strokeWidth={2.25} />} tone="bg-marigold" label="Next check-in" value={until === 0 ? 'This week' : `Week ${checkAt}`} sub={until === 0 ? 'Tell me how it’s going below.' : `In ${until} week${until === 1 ? '' : 's'}. I’ll be here.`} testId="tile-checkin" />
        {!journey.lastRefillDate && left <= 0
          ? <Tile icon={<Package size={20} strokeWidth={2.25} />} tone="bg-sky" label="Refill" value="When did you last order?" sub="Tell me once, and I’ll remind you before it runs out." href="/decide?mode=refill" cta="Set it" testId="tile-refill" />
          : <Tile icon={<Package size={20} strokeWidth={2.25} />} tone={shouldRefillEarly(left) ? 'bg-tomato text-on-color' : 'bg-sky'} label="Refill" value={left <= 0 ? 'You may have run out' : `About ${left} days left`} sub={shouldRefillEarly(left) ? 'Order soon — delivery takes a few days.' : 'No need to order yet.'} href="/decide?mode=refill" cta="Reorder" testId="tile-refill" />}
        <Tile icon={<MessageCircle size={20} strokeWidth={2.25} />} tone="bg-mint" label="Last answer" value={last ? answerHeadline(last) : 'Nothing asked yet'} sub={last ? `Week ${last.week}` : 'Ask anything below.'} href={last ? `/answer/${last.id}` : undefined} cta={last ? 'Open' : undefined} testId="tile-answer" />
      </div>
    </div>
  );
}

function Tile({ icon, tone, label, value, sub, href, cta, testId }: { icon: React.ReactNode; tone: string; label: string; value: string; sub: string; href?: string; cta?: string; testId: string }) {
  return (
    <section className="flex w-[240px] shrink-0 snap-start flex-col gap-1.5 rounded-[22px] border-2 border-line bg-card p-4 sm:w-auto" aria-label={label} data-testid={testId}>
      <div className="flex items-center gap-2.5">
        <span className={cx('grid size-9 place-items-center rounded-full border-2 border-ink', tone)} aria-hidden="true">{icon}</span>
        <h2 className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">{label}</h2>
      </div>
      <p className="line-clamp-2 font-display text-[18px] font-extrabold leading-6">{value}</p>
      <p className="text-[14px] text-ink-soft">{sub}</p>
      {href && cta && <Link href={href} className="mt-auto self-start font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[5px]">{cta} →</Link>}
    </section>
  );
}
