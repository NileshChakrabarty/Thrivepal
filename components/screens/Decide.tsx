'use client';
// Refill and "I want to stop". Never guilt, never a hidden cancel. One primary action per screen.
import { useLayoutEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import { shopUrl, skuOf, treatmentShort } from '@/content/catalog';
import { db, uid } from '@/lib/data/db';
import { recordInsight, switchTreatment, useActiveJourney, useMyJourneys } from '@/lib/data/journey';
import { appNow, useSettings } from '@/lib/data/settings';
import { daysOfSupplyLeft } from '@/lib/utils/supply';
import { addDays, toISODate } from '@/lib/utils/time';
import type { Journey, ProductCard, QuitReason } from '@/lib/types';
import { InkButton, PageHeader, RuledOption, Sheet, TextChip, cx } from '@/components/ui/base';
import { TalkBox } from '@/components/ui/TalkBox';
import { Spot } from '@/components/illustrations/Spots';
import { StepArt } from '@/components/illustrations/brand';
import { AddToCalendar } from '@/components/ui/AddToCalendar';
import { ServiceInline, ServiceLink } from '@/components/ui/ServiceLink';

const REASONS: { key: QuitReason; label: string }[] = [
  { key: 'too_early', label: 'I’m not seeing results' },
  { key: 'side_effect', label: 'A side effect' },
  { key: 'not_working', label: 'It isn’t working for me' },
  { key: 'money', label: 'Money' },
  { key: 'need_over', label: 'I don’t need it any more' },
  { key: 'other', label: 'Something else' },
];

export function Decide() {
  // The mode follows the URL, so Refill ⇄ I want to stop from the menu always switches (it used to stick).
  const router = useRouter();
  const mode = useSearchParams().get('mode') === 'refill' ? 'refill' : 'stop';
  // Next.js restores this page's old state when you come back; start fresh on every visit.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => { setVisit((n) => n + 1); }, []);
  const { journey, card, week, loading } = useActiveJourney();
  if (loading) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  if (!journey || !card) {
    return (
      <Screen title="Set up your product first." testId="decide-empty">
        <InkButton href="/">Set up</InkButton>
      </Screen>
    );
  }
  const ctx: Ctx = { journey, card, week };
  return mode === 'refill' ? <Refill key={`r${journey.id}-${visit}`} ctx={ctx} onNo={() => router.replace('/decide?mode=stop')} /> : <Stop key={`${journey.id}-${visit}`} ctx={ctx} />;
}

interface Ctx { journey: Journey; card: ProductCard; week: number }

function Refill({ ctx, onNo }: { ctx: Ctx; onNo: () => void }) {
  const { journey, card, week } = ctx;
  const s = useSettings();
  const [done, setDone] = useState<'full' | 'have' | null>(null);
  const standardDose = card.doseOptions?.includes('twice') ? 'twice' : 'once';
  const daysLeft = daysOfSupplyLeft({ startDate: journey.startDate, lastRefillDate: journey.lastRefillDate, packDays: journey.packDays, doseFrequency: journey.doseFrequency, standardDose }, appNow());
  void s.timeOffsetDays; // re-render when demo time moves
  const [prev, setPrev] = useState<{ last?: string; dates: string[] } | null>(null);
  const order = async () => {
    if (prev) return; // a double tap orders once
    setPrev({ last: journey.lastRefillDate, dates: journey.refillDates ?? [] });
    const today = toISODate(appNow());
    await db().journeys.update(journey.id, { lastRefillDate: today, refillDates: [...(journey.refillDates ?? []), today] });
    await recordInsight({ kind: 'reorder', productId: journey.productId, daysLeft });
    setDone('full');
  };
  const undo = async () => {
    if (prev) await db().journeys.update(journey.id, { lastRefillDate: prev.last, refillDates: prev.dates });
    setPrev(null);
    setDone(null);
  };
  const sku = skuOf(journey);
  const url = shopUrl(journey);
  if (done)
    return (
      <Screen title={done === 'have' ? 'Got it. New pack from today.' : 'Man Matters is open in a new tab.'} line={done === 'have' ? 'I’ll remind you before it runs out.' : 'Once you’ve ordered, your new pack counts from today. I’ll remind you before it runs out.'} testId="reorder-done">
        <InkButton href="/">Done</InkButton>
        <AddToCalendar className="self-center" id={`reorder-${journey.id}-${toISODate(appNow())}`} date={addDays(appNow(), Math.max(1, journey.packDays - s.courierDelayDays - 1))} path="/decide?mode=refill"
          title="Time to reorder (thrivepal)" body="Your pack runs low soon and delivery takes a few days. Open thrivepal to reorder." label="Remind me before this pack runs out" testId="remind-reorder" />
        <InkButton variant="quiet" onClick={undo} className="self-center" testId="refill-undo">{done === 'have' ? 'Undo' : 'I didn’t order. Undo'}</InkButton>
      </Screen>
    );
  return (
    <Screen title={<>Reorder <Named name={treatmentShort(journey, card)} />?</>} line={!journey.lastRefillDate && daysLeft <= 0 ? `Week ${week}. No order logged yet — if you got a pack recently, tap “I just got a new pack”.` : `Week ${week}. About ${Math.max(0, daysLeft)} days left${daysLeft <= s.courierDelayDays + 3 ? ' — order soon, delivery can take a while.' : '.'}`} testId="refill-flow" top={<Switcher />}>
      {sku && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="mb-4 flex items-center gap-4 rounded-[20px] border border-line bg-card p-3 hover:border-ink" data-testid="refill-product">
          <span className="discreet-hide relative size-[72px] shrink-0 overflow-hidden rounded-[14px] border border-ink/10 bg-[#eef3fb]"><Image src={sku.img} alt="" fill sizes="72px" className="object-cover" /></span>
          <span className="min-w-0"><span className="discreet-hide line-clamp-2 font-bold leading-5">{sku.name}</span><span className="discreet-only block font-bold leading-5">Your treatment</span><span className="text-[14px] font-semibold text-ink-soft">₹{sku.price.toLocaleString('en-IN')} on manmatters.com</span></span>
        </a>
      )}
      <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => void order()} className="tp-press flex min-h-14 items-center justify-center gap-2 rounded-full border border-ink/10 bg-marigold px-6 text-[18px] font-bold text-on-color" data-testid="refill-yes">
        Reorder on Man Matters <ExternalLink size={18} strokeWidth={2.25} aria-hidden="true" />
      </a>
      {card.smallerPack && <a href={shopUrl(journey, 'smaller_pack')} target="_blank" rel="noopener noreferrer" onClick={() => void order()} className="min-h-11 self-center pt-2 font-semibold text-ink underline underline-offset-[6px]" data-testid="refill-small">Choose a smaller pack there</a>}
      {daysLeft > s.courierDelayDays + 3 && (
        <AddToCalendar className="self-center" id={`reorder-${journey.id}-${toISODate(appNow())}`} date={addDays(appNow(), daysLeft - s.courierDelayDays - 1)} path="/decide?mode=refill"
          title="Time to reorder (thrivepal)" body="Your pack runs low soon and delivery takes a few days. Open thrivepal to reorder." label="Not yet — remind me when it’s time" testId="remind-reorder" />
      )}
      <InkButton variant="quiet" onClick={async () => { await order(); setDone('have'); }} testId="refill-have" className="self-center">I just got a new pack</InkButton>
      <InkButton variant="quiet" href="/?ask=worth_it" testId="refill-unsure" className="self-center">Not sure it’s worth it</InkButton>
      <InkButton variant="quiet" onClick={onNo} testId="refill-no" className="self-center">I want to stop</InkButton>
      <ServiceInline service="help" from="refill" className="self-center">Order, delivery or refund question? Man Matters help</ServiceInline>
    </Screen>
  );
}

