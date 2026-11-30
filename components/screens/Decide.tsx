'use client';
// Decision flow — PRD §7.6. Refill check and "I want to stop". Never guilt, never a hidden cancel.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { db, uid } from '@/lib/db';
import { recordInsight, useActiveJourney, useAnswers } from '@/lib/journey';
import { appNow } from '@/lib/settings';
import { toISODate } from '@/lib/time';
import { phaseFor } from '@/lib/verdict';
import type { Answer, Journey, ProductCard, QuitReason } from '@/lib/types';
import { Almanac } from '@/components/primitives/Almanac';
import { VerdictMark } from '@/components/primitives/VerdictMark';
import { InkButton, MonoLabel, RuledOption, SerifQuote, Sheet, TextChip } from '@/components/primitives/base';
import { PlayStrip } from '@/components/primitives/media';
import { InkLine } from '@/components/primitives/InkLine';
import { DoorAjar } from '@/components/illustrations';

const REASONS: { key: QuitReason; label: string }[] = [
  { key: 'too_early', label: 'Too early — not seeing results' },
  { key: 'side_effect', label: 'A side effect' },
  { key: 'not_working', label: 'It isn’t working for me' },
  { key: 'money', label: 'Money' },
  { key: 'need_over', label: 'I don’t need it any more' },
  { key: 'other', label: 'Something else' },
];

export function Decide() {
  const [mode, setMode] = useState<'refill' | 'stop' | null>(null);
  useEffect(() => setMode(new URLSearchParams(window.location.search).get('mode') === 'refill' ? 'refill' : 'stop'), []);
  const { journey, card, week, loading } = useActiveJourney();
  const answers = useAnswers(journey?.id);
  if (!mode || loading) return <div className="flex-1" />;
  if (!journey || !card) {
    return (
      <div className="flex flex-1 flex-col justify-center gap-6 pt-6">
        <h1 className="text-h1">No journey on this phone yet.</h1>
        <InkButton href="/start">Start my day one</InkButton>
      </div>
    );
  }
  const ctx: Ctx = { journey, card, week, answers };
  return mode === 'refill' ? <Refill ctx={ctx} onNo={() => { window.history.replaceState(null, '', '/decide?mode=stop'); setMode('stop'); }} /> : <Stop key={journey.id} ctx={ctx} />;
}

interface Ctx { journey: Journey; card: ProductCard; week: number; answers?: Answer[] }

function Refill({ ctx, onNo }: { ctx: Ctx; onNo: () => void }) {
    const { journey, card, week, answers } = ctx;
    const [done, setDone] = useState<'full' | 'small' | null>(null);
    const latest = answers?.[answers.length - 1];
    const latestMeasure = [...(answers ?? [])].reverse().find((a) => a.now.measurementLine);
    const order = async (small: boolean) => {
      const today = toISODate(appNow());
      await db().journeys.update(journey!.id, { lastRefillDate: today, refillDates: [...(journey!.refillDates ?? []), today] });
      setDone(small ? 'small' : 'full');
    };
    return (
      <div className="flex flex-col gap-6 pt-4" data-testid="refill-flow">
        <div>
          <MonoLabel as="p" className="mb-2">Refill check · week {week}</MonoLabel>
          <h1 className="text-h1">30 seconds before you reorder.</h1>
        </div>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2">
          <Sheet aged className="rounded-b-none p-3.5 min-[360px]:rounded-r-none min-[360px]:rounded-bl-[14px]">
            <MonoLabel as="h2" className="mb-2">Day 1</MonoLabel>
            <SerifQuote size="sm">{journey!.baseline.transcript.split(/(?<=[.!?])\s+/)[0]}</SerifQuote>
            <div className="mt-2 flex flex-wrap gap-1">{journey!.baseline.markers.slice(0, 3).map((m) => <TextChip key={m.id} size="sm">{m.label}</TextChip>)}</div>
            {(journey!.baseline.audioSrc || journey!.baseline.audioBlobId) && <div className="mt-3"><PlayStrip ticks={journey!.baseline.waveform ?? []} src={journey!.baseline.audioSrc} blobId={journey!.baseline.audioBlobId} sample={journey!.isSample} /></div>}
          </Sheet>
          <Sheet className="rounded-t-none border-t-0 p-3.5 min-[360px]:rounded-l-none min-[360px]:rounded-tr-[14px] min-[360px]:border-l-0 min-[360px]:border-t">
            <MonoLabel as="h2" className="mb-2 text-ink">Now · week {week}</MonoLabel>
            {latest ? (
              <>
                <VerdictMark verdict={latest.verdict} label={latest.verdictLabel} size="sm" animate={false} />
                {latestMeasure?.now.measurementLine && <p className="data-mono mt-2 text-[12px] leading-[17px]">{latestMeasure.now.measurementLine}</p>}
                {latestMeasure?.now.finding && <p className="mt-1 text-[14px]">{latestMeasure.now.finding}</p>}
              </>
            ) : (
              <p className="text-[14px] text-ink-soft">No check-ins yet. That’s fine — {phaseFor(card!, week).whatsNormal.toLowerCase()}</p>
            )}
          </Sheet>
        </div>
        {done ? (
          <Sheet className="p-4" data-testid="reorder-done">
            <p className="font-serif text-[20px] leading-[26px]">{done === 'small' ? 'Smaller pack ordered.' : 'Reorder placed.'} I’ll count your supply from today.</p>
            <p className="label-mono mt-2 text-ink-soft">simulated — nothing was charged</p>
            <InkButton href="/journey" variant="quiet" className="mt-2">Back to my journey</InkButton>
          </Sheet>
        ) : (
          <section aria-labelledby="worth">
            <h2 id="worth" className="mb-2 font-serif text-[24px]">Worth continuing?</h2>
            <RuledOption onClick={() => order(false)} testId="refill-yes">Yes, reorder</RuledOption>
            {card!.smallerPack && <RuledOption onClick={() => order(true)} testId="refill-small" hint="simulated">Yes, a smaller pack</RuledOption>}
            <Link href="/doubt?chip=worth_it" className="group flex min-h-[56px] items-baseline justify-between border-b border-rule py-3.5 font-serif text-[21px] hover:text-kohl" data-testid="refill-unsure">Not sure <span aria-hidden="true" className="text-ink-soft">→</span></Link>
            <RuledOption onClick={onNo} testId="refill-no">No</RuledOption>
          </section>
        )}
      </div>
    );
  }

