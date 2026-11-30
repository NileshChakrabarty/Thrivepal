'use client';
// The Answer Card — PRD §7.5 / DESIGN §7. One moment, one answer, one next step.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import type { Answer, ProductCard } from '@/lib/types';
import { RULE_DESCRIPTIONS, type RuleId } from '@/lib/verdict';
import { verdictText } from '@/lib/copy';
import { speak, stopSpeaking } from '@/lib/voice/tts';
import { useSettings } from '@/lib/settings';
import { Almanac } from './primitives/Almanac';
import { Diptych, type DiptychNow, type DiptychThen } from './primitives/Diptych';
import { VerdictMark } from './primitives/VerdictMark';
import { Disclosure, InkButton, MonoLabel, Sheet } from './primitives/base';

export interface AnswerCardProps {
  answer: Answer;
  card: ProductCard;
  then: DiptychThen;
  now: DiptychNow;
  staticAudioSrc?: string;
  onReportBatch?: () => Promise<{ similar: number }>;
}

export function AnswerCard({ answer, card, then, now, staticAudioSrc, onReportBatch }: AnswerCardProps) {
  const reduce = useReducedMotion();
  const settings = useSettings();
  const [tipsOpen, setTipsOpen] = useState(false);
  const [reported, setReported] = useState<{ similar: number } | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const spokeOnce = useRef(false);

  const spokenText = answer.spoken ?? `${verdictText(answer)}. ${answer.whatItMeans} ${answer.nextStep.label}.`;
  const listen = async () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    const how = await speak({ text: spokenText, cacheKey: answer.id, staticSrc: staticAudioSrc, language: settings.language, onEnd: () => setSpeaking(false) }).catch(() => 'none');
    if (how === 'none') setSpeaking(false);
  };

  // Auto read-aloud only when voice replies are on and discreet mode is off (PRD §7.5, DESIGN §5).
  useEffect(() => {
    if (spokeOnce.current || !settings.voiceReplies || settings.discreet) return;
    spokeOnce.current = true;
    try { navigator.vibrate?.(8); } catch {}
    listen();
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.voiceReplies, settings.discreet]);

  useEffect(() => () => stopSpeaking(), []);

  const ease = [0.2, 0.7, 0.2, 1] as const;
  const rise = (i: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.32, delay: 0.08 * i, ease } };

  const action = answer.nextStep.action;
  const primary = (() => {
    const label = answer.nextStep.label;
    switch (action) {
      case 'keep_going':
        return <InkButton href="/journey" testId="next-step">{label}</InkButton>;
      case 'doctor_summary':
        return <InkButton href={`/doctor-summary/${answer.journeyId}`} testId="next-step">{label}</InkButton>;
      case 'refill':
        return <InkButton href="/decide?mode=refill" testId="next-step">{label}</InkButton>;
      case 'tips':
        return <InkButton onClick={() => setTipsOpen((o) => !o)} testId="next-step">{label}</InkButton>;
      case 'report_batch':
        return reported ? null : (
          <InkButton
            testId="next-step"
            onClick={async () => setReported((await onReportBatch?.()) ?? { similar: 0 })}
          >
            {label}
          </InkButton>
        );
      default:
        return null;
    }
  })();

  return (
    <article aria-live="polite" aria-label="Your answer" data-testid="answer-card" data-rule={answer.ruleId} className="flex flex-col gap-5">
      <motion.header {...rise(0)} className="flex items-center justify-between gap-3 pt-1">
        <VerdictMark verdict={answer.verdict} label={answer.verdictLabel} />
        <button
          type="button"
          onClick={listen}
          className="label-mono min-h-11 shrink-0 px-1 text-ink hover:text-kohl"
          aria-label={speaking ? 'Stop reading aloud' : 'Listen to this answer'}
          data-testid="listen"
        >
          {speaking ? '■ stop' : '▶ listen'}
        </button>
      </motion.header>

      <motion.div {...rise(1)}>
        <Diptych then={then} now={now} week={answer.week} />
      </motion.div>

      <motion.section {...rise(2)} aria-label="Where you are">
        <MonoLabel as="h3" className="mb-1">Where you are</MonoLabel>
        <p className="mb-3 text-[15px] leading-[22px] text-ink">{answer.whereYouAre}</p>
        <Almanac card={card} week={answer.week} mini caption=" " discreet={settings.discreet} />
      </motion.section>

      <motion.section {...rise(3)} aria-label="What it means">
        <MonoLabel as="h3" className="mb-1.5">What it means</MonoLabel>
        <p className="font-serif text-[21px] leading-[28px] text-ink" data-testid="what-it-means">{answer.whatItMeans}</p>
      </motion.section>

      <motion.div {...rise(4)} className="flex flex-col gap-3">
        {primary}
        {tipsOpen && answer.tips && (
          <Sheet className="p-4" data-testid="tips">
            <MonoLabel as="h3" className="mb-2">What usually helps</MonoLabel>
            <ul className="flex flex-col gap-2">
              {answer.tips.map((t) => (
                <li key={t} className="flex gap-3 text-[15px] leading-[22px]">
                  <span className="mt-[11px] h-px w-3 shrink-0 bg-ink" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {reported && (
          <Sheet className="p-4" data-testid="batch-reported">
            <p className="font-serif text-[19px] leading-6">Thanks — we’ve flagged batch <span className="data-mono">{answer.batch ?? 'on your pack'}</span> for checking.</p>
            {reported.similar > 0 && <p className="label-mono mt-2 text-ink-soft">{reported.similar} similar reports this week</p>}
          </Sheet>
        )}
        {action === 'report_batch' && answer.tips && !tipsOpen && (
          <button type="button" onClick={() => setTipsOpen(true)} className="min-h-11 self-start text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]">
            How to store it
          </button>
        )}
        {action !== 'doctor_summary' && answer.verdict === 'talk_to_doctor' && (
          <InkButton variant="quiet" href={`/doctor-summary/${answer.journeyId}`}>Prepare doctor summary</InkButton>
        )}
      </motion.div>

      <motion.footer {...rise(5)} className="border-t border-rule pt-3">
        <Disclosure summary="Why this answer?" testId="why">
          <p>
            <span className="data-mono text-ink" data-testid="rule-id">{answer.ruleId.split('_')[0]}</span> · {RULE_DESCRIPTIONS[answer.ruleId as RuleId] ?? ''}
          </p>
          <p className="mt-1">
            The verdict comes from fixed rules for {card.shortName}, not from AI.{' '}
            {answer.copySource === 'ai' ? 'The wording was written by AI within those rules.' : answer.copySource === 'precomputed' ? 'This is a precomputed sample.' : 'The wording is a reviewed template.'}
          </p>
        </Disclosure>
        <p className="text-small mt-2 text-ink-soft">Not a diagnosis. If something feels very wrong, talk to a doctor.</p>
        <p className="mt-1 font-serif text-[17px] italic text-ink-soft">I’m here if anything changes.</p>
        <div className="mt-3">
          <Link href="/journey" className="label-mono inline-flex min-h-11 items-center text-ink-soft hover:text-kohl">← back to your journey</Link>
        </div>
      </motion.footer>
    </article>
  );
}

/** Safety card — DESIGN §6.11. The only place `alert` appears. Nothing else on screen. */
export function SafetyCard({ kind }: { kind: 'medical' | 'self_harm' }) {
  return (
    <article className="rounded-[14px] border border-rule bg-sheet p-5 pl-6 [border-left:4px_solid_var(--alert)]" data-testid="safety-card" role="alert">
      <h1 className="text-h1 mb-3 text-ink">{kind === 'self_harm' ? 'You don’t have to carry this alone.' : 'Please get medical help now.'}</h1>
      {kind === 'self_harm' ? (
        <p className="mb-5 text-[17px] leading-[26px]">
          What you’re feeling matters. Please talk to someone right now — a trained counsellor at Tele-MANAS is free, confidential and available all day, every day. If you are in immediate danger, call 112.
        </p>
      ) : (
        <p className="mb-5 text-[17px] leading-[26px]">Please stop using the product and get medical help now. If it’s an emergency, call 112.</p>
      )}
      <div className="flex flex-col gap-3">
        <a href="tel:112" className="flex min-h-14 items-center justify-center rounded-full border-[1.5px] border-alert font-serif text-[22px] text-alert">
          Call 112
        </a>
        {kind === 'self_harm' && (
          <a href="tel:14416" className="flex min-h-14 items-center justify-center rounded-full border border-ink/70 font-serif text-[22px] text-ink">
            Call Tele-MANAS · 14416
          </a>
        )}
      </div>
    </article>
  );
}
