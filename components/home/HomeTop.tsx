'use client';
// Home's frame around the ask card. Above: who and where he is (one header, like every page).
// Below: the three things worth knowing today for the treatment he's looking at — check-in, refill, last answer.
import { useAllowed } from '@/lib/data/consent';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarCheck, MessageCircle, Package, Plus, X } from 'lucide-react';
import { skuOf, treatmentShort } from '@/content/catalog';
import { findProduct } from '@/content/products';
import { getPersona } from '@/content/personas';
import { useSession } from '@/lib/auth/client';
import { db } from '@/lib/data/db';
import { JUST_ADDED, switchTreatment, useMyJourneys } from '@/lib/data/journey';
import { answerHeadline } from '@/lib/answers/copy';
import { appNow } from '@/lib/data/settings';
import { daysOfSupplyLeft, shouldRefillEarly } from '@/lib/utils/supply';
import { nextCheckWeek } from '@/lib/answers/verdict';
import { addDays, formatDate, toISODate, weekOf } from '@/lib/utils/time';
import type { Journey, ProductCard } from '@/lib/types';
import { cx } from '@/components/ui/base';
import { Spot } from '@/components/illustrations/Spots';
import { wantsPhoto } from '@/components/photos/TakePhoto';
import { ProductThumb } from '@/components/products/ProductThumb';
import { AddToCalendar } from '@/components/ui/AddToCalendar';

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
            Added <span className="discreet-hide font-bold">{treatmentShort(addedJourney)}</span><span className="discreet-only font-bold">your treatment</span>. Using anything else from Man Matters?{' '}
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
  const photosOk = useAllowed('photos');
  const visual = wantsPhoto(card) && !journey.isSample && photosOk;
  const photoAsk = !visual || latestPhotoWeek === undefined ? null
    : !journey.baseline.photos.length ? { title: 'Take your first photo', body: 'Without one, I can only go on how it feels. With one, every later photo of the same spot shows real change.', cta: 'Take it now' }
    : until === 0 && week - latestPhotoWeek >= 3 ? { title: `Week ${week}: time for a photo`, body: 'Same spot, same angle as your first one. I’ll line it up for you.', cta: 'Take this week’s photo' }
    : null;
  return (
    <section className="mt-8" aria-labelledby="today-h">
      <h2 id="today-h" className="eyebrow mb-3">Coming up</h2>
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
      <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]" data-testid="today">
        <ComingUp icon={<CalendarCheck size={18} strokeWidth={2.25} />} tone="bg-[#ffefcc]" label="Next check-in" value={until === 0 ? 'This week' : `Week ${checkAt}`} sub={until === 0 ? 'Tell me how it’s going above.' : `In ${until} week${until === 1 ? '' : 's'} · ${formatDate(toISODate(addDays(journey.startDate, checkAt * 7)))}`} cta="Plan" testId="tile-checkin"
          action={until > 0 && !journey.isSample ? <AddToCalendar id={`check-${journey.id}-${checkAt}`} date={addDays(journey.startDate, checkAt * 7)} title="Check-in: how’s it going? (thrivepal)" body={`Week ${checkAt}. Open thrivepal and tell me how it’s going — I’ll compare it with when you started.`} label="Remind me" testId="checkin-remind" /> : undefined}
          href={until > 0 && !journey.isSample ? undefined : '/progress'} />
        <ComingUp icon={<Package size={18} strokeWidth={2.25} />} tone={low ? 'bg-tomato text-white' : 'bg-[#cdebff]'} label="Refill" value={noOrder ? 'When did you last order?' : left <= 0 ? 'You may have run out' : `About ${left} days left`} sub={noOrder ? 'Tell me once.' : low ? 'Order soon — delivery takes a few days.' : 'No need to order yet.'} href="/decide?mode=refill" cta={noOrder ? 'Set it' : 'Reorder'} testId="tile-refill" />
        <ComingUp icon={<MessageCircle size={18} strokeWidth={2.25} />} tone="bg-[#d4f5e4]" label="Last answer" value={last ? answerHeadline(last) : 'Nothing asked yet'} sub={last ? `Week ${last.week}` : 'Ask anything above.'} href={last ? `/answer/${last.id}` : undefined} cta="Open" testId="tile-answer" />
      </ul>
    </section>
  );
}

