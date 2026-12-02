'use client';
// The answer — DESIGN §6.4: a banner in the answer's soft colour with the answer as a plain heading + icon,
// Before / Now cards, a two-sentence "Why", one big button in the answer's strong colour, "Ask something else", Listen.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Check, Clock, Pause, Stethoscope, Volume2 } from 'lucide-react';
import type { Answer, Verdict } from '@/lib/types';
import { answerHeadline, twoSentences } from '@/lib/answers/copy';
import { speak, stopSpeaking } from '@/lib/voice/tts';
import { useSettings } from '@/lib/data/settings';
import { Diptych, type DiptychNow, type DiptychThen } from '@/components/answer/Diptych';
import { InkButton, MonoLabel, Sheet, type Tone } from '@/components/ui/base';
import { AddToCalendar } from '@/components/ui/AddToCalendar';
import { ServiceLink } from '@/components/ui/ServiceLink';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/data/db';
import { findProduct } from '@/content/products';

export interface AnswerCardProps {
  answer: Answer;
  then: DiptychThen;
  now: DiptychNow;
  staticAudioSrc?: string;
  onReportBatch?: () => Promise<{ similar: number }>;
  /** Shown inline (offline): "back to Home" actions call this instead of navigating. */
  onHome?: () => void;
  /** Examples without a natural recording: no Listen (no robotic voices). */
  hideListen?: boolean;
  /** The guided story: the main button continues the story instead of navigating. */
  onNextStep?: () => void;
}

const LOOK: Record<Verdict, { soft: string; strong: string; tone: Tone; Icon: typeof Check; iconText: string }> = {
  on_track: { soft: 'bg-normal-soft', strong: 'bg-normal', tone: 'normal', Icon: Check, iconText: 'text-white' },
  too_early: { soft: 'bg-early-soft', strong: 'bg-early', tone: 'early', Icon: Clock, iconText: 'text-on-color' },
  talk_to_doctor: { soft: 'bg-doctor-soft', strong: 'bg-doctor', tone: 'doctor', Icon: Stethoscope, iconText: 'text-white' },
};

/** The answer as a plain sentence, with an icon so it never relies on colour alone. */
export function AnswerBanner({ answer, onListen, speaking }: { answer: Answer; onListen?: () => void; speaking?: boolean }) {
  const l = LOOK[answer.verdict];
  return (
    <div className={`tp-drop sticker flex items-start gap-4 rounded-[20px] p-5 text-on-color md:p-8 ${l.soft}`} data-testid="verdict-mark" data-verdict={answer.verdict}>
      <span className={`grid size-12 shrink-0 place-items-center rounded-full border border-ink/10 md:size-14 ${l.strong} ${l.iconText}`} aria-hidden="true">
        <l.Icon size={26} strokeWidth={2.5} />
      </span>
      <div className="min-w-0 flex-1">
        <h1 tabIndex={-1} className="font-display text-[28px] font-extrabold leading-[33px] tracking-[-0.01em] outline-none md:text-[40px] md:leading-[46px]" data-testid="headline">{answerHeadline(answer)}</h1>
        {onListen && (
          <button type="button" onClick={onListen} className="tp-press mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/10 bg-card px-4 text-[15px] font-bold text-ink" data-testid="listen" aria-label={speaking ? 'Stop reading aloud' : 'Listen to this answer'}>
            {speaking ? <Pause size={18} strokeWidth={2} /> : <Volume2 size={18} strokeWidth={2} />} {speaking ? 'Stop' : 'Listen'}
          </button>
        )}
      </div>
    </div>
  );
}

