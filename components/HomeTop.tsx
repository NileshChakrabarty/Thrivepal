'use client';
// Home's frame around the ask card. Above: who and where he is (one header, like every page).
// Below: the three things worth knowing today for the treatment he's looking at — check-in, refill, last answer.
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarCheck, MessageCircle, Package, Plus, X } from 'lucide-react';
import { skuOf, treatmentShort } from '@/content/catalog';
import { findProduct } from '@/content/products';
import { getPersona } from '@/content/personas';
import { useSession } from '@/lib/auth-client';
import { db } from '@/lib/db';
import { JUST_ADDED, switchTreatment, useMyJourneys } from '@/lib/journey';
import { answerHeadline } from '@/lib/copy';
import { appNow } from '@/lib/settings';
import { daysOfSupplyLeft, shouldRefillEarly } from '@/lib/supply';
import { nextCheckWeek } from '@/lib/verdict';
import { weekOf } from '@/lib/time';
import type { Journey, ProductCard } from '@/lib/types';
import { ArrowLink, PageHeader, Panel, cx } from '@/components/primitives/base';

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
  const persona = journey.isSample && journey.personaId ? getPersona(journey.personaId) : undefined;
  const first = persona?.name ?? session?.user.name?.split(' ')[0];
  const addedJourney = added ? mine?.find((j) => j.id === added) : undefined;
  const now = appNow();

  return (
    <div className="flex flex-col" data-testid="home-top">
      <PageHeader
        eyebrow={`${now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · Week ${week} of ${card.courseWeeks}`}
        title={`${greeting(now)}${first ? `, ${first}` : ''}.`}
        sub="Worried about something? Ask. I’ll check it against your first day and tell you straight."
      />
      {addedJourney && (
        <div className="tp-drop mb-5 flex items-start gap-3 rounded-[16px] bg-mint p-4 text-on-color" role="status" data-testid="just-added">
          <p className="flex-1 text-[16px] font-semibold leading-6">
            Added <span className="font-bold">{treatmentShort(addedJourney)}</span>. Using anything else from Man Matters?{' '}
            <Link href="/add" onClick={dismiss} className="font-bold underline underline-offset-4" data-testid="add-another">Add it too</Link>
          </p>
          <button type="button" onClick={dismiss} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-card/60" aria-label="Dismiss"><X size={18} strokeWidth={2.25} /></button>
        </div>
      )}
      {/* Phones: switch treatments here (laptops have the sidebar). */}
      {session && !journey.isSample && (
        <ul className="-mx-5 mb-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0 lg:hidden" aria-label="Your treatments" data-testid="treatments">
          {(mine ?? [journey]).map((j) => {
            const c = findProduct(j.productId);
            if (!c) return null;
            const on = j.id === journey.id;
            const sku = skuOf(j);
            return (
              <li key={j.id} className="shrink-0 snap-start">
                <button type="button" onClick={() => switchTreatment(j.id)} aria-pressed={on} className={cx('tp-press flex min-h-14 w-[230px] items-center gap-3 rounded-[16px] border bg-card p-2 pr-3 text-left', on ? 'border-ink' : 'border-line')} data-testid={`treatment-${j.id}`}>
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-[10px] bg-[#eef3fb]">{sku && <Image src={sku.img} alt="" fill sizes="40px" className="discreet-hide object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="discreet-hide block truncate text-[14px] font-bold leading-5">{treatmentShort(j, c)}</span>
                    <span className="discreet-only block text-[14px] font-bold leading-5">Treatment</span>
                    <span className="block text-[12px] font-semibold text-ink-soft">Week {weekOf(j.startDate, appNow())}</span>
                  </span>
                </button>
              </li>
            );
          })}
          <li className="shrink-0 snap-start">
            <Link href="/add" className="tp-press flex min-h-14 items-center gap-2 rounded-[16px] border border-dashed border-line-strong px-4 text-[14px] font-bold text-ink hover:border-ink" data-testid="add-treatment">
              <Plus size={18} strokeWidth={2.5} aria-hidden="true" /> Add
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

/** Three cards, one anatomy: what's next, what's running low, what I last told you. */
export function Today({ journey, card, week }: { journey: Journey; card: ProductCard; week: number }) {
  const last = useLiveQuery(async () => (await db().answers.where('journeyId').equals(journey.id).sortBy('createdAt')).filter((a) => !a.safety).pop() ?? null, [journey.id]);
  const left = supplyLeft(journey, card);
  const checkAt = last?.nextStep.checkAtWeek && last.nextStep.checkAtWeek > week ? last.nextStep.checkAtWeek : nextCheckWeek(card, week + 1);
  const until = Math.max(0, checkAt - week);
  const noOrder = !journey.lastRefillDate && left <= 0;
  const low = !noOrder && shouldRefillEarly(left);
  return (
    <section className="mt-8" aria-labelledby="today-h">
      <h2 id="today-h" className="eyebrow mb-3">Today</h2>
      <div className="grid gap-4 sm:grid-cols-3" data-testid="today">
        <Panel icon={<CalendarCheck size={19} strokeWidth={2.25} />} tone="bg-[#ffefcc]" eyebrow="Next check-in" title={until === 0 ? 'This week' : `Week ${checkAt}`} testId="tile-checkin"
          action={<ArrowLink href="/progress">See the plan</ArrowLink>}>
          {until === 0 ? 'Tell me how it’s going above.' : `In ${until} week${until === 1 ? '' : 's'}. I’ll be here.`}
        </Panel>
        <Panel icon={<Package size={19} strokeWidth={2.25} />} tone={low ? 'bg-tomato text-white' : 'bg-sky'} eyebrow="Refill" testId="tile-refill"
          title={noOrder ? 'When did you last order?' : left <= 0 ? 'You may have run out' : `About ${left} days left`}
          action={<ArrowLink href="/decide?mode=refill">{noOrder ? 'Set it' : 'Reorder'}</ArrowLink>}>
          {noOrder ? 'Tell me once, and I’ll remind you before it runs out.' : low ? 'Order soon — delivery takes a few days.' : 'No need to order yet.'}
        </Panel>
        <Panel icon={<MessageCircle size={19} strokeWidth={2.25} />} tone="bg-mint" eyebrow="Last answer" testId="tile-answer"
          title={last ? answerHeadline(last) : 'Nothing asked yet'}
          action={last ? <ArrowLink href={`/answer/${last.id}`}>Open</ArrowLink> : undefined}>
          {last ? `Week ${last.week}` : 'Ask anything above.'}
        </Panel>
      </div>
    </section>
  );
}