/** Where he stands, in one line: hello, his week of the recommended weeks, the line, and Progress. The ask is the hero. */
export function JourneyCard({ journey, card, week, hello }: { journey: Journey; card: ProductCard; week: number; hello: string }) {
  const end = card.courseWeeks;
  const pct = Math.min(100, (week / end) * 100);
  const judgeIn = card.judgeAtWeek - week;
  return (
    <Link href="/progress" className="tp-rise group mb-5 mt-2 flex flex-col gap-3 rounded-[20px] border border-line bg-card px-5 py-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-sticker)] md:mt-4 md:flex-row md:items-center md:gap-6" data-testid="journey-card" aria-label={`${hello} Week ${week} of ${end}. See your progress.`}>
      <div className="min-w-0 md:w-[34%]">
        <p className="font-display text-[20px] font-extrabold leading-7">{hello}</p>
        <p className="flex items-center gap-2 text-[14px] text-ink-soft">
          <ProductThumb journey={journey} size={20} className="!rounded-full" />
          <span className="discreet-hide truncate font-semibold text-ink">{treatmentShort(journey, card)}</span><span className="discreet-only font-semibold text-ink">Your treatment</span>
          <span aria-hidden="true">·</span><span className="shrink-0">Week <span className="font-bold text-ink">{week}</span> of {end}</span>
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-2.5 rounded-full bg-wash" role="progressbar" aria-valuemin={0} aria-valuemax={end} aria-valuenow={Math.min(week, end)} aria-label={`Week ${week} of ${end}`}>
          <div className="tp-fill absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-marigold to-[#ff8a3c]" style={{ width: `${Math.max(pct, 3)}%` }} />
          {card.judgeAtWeek < end && <span className={cx('absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded-full', week >= card.judgeAtWeek ? 'bg-normal' : 'bg-ink/25')} style={{ left: `${(card.judgeAtWeek / end) * 100}%` }} aria-hidden="true" />}
        </div>
        <p className="mt-1.5 text-[12px] font-semibold text-ink-soft">{judgeIn > 0 ? `${judgeIn} week${judgeIn === 1 ? '' : 's'} until it can be fairly judged (week ${card.judgeAtWeek})` : week < end ? `Past the fair-judge week · ${end - week} weeks left in the course` : 'Recommended course done'}</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-bold">
        <span className="underline decoration-marigold decoration-2 underline-offset-[6px]">Your progress</span>
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  );
}

function ComingUp({ icon, tone, label, value, sub, href, cta, testId, action }: { icon: React.ReactNode; tone: string; label: string; value: string; sub: string; href?: string; cta: string; testId: string; action?: React.ReactNode }) {
  const body = (
    <>
      <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px] text-on-color', tone)} aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold uppercase tracking-[0.06em] text-ink-soft">{label}</span>
        <span className="block truncate font-display text-[16px] font-bold leading-6">{value}</span>
      </span>
      <span className="hidden max-w-[40%] text-right text-[13px] text-ink-soft sm:block">{sub}</span>
      {href && !action && <span className="shrink-0 text-[14px] font-bold underline decoration-marigold decoration-2 underline-offset-[5px]">{cta}</span>}
    </>
  );
  return (
    <li data-testid={testId} aria-label={label}>
      {action ? <div className="flex flex-wrap items-center gap-3 px-4 py-3">{body}<span className="shrink-0">{action}</span></div>
        : href ? <Link href={href} className="flex items-center gap-3 px-4 py-3 hover:bg-wash">{body}</Link> : <div className="flex items-center gap-3 px-4 py-3">{body}</div>}
    </li>
  );
}
