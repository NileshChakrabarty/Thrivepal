'use client';
// Refill and "I want to stop". Never guilt, never a hidden cancel. One primary action per screen.
import { useLayoutEffect, useState } from 'react';
import { db, uid } from '@/lib/db';
import { recordInsight, useActiveJourney } from '@/lib/journey';
import { appNow, useSettings } from '@/lib/settings';
import { daysOfSupplyLeft } from '@/lib/supply';
import { toISODate } from '@/lib/time';
import type { Journey, ProductCard, QuitReason } from '@/lib/types';
import { InkButton, RuledOption, Sheet, TextChip } from '@/components/primitives/base';
import { TalkBox } from '@/components/primitives/TalkBox';
import { StepArt } from '@/components/illustrations/brand';

const REASONS: { key: QuitReason; label: string }[] = [
  { key: 'too_early', label: 'I’m not seeing results' },
  { key: 'side_effect', label: 'A side effect' },
  { key: 'not_working', label: 'It isn’t working for me' },
  { key: 'money', label: 'Money' },
  { key: 'need_over', label: 'I don’t need it any more' },
  { key: 'other', label: 'Something else' },
];

export function Decide() {
  const [mode, setMode] = useState<'refill' | 'stop' | null>(null);
  // Next.js restores this page's old state when you come back; start fresh on every visit.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => {
    setVisit((n) => n + 1);
    setMode(new URLSearchParams(window.location.search).get('mode') === 'refill' ? 'refill' : 'stop');
  }, []);
  const { journey, card, week, loading } = useActiveJourney();
  if (!mode || loading) return <div className="flex-1" />;
  if (!journey || !card) {
    return (
      <Screen title="Set up your product first." testId="decide-empty">
        <InkButton href="/">Set up</InkButton>
      </Screen>
    );
  }
  const ctx: Ctx = { journey, card, week };
  return mode === 'refill' ? <Refill key={`r${visit}`} ctx={ctx} onNo={() => { window.history.replaceState(null, '', '/decide?mode=stop'); setMode('stop'); }} /> : <Stop key={`${journey.id}-${visit}`} ctx={ctx} />;
}

interface Ctx { journey: Journey; card: ProductCard; week: number }

function Refill({ ctx, onNo }: { ctx: Ctx; onNo: () => void }) {
  const { journey, card, week } = ctx;
  const s = useSettings();
  const [done, setDone] = useState<'full' | 'small' | null>(null);
  const standardDose = card.doseOptions?.includes('twice') ? 'twice' : 'once';
  const daysLeft = daysOfSupplyLeft({ startDate: journey.startDate, lastRefillDate: journey.lastRefillDate, packDays: journey.packDays, doseFrequency: journey.doseFrequency, standardDose }, appNow());
  void s.timeOffsetDays; // re-render when demo time moves
  const order = async (small: boolean) => {
    const today = toISODate(appNow());
    await db().journeys.update(journey.id, { lastRefillDate: today, refillDates: [...(journey.refillDates ?? []), today] });
    setDone(small ? 'small' : 'full');
  };
  if (done)
    return (
      <Screen title={done === 'small' ? 'Smaller pack ordered.' : 'Reorder placed.'} line="This is a demo, so nothing was charged." testId="reorder-done">
        <InkButton href="/">Done</InkButton>
      </Screen>
    );
  return (
    <Screen title={`Reorder ${card.shortName}?`} line={`Week ${week}. About ${Math.max(0, daysLeft)} days left${daysLeft <= s.courierDelayDays + 3 ? ' — order soon, delivery can take a while.' : '.'}`} testId="refill-flow">
      <InkButton onClick={() => order(false)} testId="refill-yes">Reorder</InkButton>
      {card.smallerPack && <InkButton variant="quiet" onClick={() => order(true)} testId="refill-small" className="self-center">Order a smaller pack</InkButton>}
      <InkButton variant="quiet" href="/?ask=worth_it" testId="refill-unsure" className="self-center">Not sure it’s worth it</InkButton>
      <InkButton variant="quiet" onClick={onNo} testId="refill-no" className="self-center">I want to stop</InkButton>
    </Screen>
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
  const doctor = <InkButton href={`/doctor-summary/${journey.id}`} testId="stop-doctor">Book a free doctor call</InkButton>;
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
      <Screen title="What’s making you stop?" line="Any answer is fine." testId="stop-flow">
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
      <Screen title={`Week ${week} is early to judge.`} line={`Most people see change from week ${c.judgeAtWeek} — ${n} week${n === 1 ? '' : 's'} away.`} testId={id}>
        <InkButton href="/">Keep going</InkButton>
        <InkButton variant="quiet" onClick={() => setStopped(true)} className="self-center" testId="stop-anyway">Stop anyway</InkButton>
      </Screen>
    );
  }
  if (reason === 'too_early' || reason === 'not_working')
    return (
      <Screen title="This doesn’t seem to be working." line="That’s not your fault. A doctor can suggest a better plan." testId={id}>
        {doctor}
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
          <p className="rounded-[24px] border-2 border-ink bg-mint p-4 font-semibold text-on-color" role="status" data-testid="paused">Paused. Come back any time.<span className="mt-1 block text-[13px] font-medium">Demo — nothing changed.</span></p>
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

function Screen({ title, line, children, testId }: { title: string; line?: string; children: React.ReactNode; testId: string }) {
  return (
    <div className="flex flex-1 items-start justify-center pt-2 md:pt-8" data-testid={testId}>
      <Sheet sticker className="tp-pop w-full max-w-[640px] p-6 md:p-10">
        <h1 className="text-h1">{title}</h1>
        {line && <p className="mt-2 text-ink-soft">{line}</p>}
        <div className="mt-8 flex flex-col gap-2">{children}</div>
      </Sheet>
    </div>
  );
}