/** With more than one treatment: which one is this about? */
function Switcher() {
  const mine = useMyJourneys();
  const { journey } = useActiveJourney();
  if (!mine || mine.length < 2 || !journey) return null;
  return (
    <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Which treatment" data-testid="decide-switcher">
      {mine.map((j, i) => (
        <button key={j.id} type="button" onClick={() => switchTreatment(j.id)} aria-pressed={j.id === journey.id} className={cx('tp-press min-h-10 max-w-full truncate rounded-full border-2 px-4 text-[14px] font-bold', j.id === journey.id ? 'border-ink bg-ink text-cream' : 'border-line-strong bg-card')}>
          <span className="discreet-hide">{treatmentShort(j)}</span><span className="discreet-only">Treatment {i + 1}</span>
        </button>
      ))}
    </div>
  );
}

function Stop({ ctx }: { ctx: Ctx }) {
  const { journey, card: c, week } = ctx;
  const [reason, setReason] = useState<QuitReason | null>(null);
  const [typing, setTyping] = useState(false);
  const [otherText, setOtherText] = useState('');
  const [worked, setWorked] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const pick = async (r: QuitReason, text?: string) => {
    await db().quitEvents.put({ id: uid('q_'), journeyId: journey.id, week, reason: r, text, createdAt: new Date().toISOString() });
    await recordInsight({ kind: 'quit', week, reason: r, switchedSameDrug: r === 'switching_brand' });
    if (r === 'not_working' || (r === 'too_early' && week >= c.judgeAtWeek)) await recordInsight({ kind: 'routed', week });
    setReason(r);
  };
  const doctor = <InkButton href={`/doctor-summary/${journey.id}`} testId="stop-doctor">Talk to a Man Matters doctor</InkButton>;
  const done = (label = 'Done') => <InkButton href="/" variant="quiet" className="self-center">{label}</InkButton>;

  if (stopped)
    return (
      <Screen title="Okay. Take care." line="Your photos and notes stay in your account if you come back." testId="stopped">
        <InkButton href="/">Done</InkButton>
      </Screen>
    );

  if (!reason && typing)
    return (
      <Screen title="What’s making you stop?" testId="stop-flow">
        <TalkBox text={otherText} onText={setOtherText} submitLabel="Send" onSubmit={(t) => pick(/brand|switch|another|other company|cheaper one/i.test(t) ? 'switching_brand' : 'other', t)} testId="stop-other" />
      </Screen>
    );

  if (!reason)
    return (
      <Screen title={<>What’s making you stop <Named name={treatmentShort(journey, c)} />?</>} line="Any answer is fine. I’ll only show you what helps with it." testId="stop-flow" top={<Switcher />}>
        <div>
          {REASONS.map((r) => (
            <RuledOption key={r.key} onClick={() => (r.key === 'other' ? setTyping(true) : pick(r.key))} testId={`reason-${r.key}`}>
              {r.label}
            </RuledOption>
          ))}
        </div>
      </Screen>
    );

  const id = `stop-path-${reason}`;
  if (reason === 'too_early' && week < c.judgeAtWeek) {
    const n = c.judgeAtWeek - week;
    return (
      <Screen title={`Week ${week} is too early to judge.`} line={`If it’s going to work for you, it usually shows from week ${c.judgeAtWeek}. That’s ${n} week${n === 1 ? '' : 's'} away. Stop now and you won’t find out.`} testId={id}>
        <InkButton href="/">Okay, I’ll keep going</InkButton>
        <InkButton variant="quiet" onClick={() => setStopped(true)} className="self-center" testId="stop-anyway">Stop anyway</InkButton>
      </Screen>
    );
  }
  if (reason === 'too_early' || reason === 'not_working')
    return (
      <Screen title="This doesn’t seem to be working." line="That’s not your fault. A doctor can suggest a better plan." testId={id}>
        {doctor}
        {c.category === 'hair' && (
          <div className="mt-4 flex flex-col gap-3" data-testid="stop-services">
            <p className="eyebrow">Before you switch, find out why</p>
            <ServiceLink service="bloodTest" from="stop_not_working" why="Low iron, thyroid or vitamins can keep hair falling whatever you apply." cta="See the blood test" />
            <ServiceLink service="hairTest" from="stop_not_working" why="Not sure this was the right treatment for your kind of hair fall?" cta="Take the hair test" />
          </div>
        )}
        {done()}
      </Screen>
    );
  if (reason === 'side_effect')
    return (
      <Screen title="Side effects are a fair reason." line="These usually help. If not, talk to a doctor." testId={id}>
        <div className="mb-6 flex flex-col gap-3">
          {c.commonEffects.filter((e) => e.key !== 'shedding').map((e) => (
            <Sheet key={e.key} className="p-4">
              <h2 className="mb-2 text-[18px] font-bold">{e.label}</h2>
              <ul className="flex flex-col gap-2">{e.tips.map((t) => <li key={t} className="flex gap-3 text-[15px] leading-[22px]"><span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-marigold" aria-hidden="true" />{t}</li>)}</ul>
            </Sheet>
          ))}
        </div>
        {doctor}
        {done()}
      </Screen>
    );
  if (reason === 'money')
    return (
      <Screen title="Money is a real reason." line={c.essentials} testId={id}>
        {c.smallerPack && <Sheet className="mb-6 bg-mint p-4 text-on-color"><p className="text-[15px] font-semibold">{c.smallerPack.replace(' (simulated)', '')}</p></Sheet>}
        {paused ? (
          <p className="rounded-[18px] border border-ink/10 bg-mint p-4 font-semibold text-on-color" role="status" data-testid="paused">Paused. Come back any time.<span className="mt-1 block text-[13px] font-medium">Demo — nothing changed.</span></p>
        ) : (
          <InkButton onClick={() => setPaused(true)} testId="pause">Pause for now</InkButton>
        )}
        {done()}
      </Screen>
    );
  if (reason === 'need_over')
    return (
      <Screen title="Glad it helped." line="Come back any time." testId={id}>
        <StepArt step={1} className="mb-6 size-24" />
        {!worked ? (
          <div className="mb-8">
            <p className="mb-3 text-ink-soft">What worked for you? (optional)</p>
            <div className="flex flex-wrap gap-2">
              {[...c.signalsOfWorking, 'Hard to say'].map((s) => (
                <TextChip key={s} onClick={async () => { setWorked(s); await db().quitEvents.put({ id: uid('q_'), journeyId: journey.id, week, reason: 'need_over', text: `worked: ${s}`, createdAt: new Date().toISOString() }); }}>{s}</TextChip>
              ))}
            </div>
          </div>
        ) : (
          <p className="mb-8 text-[18px] font-semibold text-ink-soft" role="status">Thanks.</p>
        )}
        <InkButton href="/">Done</InkButton>
      </Screen>
    );
  const brand = reason === 'switching_brand' ? c.rumours.find((r) => r.key === 'same_drug_brand') : undefined;
  return (
    <Screen title="Thanks for telling me." line={brand ? brand.answer : 'If it’s about results, a doctor can help.'} testId={id}>
      {doctor}
      {done()}
    </Screen>
  );
}

function Screen({ title, line, children, testId, top }: { title: React.ReactNode; line?: string; children: React.ReactNode; testId: string; top?: React.ReactNode }) {
  const stop = useSearchParams().get('mode') === 'stop';
  return (
    <div className="flex w-full flex-1 flex-col" data-testid={testId}>
      <PageHeader eyebrow={stop ? 'Before you stop' : 'Refill'} title={title} sub={line} art={<Spot kind={stop ? 'stop' : 'refill'} className="size-28" />} />
      {top && <div className="mb-5">{top}</div>}
      <Sheet sticker className="tp-pop w-full max-w-[720px] p-5 md:p-8">
        <div className="flex flex-col gap-2">{children}</div>
      </Sheet>
      <p className="mt-5 max-w-[720px] text-[14px] text-ink-soft">{stop ? 'Leaving is always one tap. I’ll only show what helps with your reason.' : 'Orders happen on manmatters.com. I just keep track of when you’ll run out.'}</p>
    </div>
  );
}

/** A product name that discreet mode replaces with "your treatment". */
function Named({ name }: { name: string }) {
  return <><span className="discreet-hide">{name}</span><span className="discreet-only">your treatment</span></>;
}