export function AnswerCard({ answer, then, now, staticAudioSrc, onReportBatch, onHome, hideListen, onNextStep }: AnswerCardProps) {
  const settings = useSettings();
  // The tips are the answer to "what do I do about it?": shown straight away, not behind a button.
  const tipsOpen = answer.nextStep.action === 'tips';
  const [reported, setReported] = useState<{ similar: number } | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const spoke = useRef(false);
  const why = twoSentences(answer.whatItMeans);
  const spoken = `${answerHeadline(answer)} ${why}`;
  const tone = LOOK[answer.verdict].tone;

  const listen = async () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    const how = await speak({ text: spoken, cacheKey: answer.id, staticSrc: staticAudioSrc, language: settings.language, onEnd: () => setSpeaking(false) }).catch(() => 'none');
    if (how === 'none') setSpeaking(false);
  };

  // Reads itself aloud only when "Read answers out loud" is on and discreet mode is off.
  useEffect(() => {
    if (spoke.current || hideListen || !settings.voiceReplies || settings.discreet) return;
    spoke.current = true;
    listen();
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.voiceReplies, settings.discreet]);
  useEffect(() => () => stopSpeaking(), []);
  // Keyboard and screen-reader users land on the answer itself, not wherever the button they pressed was.
  useEffect(() => { document.querySelector<HTMLElement>('[data-testid="answer-card"] [data-testid="headline"]')?.focus({ preventScroll: true }); }, [answer.id]);

  const check = answer.nextStep.checkAtWeek;
  // Keep going: not a task to tap, a plan — said the way a companion would say it.
  if (answer.nextStep.action === 'keep_going' && check) {
    const ok = onNextStep
      ? <InkButton tone={tone} onClick={onNextStep} testId="next-step">Okay, I’ll keep going</InkButton>
      : <InkButton tone={tone} href={onHome ? undefined : '/'} onClick={onHome} testId="next-step">Okay, I’ll keep going</InkButton>;
    return (
      <article aria-live="polite" aria-label="Your answer" data-testid="answer-card" data-rule={answer.ruleId} className="flex flex-col gap-5">
        <AnswerBanner answer={answer} onListen={hideListen ? undefined : listen} speaking={speaking} />
        <Diptych then={then} now={now} week={answer.week} />
        <Why text={why} />
        <section style={{ ['--d' as string]: '320ms' }} className="tp-pop flex flex-col gap-4 rounded-[20px] border border-ink/10 bg-card p-5 md:p-7" aria-label="What happens next" data-testid="plan">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full border border-ink/10 bg-marigold text-on-color" aria-hidden="true"><CalendarCheck size={24} strokeWidth={2.25} /></span>
            <div className="min-w-0">
              <MonoLabel as="h2" className="mb-1">What happens next</MonoLabel>
              <p className="font-display text-[22px] font-extrabold leading-7 md:text-[26px] md:leading-8" data-testid="plan-line">Keep going. I’ll check in with you at week {check}.</p>
              <p className="mt-1 text-[16px] text-ink-soft">You don’t have to decide anything today. The check-in will be waiting here.</p>
            </div>
          </div>
          {ok}
          {!onNextStep && (
            <AddToCalendar className="self-center" id={`check-${answer.id}`} date={new Date(new Date(answer.createdAt).getTime() + (check - answer.week) * 7 * 86_400_000)}
              title="Check-in: how’s it going? (thrivepal)" body={`Week ${check}. Open thrivepal and tell me how it’s going — I’ll compare it with when you started.`} label={`Remind me at week ${check}`} />
          )}
        </section>
        <AskAgain onHome={onHome} />
      </article>
    );
  }
  const primary = (() => {
    if (onNextStep) {
      const label = answer.nextStep.action === 'doctor_summary' ? 'Talk to a Man Matters doctor' : answer.nextStep.action === 'refill' ? 'Check my refill' : 'Done';
      return <InkButton tone={tone} onClick={onNextStep} testId="next-step">{label}</InkButton>;
    }
    switch (answer.nextStep.action) {
      case 'doctor_summary':
        return <InkButton tone={tone} href={`/doctor-summary/${answer.journeyId}`} testId="next-step">Talk to a Man Matters doctor</InkButton>;
      case 'refill':
        return <InkButton tone={tone} href="/decide?mode=refill" testId="next-step">Check my refill</InkButton>;
      case 'tips':
        return <InkButton tone={tone} href={onHome ? undefined : '/'} onClick={onHome} testId="next-step">Got it</InkButton>;
      case 'report_batch':
        return reported ? null : (
          <InkButton tone={tone} testId="next-step" onClick={async () => setReported((await onReportBatch?.()) ?? { similar: 0 })}>Report this batch</InkButton>
        );
      default:
        return <InkButton tone={tone} href={onHome ? undefined : '/'} onClick={onHome} testId="next-step">Done</InkButton>;
    }
  })();

  return (
    <article aria-live="polite" aria-label="Your answer" data-testid="answer-card" data-rule={answer.ruleId} className="flex flex-col gap-5">
      <AnswerBanner answer={answer} onListen={hideListen ? undefined : listen} speaking={speaking} />

      <Diptych then={then} now={now} week={answer.week} />

      <Why text={why} />

      <div className="flex flex-col gap-3">
        {tipsOpen && answer.tips && (
          <Sheet className="tp-pop p-5" data-testid="tips">
            <MonoLabel as="h2" className="mb-3">What helps</MonoLabel>
            <ul className="flex flex-col gap-2.5">
              {answer.tips.map((t) => (
                <li key={t} className="flex gap-3 text-[16px] leading-[24px]">
                  <span className="mt-2 size-2.5 shrink-0 rounded-full bg-marigold" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {primary}
        <NextService answer={answer} />
        {reported && (
          <Sheet className="tp-pop bg-mint p-5 text-on-color" data-testid="batch-reported">
            <p className="text-[18px] font-bold">Reported batch {answer.batch ?? 'on your pack'}.</p>
            <p className="mt-1 text-[14px]">In this concept, two or more reports in a week flag a batch for Man Matters’ quality team. Don’t use this bottle meanwhile.</p>
            {reported.similar > 0 && <p className="mt-1 text-[15px]">{reported.similar} other reports this week</p>}
          </Sheet>
        )}
        <AskAgain onHome={onHome} />
      </div>
    </article>
  );
}

/** The Man Matters service that is the natural next step after this answer, if there is one. Most answers have none. */
function NextService({ answer }: { answer: Answer }) {
  const category = useLiveQuery(async () => {
    const j = await db().journeys.get(answer.journeyId);
    return j ? findProduct(j.productId)?.category ?? null : null;
  }, [answer.journeyId]);
  const from = answer.ruleId;
  if (answer.ruleId === 'R1_product_unsafe' || answer.ruleId === 'R2_product_ok')
    return <ServiceLink service="contact" from={from} why="Tell Man Matters about this pack, with the batch number." cta="Contact Man Matters" />;
  if (category !== 'hair') return null;
  if (answer.ruleId === 'R4_shedding_spike')
    return <ServiceLink service="bloodTest" from={from} why="Sudden heavy shedding can come from low iron or thyroid. A blood test checks — worth showing the doctor." cta="See the blood test" />;
  if (answer.ruleId === 'R7_no_change_honest' || answer.ruleId === 'R7_no_change_reported')
    return <ServiceLink service="bloodTest" from={from} why="Before you change treatment, rule out what a hair product can’t fix: thyroid, iron and vitamins." cta="See the blood test" />;
  return null;
}

function Why({ text }: { text: string }) {
  return (
    <section style={{ ['--d' as string]: '240ms' }} className="tp-pop rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] p-5 md:p-7" aria-label="Why">
      <MonoLabel as="h2" className="mb-1.5">Why</MonoLabel>
      <p className="text-[19px] font-medium leading-[29px] text-ink md:text-[21px] md:leading-[31px]" data-testid="what-it-means">{text}</p>
    </section>
  );
}

function AskAgain({ onHome }: { onHome?: () => void }) {
  const cls = 'inline-flex min-h-11 items-center self-center font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[6px]';
  return onHome
    ? <button type="button" onClick={onHome} className={cls} data-testid="ask-again">Ask something else</button>
    : <Link href="/" className={cls} data-testid="ask-again">Ask something else</Link>;
}

/** Safety card — DESIGN §6.6: plain, red-accented, big call buttons, nothing else. */
export function SafetyCard({ kind }: { kind: 'medical' | 'self_harm' }) {
  return (
    <article className="rounded-[20px] border-2 border-alert bg-alert-soft p-6 text-on-color md:p-8" data-testid="safety-card" role="alert">
      <h1 className="mb-3 font-display text-[30px] font-extrabold leading-9">{kind === 'self_harm' ? 'You don’t have to carry this alone.' : 'Please get medical help now.'}</h1>
      <p className="mb-6 text-[18px] leading-[27px]">
        {kind === 'self_harm' ? 'Talk to someone now. Tele-MANAS is free and open all day.' : 'Stop using the product. In an emergency, call 112.'}
      </p>
      <div className="flex flex-col gap-3">
        <a href={kind === 'self_harm' ? 'tel:14416' : 'tel:112'} className="tp-press flex min-h-16 items-center justify-center rounded-full border border-ink/10 bg-alert text-[22px] font-bold text-white">
          {kind === 'self_harm' ? 'Call Tele-MANAS · 14416' : 'Call 112'}
        </a>
        {kind === 'self_harm' && (
          <a href="tel:112" className="tp-press flex min-h-14 items-center justify-center rounded-full border border-ink/10 bg-card text-[18px] font-bold text-ink">
            In danger right now? Call 112
          </a>
        )}
      </div>
    </article>
  );
}
