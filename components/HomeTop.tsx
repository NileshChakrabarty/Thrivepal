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
import { ArrowLink, Panel, cx } from '@/components/primitives/base';
import { Growth, growthStage, Spot } from '@/components/illustrations/Spots';
import { wantsPhoto } from '@/components/TakePhoto';
import { phaseFor } from '@/lib/verdict';
import { ProductThumb } from '@/components/ProductThumb';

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
      <JourneyCard journey={journey} card={card} week={week} hello={`${greeting(now)}${first ? `, ${first}` : ''}.`} />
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
  const latestPhotoWeek = useLiveQuery(async () => Math.max(-1, ...(await db().photos.where('journeyId').equals(journey.id).toArray()).map((p) => p.week)), [journey.id]);
  const visual = wantsPhoto(card) && !journey.isSample;
  const photoAsk = !visual || latestPhotoWeek === undefined ? null
    : !journey.baseline.photos.length ? { title: 'Take your first photo', body: 'Without one, I can only go on how it feels. With one, every later photo of the same spot shows real change.', cta: 'Take it now' }
    : until === 0 && week - latestPhotoWeek >= 3 ? { title: `Week ${week}: time for a photo`, body: 'Same spot, same angle as your first one. I’ll line it up for you.', cta: 'Take this week’s photo' }
    : null;
  return (
    <section className="mt-8" aria-labelledby="today-h">
      <h2 id="today-h" className="eyebrow mb-3">Today</h2>
      {photoAsk && (
        <Link href="/photos?take=1" className="tp-rise group mb-4 flex items-center gap-4 rounded-[20px] bg-[#cdebff] p-4 text-on-color shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-sticker)] md:p-5" data-testid="photo-ask">
          <Spot kind="photos" className="size-16 shrink-0 md:size-20" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[19px] font-bold leading-6">{photoAsk.title}</span>
            <span className="mt-0.5 block text-[14px] leading-5 text-on-color/80">{photoAsk.body}</span>
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-cream sm:inline-flex">{photoAsk.cta} <span aria-hidden="true">→</span></span>
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-3" data-testid="today">
        <Panel icon={<CalendarCheck size={19} strokeWidth={2.25} />} tone="bg-[#ffefcc]" eyebrow="Next check-in" title={until === 0 ? 'This week' : `Week ${checkAt}`} testId="tile-checkin"
          action={<ArrowLink href="/progress">See the plan</ArrowLink>}>
          {until === 0 ? 'Tell me how it’s going above.' : `In ${until} week${until === 1 ? '' : 's'}. I’ll be here.`}
        </Panel>
        <Panel icon={<Package size={19} strokeWidth={2.25} />} tone={low ? 'bg-tomato text-white' : 'bg-[#cdebff]'} eyebrow="Refill" testId="tile-refill"
          title={noOrder ? 'When did you last order?' : left <= 0 ? 'You may have run out' : `About ${left} days left`}
          action={<ArrowLink href="/decide?mode=refill">{noOrder ? 'Set it' : 'Reorder'}</ArrowLink>}>
          {noOrder ? 'Tell me once, and I’ll remind you before it runs out.' : low ? 'Order soon — delivery takes a few days.' : 'No need to order yet.'}
        </Panel>
        <Panel icon={<MessageCircle size={19} strokeWidth={2.25} />} tone="bg-[#d4f5e4]" eyebrow="Last answer" testId="tile-answer"
          title={last ? answerHeadline(last) : 'Nothing asked yet'}
          action={last ? <ArrowLink href={`/answer/${last.id}`}>Open</ArrowLink> : undefined}>
          {last ? `Week ${last.week}` : 'Ask anything above.'}
        </Panel>
      </div>
    </section>
  );
}

/** The first thing on Home: where he stands in the weeks this treatment needs. The whole card opens Progress. */
export function JourneyCard({ journey, card, week, hello }: { journey: Journey; card: ProductCard; week: number; hello: string }) {
  const end = card.courseWeeks;
  const pct = Math.min(100, (week / end) * 100);
  const stage = Math.max(0, card.phases.indexOf(phaseFor(card, week)));
  const judgeIn = card.judgeAtWeek - week;
  const marks = [
    { w: card.judgeAtWeek, label: 'Fair time to judge' },
  ].filter((m) => m.w > 0 && m.w < end);
  return (
    <Link href="/progress" className="tp-rise group relative mb-6 mt-2 block overflow-hidden rounded-[24px] border border-line bg-card p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-sticker)] md:mt-4 md:p-7" data-testid="journey-card" aria-label={`${hello} Week ${week} of ${end}. See your progress.`}>
      <div className="flex items-start gap-5">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{appNow().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 font-display text-[26px] font-extrabold leading-8 md:text-[34px] md:leading-10">{hello}</h1>
          <span className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-wash py-1 pl-1 pr-3 text-[13px] font-bold">
            <ProductThumb journey={journey} size={28} className="!rounded-full" />
            <span className="discreet-hide truncate">{treatmentShort(journey, card)}</span><span className="discreet-only">Your treatment</span>
          </span>
          <p className="mt-1 text-[15px] leading-6 text-ink-soft md:text-[16px]">
            Week <span className="font-bold text-ink">{week}</span> of the {end} weeks recommended.
          </p>
        </div>
        <Growth stage={growthStage(stage, card.phases.length)} className="hidden size-[104px] shrink-0 sm:block md:size-[120px]" label={`Stage ${stage + 1} of ${card.phases.length}: ${card.phases[stage]?.name}`} />
      </div>
      {/* The line: how far, and the week it can be judged */}
      <div className="mt-5">
        <div className="relative h-3 rounded-full bg-wash" role="progressbar" aria-valuemin={0} aria-valuemax={end} aria-valuenow={Math.min(week, end)} aria-label={`Week ${week} of ${end}`}>
          <div className="tp-fill absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-marigold to-[#ff8a3c]" style={{ width: `${Math.max(pct, 3)}%` }} />
          {marks.map((m) => (
            <span key={m.w} className={cx('absolute top-1/2 h-5 w-1 -translate-y-1/2 rounded-full', week >= m.w ? 'bg-normal' : 'bg-ink/25')} style={{ left: `${(m.w / end) * 100}%` }} aria-hidden="true" />
          ))}
          <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow-[0_1px_4px_rgb(0_0_0/0.3)]" style={{ left: `clamp(10px, ${pct}%, calc(100% - 10px))` }} aria-hidden="true" />
        </div>
        <div className="mt-2 flex justify-between gap-3 text-[12px] font-semibold text-ink-soft">
          <span>Started</span>
          {marks.map((m) => <span key={m.w} className="hidden sm:inline">Week {m.w} · {m.label}</span>)}
          <span>Week {end}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-[14px] font-semibold">
          {judgeIn > 0 ? <>Now: {(card.phases[stage]?.name ?? '').replace(/^./, (c) => c.toUpperCase())} · {judgeIn} week{judgeIn === 1 ? '' : 's'} until it can be fairly judged</> : week < end ? <>You’ve given it a fair try · {end - week} weeks left in the course</> : <>You’ve finished the recommended course</>}
        </p>
        <span className="inline-flex items-center gap-1.5 text-[14px] font-bold">
          <span className="underline decoration-marigold decoration-2 underline-offset-[6px]">See your progress</span>
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </Link>
  );
}