function Stop({ ctx }: { ctx: Ctx }) {
    const { journey, card, week } = ctx;
    const [reason, setReason] = useState<QuitReason | null>(null);
    const [otherText, setOtherText] = useState<string | null>(null);
    const [worked, setWorked] = useState<string | null>(null);
    const [paused, setPaused] = useState(false);
    const pick = async (r: QuitReason, text?: string) => {
      setReason(r);
      await db().quitEvents.put({ id: uid('q_'), journeyId: journey!.id, week, reason: r, text, createdAt: new Date().toISOString() });
      await recordInsight({ kind: 'quit', week, reason: r, switchedSameDrug: r === 'switching_brand' });
      if (r === 'not_working' || (r === 'too_early' && week >= card!.judgeAtWeek)) await recordInsight({ kind: 'routed', week });
    };
    const c = card!;
    const doctor = <InkButton href={`/doctor-summary/${journey!.id}`} testId="stop-doctor">Prepare doctor summary</InkButton>;
    const back = <InkButton href="/journey" variant="quiet">Back to my journey</InkButton>;

    if (!reason)
      return (
        <div className="flex flex-col pt-4" data-testid="stop-flow">
          <MonoLabel as="p" className="mb-2">Week {week}</MonoLabel>
          <h1 className="text-h1">What’s making you stop?</h1>
          <p className="mt-2 text-ink-soft">Whatever you choose is fine. One honest answer helps me help you.</p>
          <div className="mt-5">
            {REASONS.map((r) => (
              <RuledOption key={r.key} onClick={() => (r.key === 'other' ? setOtherText('') : pick(r.key))} testId={`reason-${r.key}`} selected={r.key === 'other' && otherText !== null}>
                {r.label}
              </RuledOption>
            ))}
          </div>
          {otherText !== null && (
            <div className="mt-5">
              <InkLine prompt="Tell me in your words." onSubmit={(t) => pick(/brand|switch|another|other company|cheaper one/i.test(t) ? 'switching_brand' : 'other', t)} submitLabel="Tell me →" testId="stop-other" />
            </div>
          )}
        </div>
      );

    return (
      <div className="flex flex-col gap-6 pt-4" data-testid={`stop-path-${reason}`}>
        {reason === 'too_early' && week < c.judgeAtWeek && (
          <>
            <h1 className="text-h1">Week {week} is early for {c.shortName}.</h1>
            <Almanac card={c} week={week} />
            <p className="font-serif text-[20px] leading-[27px]">{phaseFor(c, week).whatsNormal} The earliest fair time to judge is week {c.judgeAtWeek} — {c.judgeAtWeek - week} week{c.judgeAtWeek - week === 1 ? '' : 's'} from now.</p>
            <p className="text-ink-soft">Your choice either way. If you stop now, you’ll never know whether it would have worked for you.</p>
            <InkButton href="/journey">Keep going — check at week {c.judgeAtWeek}</InkButton>
            <InkButton href="/" variant="quiet">Stop anyway</InkButton>
          </>
        )}
        {((reason === 'too_early' && week >= c.judgeAtWeek) || reason === 'not_working') && (
          <>
            <VerdictMark verdict="talk_to_doctor" />
            <h1 className="text-h1">This doesn’t look like it’s working for you yet.</h1>
            <p className="font-serif text-[20px] leading-[27px]">That’s not your fault, and it doesn’t mean nothing will. A doctor can look at your summary and suggest a better plan — not just another brand of the same drug.</p>
            {doctor}
            {back}
          </>
        )}
        {reason === 'side_effect' && (
          <>
            <h1 className="text-h1">Side effects are a fair reason.</h1>
            <p className="text-ink-soft">These usually help. If yours isn’t here, or it’s getting worse, talk to a doctor.</p>
            {c.commonEffects.map((e) => (
              <Sheet key={e.key} className="p-4">
                <MonoLabel as="h2" className="mb-2 text-ink">{e.label}</MonoLabel>
                <ul className="flex flex-col gap-1.5">{e.tips.map((t) => <li key={t} className="flex gap-3 text-[15px] leading-[22px]"><span className="mt-[11px] h-px w-3 shrink-0 bg-ink" aria-hidden="true" />{t}</li>)}</ul>
              </Sheet>
            ))}
            {c.isRx && <p className="font-serif text-[19px] italic">An alternative formula exists — ask a doctor whether it suits you.</p>}
            {doctor}
            {back}
          </>
        )}
        {reason === 'money' && (
          <>
            <h1 className="text-h1">Money is a real reason.</h1>
            {c.essentials && <p className="font-serif text-[20px] leading-[27px]">{c.essentials}</p>}
            {c.evidenceNote && <p className="text-small text-ink-soft">{c.evidenceNote}</p>}
            {c.smallerPack && <Sheet className="p-4"><MonoLabel as="p" className="mb-1">Option</MonoLabel><p>{c.smallerPack}</p></Sheet>}
            {paused ? (
              <p className="rounded-[14px] border border-rule bg-sheet p-4" role="status" data-testid="paused">Paused. Nothing will be sent. Come back any time.<span className="label-mono mt-1 block text-ink-soft">simulated</span></p>
            ) : (
              <InkButton variant="outline" onClick={() => setPaused(true)} testId="pause">Pause for now</InkButton>
            )}
            {back}
          </>
        )}
        {reason === 'need_over' && (
          <>
            <DoorAjar className="h-24 w-32 text-ink" />
            <h1 className="text-display">Glad it helped. Come back any time.</h1>
            {!worked ? (
              <div>
                <p className="mb-3 text-ink-soft">One tap, if you like: what worked for you?</p>
                <div className="flex flex-wrap gap-2">
                  {[...c.signalsOfWorking, 'Hard to say'].map((s) => (
                    <TextChip key={s} onClick={async () => { setWorked(s); await db().quitEvents.put({ id: uid('q_'), journeyId: journey!.id, week, reason: 'need_over', text: `worked: ${s}`, createdAt: new Date().toISOString() }); }}>{s}</TextChip>
                  ))}
                </div>
              </div>
            ) : (
              <p className="font-serif text-[19px] italic text-ink-soft" role="status">Thank you. Noted, anonymously.</p>
            )}
            {back}
          </>
        )}
        {(reason === 'other' || reason === 'switching_brand') && (
          <>
            <h1 className="text-h1">Thank you for telling me.</h1>
            {reason === 'switching_brand' && c.rumours.find((r) => r.key === 'same_drug_brand') ? (
              <p className="font-serif text-[20px] leading-[27px]">{c.rumours.find((r) => r.key === 'same_drug_brand')!.answer} {c.rumours.find((r) => r.key === 'same_drug_brand')!.switchingCost}</p>
            ) : (
              <p className="font-serif text-[20px] leading-[27px]">I can’t answer that one well myself. If it’s about how the treatment is going, a doctor can look at your summary with you.</p>
            )}
            {doctor}
            {back}
          </>
        )}
        <p className="label-mono text-ink-soft" data-testid="quit-recorded">Reason noted anonymously</p>
      </div>
    );
  }
