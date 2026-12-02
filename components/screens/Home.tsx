'use client';
// Home: "How's it going?" → (one short follow-up, or a photo only when it helps) → answer.
import { useAllowed } from '@/lib/data/consent';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { getPersona, sampleAnswerId } from '@/content/personas';
import { JUST_ADDED, useActiveJourney, recordInsight } from '@/lib/data/journey';
import { classify, resolveDoubt, type Classified, type Measurements } from '@/lib/answers/resolve';
import { homeChips, moreChips, CHIP_TYPES } from '@/lib/answers/chips';
import { captureFor } from '@/lib/answers/classify';
import { analyzeCloseup, analyzeCompare, analyzeLabel } from '@/lib/answers/analyze';
import { db, putBlob, uid } from '@/lib/data/db';
import { appNow } from '@/lib/data/settings';
import { weekOf } from '@/lib/utils/time';
import type { CaptureNeed, DoubtType, Journey, PhotoRef, ProductCard } from '@/lib/types';
import { TalkBox } from '@/components/ui/TalkBox';
import { InkButton, RuledOption, Sheet, TextChip } from '@/components/ui/base';
import { TreatmentShell } from './Shell';
import { GuidedCamera, type CaptureResult, type Ghost } from '@/components/photos/GuidedCamera';
import { captureOf, ghostOf } from '@/components/photos/TakePhoto';
import { Thinking } from '@/components/ui/Thinking';
import { SafetyCard } from '@/components/answer/AnswerCard';
import { AnswerScreen } from './AnswerScreen';
import { HomeTop, Today } from '@/components/home/HomeTop';
import { askProduct, type InfoAnswer } from '@/lib/answers/ask';
import { skuOf } from '@/content/catalog';
import { HOME_TOUR, Tour, tourDone } from '@/components/home/Tour';

type Stage = 'input' | 'effect' | 'triggers' | 'rumour' | 'worth' | 'capture' | 'questions' | 'thinking' | 'safety' | 'info';

/** Ask for a photo only when it can change the answer. */
function captureNeeded(c: Classified, card: ProductCard, journey: Journey, week: number): CaptureNeed {
  switch (c.doubtType) {
    case 'shedding_increase':
      // Hair can't be counted from a photo; how much scalp shows at the same spot as day one can be compared.
      return journey.baseline.photos.length ? captureFor('shedding_increase', card) : 'none';
    case 'no_change':
      if (week < card.judgeAtWeek) return 'none'; // too early whatever the photo shows
      return journey.baseline.photos.length ? captureFor('no_change', card) : 'none';
    case 'side_effect':
      return card.category === 'dandruff' ? 'closeup' : 'none';
    case 'product_issue':
      return 'bottle';
    default:
      return 'none';
  }
}

/** `onAnswer` lets a host (the guided story) receive the answer instead of navigating to it. */
export function Home({ onAnswer }: { onAnswer?: (answerId: string) => void } = {}) {
  const router = useRouter();
  const { journey, card, week } = useActiveJourney();
  const persona = journey?.isSample && journey.personaId ? getPersona(journey.personaId) : undefined;
  const [stage, setStage] = useState<Stage>('input');
  const [line, setLine] = useState('Checking…');
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'voice' | 'text' | 'chip'>('text');
  const [audio, setAudio] = useState<Blob | undefined>();
  const [cls, setCls] = useState<Classified | null>(null);
  const [effectKey, setEffectKey] = useState<string | undefined>();
  const [triggers, setTriggers] = useState<string[]>([]);
  const [rumourKey, setRumourKey] = useState<string | undefined>();
  const [worth, setWorth] = useState<Measurements['worth']>({});
  const [smell, setSmell] = useState<boolean | undefined>();
  const [texture, setTexture] = useState<boolean | undefined>();
  const [safety, setSafety] = useState<'medical' | 'self_harm' | null>(null);
  const [info, setInfo] = useState<InfoAnswer | null>(null);
  const photosOk = useAllowed('photos');
  const asking = useRef(''); // the latest question text, for routes decided after classification
  // First-time tour: once, right after his first setup (or "Show me around" → /?tour=1). Automated
  // browsers skip it unless asked, like the opening animation.
  const [touring, setTouring] = useState(false);
  useEffect(() => {
    if (onAnswer || !journey) return;
    const forced = new URLSearchParams(window.location.search).get('tour') === '1';
    if (journey.isSample && !forced) return;
    let firstSetup = false;
    try { firstSetup = sessionStorage.getItem(JUST_ADDED) === journey.id; } catch {}
    if (forced) window.history.replaceState(null, '', '/');
    if (!forced && (tourDone() || !firstSetup || navigator.webdriver)) return;
    db().journeys.filter((j) => !j.isSample).count().then((n) => {
      if (!forced && n > 1) return; // adding a second treatment: he's seen it
      setTimeout(() => setTouring(true), 700);
    });
  }, [journey, onAnswer]);
  // "Show me around" from the menu while already on Home.
  useEffect(() => {
    if (onAnswer) return;
    const start = () => setTimeout(() => setTouring(true), 350);
    window.addEventListener('tp-tour', start);
    return () => window.removeEventListener('tp-tour', start);
  }, [onAnswer]);
  // Offline, the answer page can't be fetched from the server, so the answer opens right here (QA-09).
  const [inlineAnswer, setInlineAnswer] = useState<string | null>(null);
  const capture = useRef<{ photo?: PhotoRef; blob?: Blob; label?: Promise<Awaited<ReturnType<typeof analyzeLabel>>> }>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resolving = useRef(false);
  // "I'll check in with you at week N": the last answer's promise, kept here when that week comes.
  const checkIn = useLiveQuery(async () => {
    if (!journey) return null;
    const last = (await db().answers.where('journeyId').equals(journey.id).sortBy('createdAt')).pop();
    return last?.nextStep.checkAtWeek ? { at: last.nextStep.checkAtWeek, week: last.week } : null;
  }, [journey?.id]);

  // Next.js keeps this page's state (hidden) while you're on another screen and re-runs effects
  // when it is shown again. Coming back should always show a fresh "How's it going?".
  const personaText = persona?.doubt.text;
  useLayoutEffect(() => {
    // resolving stays true until he starts a new question, so a finished answer never re-runs here.
    capture.current = {};
    setStage('input');
    setCls(null);
    setEffectKey(undefined);
    setTriggers([]);
    setRumourKey(undefined);
    setWorth({});
    setSmell(undefined);
    setTexture(undefined);
    setSafety(null);
    setInfo(null);
    setInlineAnswer(null);
    setAudio(undefined);
    setText(personaText ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Examples open with their question already chosen — one tap from the answer.
  const prefilled = useRef<string | null>(null);
  useEffect(() => {
    if (persona && prefilled.current !== persona.id) {
      prefilled.current = persona.id;
      setText(persona.doubt.text);
      setStage('input');
    }
  }, [persona]);

  const go = useCallback(
    (c: Classified) => {
      if (!journey || !card) return;
      resolving.current = false;
      const need = photosOk ? captureNeeded(c, card, journey, week) : 'none'; // photos off: he chose that
      const next = { ...c, needsCapture: need };
      setCls(next);
      if (c.redFlag) {
        setSafety(c.redFlag);
        setStage('safety');
        recordInsight({ kind: 'doubt', week, doubtType: 'other' });
        return;
      }
      // How-to question: answered from the product's guide, never by the decision rules.
      if (c.doubtType === 'question') {
        setInfo(null);
        setStage('info');
        askProduct(asking.current, card, skuOf(journey)?.name ?? card.name).then(setInfo);
        recordInsight({ kind: 'doubt', week, doubtType: 'question' });
        return;
      }
      if (c.doubtType === 'side_effect') {
        if (c.symptomKeys.length === 1) { setEffectKey(c.symptomKeys[0]); setStage('triggers'); }
        else setStage('effect');
        return;
      }
      if (c.doubtType === 'rumour' && !c.rumourKey) return setStage('rumour');
      if (c.doubtType === 'rumour') setRumourKey(c.rumourKey);
      if (c.doubtType === 'worth_it') return setStage('worth');
      if (need !== 'none') return setStage('capture');
      setLine('Checking…');
      setStage('thinking');
    },
    [card, journey, week, photosOk],
  );

  const fromChip = useCallback(
    (type: DoubtType, chipText: string) => {
      if (!card) return;
      setText(chipText);
      setMode('chip');
      go({ doubtType: type, redFlag: null, symptomKeys: [], moneyMentioned: type === 'worth_it', needsCapture: captureFor(type, card), source: 'fallback' });
    },
    [card, go],
  );

  // Deep link from elsewhere in the app, e.g. Refill → "Not sure" opens /?ask=worth_it
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || !card) return;
    const ask = new URLSearchParams(window.location.search).get('ask');
    const c = CHIP_TYPES.find((x) => x.type === ask);
    if (c) { asked.current = true; window.history.replaceState(null, '', '/'); fromChip(c.type, c.text); }
  }, [card, fromChip]);

  const openAnswer = useCallback((id: string) => {
    if (onAnswer) { onAnswer(id); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setInlineAnswer(id); return; }
    router.push(`/answer/${id}`);
  }, [router, onAnswer]);

  const submit = async (t: string, m: 'voice' | 'text') => {
    if (!card || !journey) return;
    resolving.current = true; // nothing resolves until classification hands over to go()
    asking.current = t;
    setText(t);
    setMode(m);
    setLine('Checking…');
    setStage('thinking');
    if (persona && t === persona.doubt.text) {
      // Example: the answer is prepared — no network, no AI.
      await new Promise((r) => setTimeout(r, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 900));
      openAnswer(sampleAnswerId(persona.id, persona.doubt.id));
      return;
    }
    go(await classify(t, card));
  };

  useEffect(() => {
    if (stage !== 'thinking' || !cls || !journey || !card || resolving.current) return;
    if (persona && text === persona.doubt.text) return;
    resolving.current = true;
    (async () => {
      const m: Measurements = {};
      const ph = capture.current.photo;
      const blob = capture.current.blob;
      try {
        if (cls.needsCapture === 'aligned_photo' && blob && ph) {
          setLine('Comparing your photos…');
          const first = journey.baseline.photos.find((p) => p.view === ph.view);
          if (first) {
            const r = await analyzeCompare(first, ph, blob);
            m.comparison = { ...r, photo: { ...ph, analysis: { visibleScalpRatio: r.nowRatio, notes: r.notes ?? '', confidence: r.confidence } }, dayOne: first };
          }
        } else if (cls.needsCapture === 'closeup' && blob && ph) {
          setLine('Looking at your photo…');
          const r = await analyzeCloseup(blob);
          if (r) m.closeup = { ...r, photo: ph };
        }
        if (cls.doubtType === 'product_issue') {
          setLine('Reading the label…');
          const label = capture.current.label ? await capture.current.label : null;
          m.product = {
            batch: label?.batch ?? journey.batch,
            expiry: label?.expiry ?? journey.expiry,
            colour: label?.liquidColour ?? 'unknown',
            smellChanged: smell,
            textureChanged: texture,
            confidence: label?.confidence ?? 'low',
            photo: ph,
          };
          if (label?.batch && !journey.batch) await db().journeys.update(journey.id, { batch: label.batch, expiry: label.expiry ?? journey.expiry });
        }
        if (cls.doubtType === 'worth_it') m.worth = worth;
        setLine('Checking…');
        const answer = await resolveDoubt({
          journey,
          card,
          week,
          text,
          mode,
          classified: { ...cls, rumourKey: rumourKey ?? cls.rumourKey },
          sideEffect: cls.doubtType === 'side_effect' ? { effectKey, doctorTriggers: triggers } : undefined,
          rumourKey,
          m,
          audioBlobId: audio ? await putBlob(audio) : undefined,
        });
        if (answer.safety) { setSafety(answer.safety); setStage('safety'); return; }
        openAnswer(answer.id);
      } catch (e) {
        console.warn('answer failed', e);
        resolving.current = false;
        setStage('input');
      }
    })();
  }, [stage, cls, journey, card, week, text, mode, effectKey, triggers, rumourKey, worth, smell, texture, audio, openAnswer, persona]);

  if (!journey || !card) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  const dueCheckIn = checkIn && checkIn.week < checkIn.at && week >= checkIn.at ? checkIn : null;
  if (stage === 'safety' && safety) return <div className="mx-auto w-full max-w-[640px] pt-6"><SafetyCard kind={safety} /></div>;
  if (inlineAnswer)
    return <AnswerScreen id={inlineAnswer} onHome={() => { resolving.current = false; setInlineAnswer(null); setStage('input'); setCls(null); setText(''); }} />;

  const view = (): React.ReactNode => {
    if (stage === 'thinking') return <Thinking line={line} />;

    const toThinking = () => { setLine('Checking…'); setStage('thinking'); };

    if (stage === 'info')
      return (
        <div className="flex flex-col" data-testid="info-answer">
          <p className="eyebrow mb-2">From your product’s guide</p>
          <p className="mb-4 rounded-[14px] bg-wash px-4 py-3 text-[15px]"><span className="font-bold">You asked: </span>“{text}”</p>
          {!info ? <Thinking line="Checking your product’s guide…" /> : info.covered ? (
            <>
              <p className="font-display text-[22px] font-bold leading-8 md:text-[24px]" data-testid="info-text">{info.answer}</p>
              {info.basedOn && <p className="mt-3 text-[13px] text-ink-soft">Based on: {info.basedOn}</p>}
              <p className="mt-4 rounded-[12px] border border-line px-3 py-2 text-[13px] text-ink-soft">Follow the directions on your pack. This is general guidance, not medical advice — a doctor can answer anything specific to you.</p>
            </>
          ) : (
            <div data-testid="info-not-covered">
              <p className="font-display text-[22px] font-bold leading-8">That isn’t in your product’s guide, so I won’t guess.</p>
              <p className="mt-2 text-ink-soft">A doctor can answer it properly — Man Matters has verified doctors, and I’ll write your notes.</p>
              <div className="mt-5"><InkButton tone="doctor" href={journey.isSample ? '/' : `/doctor-summary/${journey.id}`} testId="info-doctor">Ask a Man Matters doctor</InkButton></div>
            </div>
          )}
          <button type="button" onClick={() => { setStage('input'); setInfo(null); setText(''); }} className="mt-6 min-h-11 self-start font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[6px]" data-testid="info-ask-again">Ask something else</button>
        </div>
      );

    if (stage === 'effect')
      return (
        <Step title="Which one is it?">
          {card.commonEffects.map((e) => (
            <RuledOption key={e.key} onClick={() => { setEffectKey(e.key); setStage('triggers'); }} testId={`effect-${e.key}`}>{e.label}</RuledOption>
          ))}
          <RuledOption onClick={() => { setEffectKey(undefined); setStage(cls?.needsCapture === 'closeup' ? 'capture' : 'thinking'); }}>Something else</RuledOption>
        </Step>
      );

    if (stage === 'triggers') {
      const eff = card.commonEffects.find((e) => e.key === effectKey);
      return (
        <Step title="Is any of this happening too?" sub="Tap any that apply.">
          <div className="flex flex-wrap gap-2">
            {(eff?.seeDoctorIf ?? []).map((t) => (
              <TextChip key={t} selected={triggers.includes(t)} onClick={() => setTriggers((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>
                {t}
              </TextChip>
            ))}
          </div>
          <div className="mt-8">
            <InkButton onClick={() => (cls?.needsCapture === 'closeup' ? setStage('capture') : toThinking())} testId="triggers-continue">See answer</InkButton>
          </div>
        </Step>
      );
    }

    if (stage === 'rumour')
      return (
        <Step title="What did you read?">
          {card.rumours.map((r) => (
            <RuledOption key={r.key} onClick={() => { setRumourKey(r.key); setCls((c) => c && { ...c, doubtType: 'rumour', rumourKey: r.key }); toThinking(); }} testId={`rumour-${r.key}`}>
              “{r.claim}”
            </RuledOption>
          ))}
          <RuledOption onClick={() => { setCls((c) => c && { ...c, doubtType: 'other' }); toThinking(); }}>Something else</RuledOption>
        </Step>
      );

    if (stage === 'worth') {
      const pick = (improved: boolean | undefined) => { setWorth((w) => ({ ...w, improved })); toThinking(); };
      return (
        <Step title="Compared with when you started?" sub="Your own sense is enough.">
          <RuledOption onClick={() => pick(true)} testId="worth-better">Better</RuledOption>
          <RuledOption onClick={() => pick(false)} testId="worth-same">About the same</RuledOption>
          <RuledOption onClick={() => pick(undefined)} testId="worth-unsure">Not sure</RuledOption>
          {card.category === 'energy' && (
            <button
              type="button"
              onClick={async () => {
                const base = journey.baseline.healthSnapshot ?? { avgSteps: 4200, sleepHours: 5.9, workoutsPer2Weeks: 1 };
                if (!journey.baseline.healthSnapshot) await db().journeys.update(journey.id, { baseline: { ...journey.baseline, healthSnapshot: base } });
                const health = { avgSteps: Math.round(base.avgSteps * 1.22), sleepHours: +(base.sleepHours + 0.5).toFixed(1), workoutsPer2Weeks: base.workoutsPer2Weeks + 2 };
                setWorth((w) => ({ ...w, health }));
              }}
              className="mt-4 min-h-11 text-left text-[15px] font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[5px]"
            >
              {worth?.health ? `Added: ≈ ${worth.health.avgSteps.toLocaleString('en-IN')} steps a day (demo data)` : 'Add your step count (demo data)'}
            </button>
          )}
        </Step>
      );
    }

    if (stage === 'capture' && cls)
      return (
        <CaptureStep
          need={cls.needsCapture}
          journey={journey}
          card={card}
          onDone={(r) => {
            capture.current = r;
            if (cls.doubtType === 'product_issue') setStage('questions');
            else toThinking();
          }}
        />
      );

    if (stage === 'questions')
      return (
        <Step title="Has anything else changed?">
          <YesNo label="The smell?" value={smell} onChange={setSmell} testId="q-smell" />
          <YesNo label="The texture — thicker, gritty or separated?" value={texture} onChange={setTexture} testId="q-texture" />
          <div className="mt-8"><InkButton onClick={toThinking} disabled={smell === undefined || texture === undefined} testId="questions-continue">See answer</InkButton></div>
        </Step>
      );

    return (
      <div className="flex flex-col" data-testid="home">
        {dueCheckIn && (
          <p className="mb-6 rounded-[14px] bg-[#ffefcc] px-4 py-3 text-[16px] font-semibold text-on-color" data-testid="check-in">
            It’s week {week}, time for the check-in I promised at week {dueCheckIn.week}. Has anything changed?
          </p>
        )}
        <p className="eyebrow mb-2">{onAnswer ? 'Ask' : 'Before you quit or switch, ask'}</p>
        <h2 className="text-display">{onAnswer ? 'How’s it going?' : 'What’s worrying you?'}</h2>
        {!onAnswer && <p className="mb-6 mt-2 text-[15px] leading-6 text-ink-soft">I’ll tell you if it’s normal for week {week} — checked against your own first day.</p>}
        {onAnswer && <div className="mb-6" />}
        <TalkBox
          text={text}
          onText={setText}
          onVoice={(r) => setAudio(r.audio)}
          submitLabel="See answer"
          onSubmit={submit}
          placeholder="Or type here…"
          inputRef={inputRef}
          testId="ask"
        >
          <div className="flex flex-wrap gap-2.5" data-testid="home-chips">
            {homeChips(card).map((c) => (
              <TextChip
                key={c.label}
                testId={`chip-${c.type}`}
                onClick={() => {
                  if (c.type === 'something_else') { setText(''); inputRef.current?.focus(); return; }
                  fromChip(c.type, c.text);
                }}
              >
                {c.label}
              </TextChip>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-soft" data-testid="more-chips">
            <span>Also:</span>
            {moreChips().map((c) => (
              <button key={c.type} type="button" onClick={() => fromChip(c.type as DoubtType, c.text)} className="min-h-10 font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-marigold" data-testid={`chip-${c.type}`}>
                {c.label}
              </button>
            ))}
          </p>
        </TalkBox>
      </div>
    );
  };

  const shell = (
    <TreatmentShell journey={journey} card={card} week={week} compact={!onAnswer}>
      <Sheet sticker className="p-6 md:p-9" key={stage}>
        <div className="tp-fade">{view()}</div>
      </Sheet>
    </TreatmentShell>
  );
  if (onAnswer) return shell;
  return (
    <div className="flex flex-1 flex-col">
      {touring && <Tour steps={HOME_TOUR} onClose={() => setTouring(false)} />}
      <HomeTop journey={journey} card={card} week={week} />
      {shell}
      <Today journey={journey} card={card} week={week} />
    </div>
  );
}

const CAPTURE_COPY: Record<string, { title: string; line: string; guide: string }> = {
  aligned_photo: { title: 'Take a photo from the same angle.', line: 'One like your starting photo — same spot, same angle — so I can compare them fairly.', guide: 'Line up with your starting photo.' },
  bottle: { title: 'Take a photo of the bottle.', line: 'I’ll read the batch and expiry on the label.', guide: 'Label facing the camera.' },
  closeup: { title: 'Take a close-up of your scalp.', line: 'It helps me see flakes and redness.', guide: 'Good light, about a hand’s width away.' },
};

function CaptureStep({ need, journey, card, onDone }: { need: CaptureNeed; journey: Journey; card: ProductCard; onDone: (r: { photo?: PhotoRef; blob?: Blob; label?: Promise<Awaited<ReturnType<typeof analyzeLabel>>> }) => void }) {
  const [camera, setCamera] = useState(false);
  const [ghost, setGhost] = useState<Ghost | undefined>();
  const first = need === 'aligned_photo' ? journey.baseline.photos.find((p) => p.blobId) ?? journey.baseline.photos[0] : undefined;
  useEffect(() => { void ghostOf(first).then(setGhost); }, [first]);

  const kind = need === 'bottle' ? 'bottle' : need === 'closeup' ? 'closeup' : card.captureType.includes('beard') ? 'beard' : 'scalp';
  const copy = CAPTURE_COPY[need] ?? CAPTURE_COPY.closeup;
  const finish = async (r: CaptureResult | null) => {
    if (!r) return onDone({});
    const blobId = await putBlob(r.blob);
    const photo: PhotoRef = {
      id: uid('p_'),
      journeyId: journey.id,
      blobId,
      view: kind === 'scalp' || kind === 'beard' ? first?.view ?? card.photoViews[0] : kind,
      takenAt: new Date().toISOString(),
      week: weekOf(journey.startDate, appNow()),
      capture: captureOf(r),
    };
    onDone({ photo, blob: r.blob, label: kind === 'bottle' ? analyzeLabel(r.blob) : undefined });
  };

  return (
    <Step title={copy.title} sub={copy.line} testId="capture-intro">
      <InkButton onClick={() => setCamera(true)} testId="take-photo">Take photo</InkButton>
      <button type="button" onClick={() => finish(null)} className="mt-2 min-h-11 self-center font-semibold text-ink-soft underline underline-offset-[6px] hover:text-ink" data-testid="skip-capture">
        Skip
      </button>
      {camera && (
        <GuidedCamera kind={kind} view={kind === 'scalp' || kind === 'beard' ? first?.view : kind} title={kind === 'scalp' || kind === 'beard' ? undefined : copy.guide} ghost={kind === 'scalp' || kind === 'beard' ? ghost : undefined} onCapture={finish} onSkip={() => finish(null)} onClose={() => setCamera(false)} skipTestId="skip-camera" />
      )}
    </Step>
  );
}

function Step({ title, sub, children, testId = 'ask-step' }: { title: string; sub?: string; children: React.ReactNode; testId?: string }) {
  return (
    <div className="flex flex-col" data-testid={testId}>
      <h2 className="text-h1">{title}</h2>
      {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
      <div className="mt-6 flex flex-col">{children}</div>
    </div>
  );
}

function YesNo({ label, value, onChange, testId }: { label: string; value?: boolean; onChange: (v: boolean) => void; testId: string }) {
  return (
    <div className="border-b-2 border-line py-4" data-testid={testId}>
      <p className="mb-3 text-[18px] font-bold leading-[26px]">{label}</p>
      <div className="flex gap-2">
        <TextChip selected={value === false} onClick={() => onChange(false)} testId={`${testId}-no`}>No</TextChip>
        <TextChip selected={value === true} onClick={() => onChange(true)} testId={`${testId}-yes`}>Yes</TextChip>
      </div>
    </div>
  );
}
