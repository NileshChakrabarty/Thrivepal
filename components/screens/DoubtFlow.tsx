'use client';
// Doubt flow — PRD §7.4. Tell me → (clarify) → one capture or none → thinking → Answer Card.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReducedMotion } from 'motion/react';
import { getPersona } from '@/content/personas';
import { startSample, useActiveJourney } from '@/lib/journey';
import { CHIP_TYPES, classify, resolveDoubt, type Classified, type Measurements } from '@/lib/doubt';
import { captureFor } from '@/lib/classify';
import { analyzeCloseup, analyzeCompare, analyzeLabel, analyzeShed } from '@/lib/analyze';
import { db, getBlobUrl, putBlob, uid } from '@/lib/db';
import { useSettings } from '@/lib/settings';
import { recordInsight } from '@/lib/journey';
import type { DoubtType, Journey, PhotoRef, ProductCard } from '@/lib/types';
import { InkLine } from '@/components/primitives/InkLine';
import { InkButton, MonoLabel, RuledOption, TextChip } from '@/components/primitives/base';
import { Waveform } from '@/components/primitives/media';
import { GuidedCamera, type CaptureResult } from '@/components/GuidedCamera';
import { Thinking } from '@/components/Thinking';
import { SafetyCard } from '@/components/AnswerCard';
import { seededWaveform } from '@/lib/wave';

export function DoubtFlow() {
  const [params, setParams] = useState<{ sample: string | null; chip: string | null; voice: boolean } | null>(null);
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setParams({ sample: sp.get('sample'), chip: sp.get('chip'), voice: sp.get('voice') === '1' });
  }, []);
  if (!params) return <div className="flex-1" />;
  if (params.sample && getPersona(params.sample)) return <SamplePlayback personaId={params.sample} />;
  return <LiveDoubt initialChip={params.chip} autoVoice={params.voice} />;
}

// ───────────────────────── Sample playback (precomputed, no network AI) ─────────────────────────
function SamplePlayback({ personaId }: { personaId: string }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const persona = getPersona(personaId)!;
  const { voiceReplies } = useSettings();
  const [typed, setTyped] = useState('');
  const [line, setLine] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const ready = startSample(personaId);
    const text = persona.doubt.text;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 120) : ms));
    (async () => {
      if (voiceReplies && persona.doubt.audioSrc) new Audio(persona.doubt.audioSrc).play().catch(() => {});
      for (let i = 1; i <= text.length; i++) {
        setTyped(text.slice(0, i));
        await sleep(i === text.length ? 380 : 24);
      }
      const card = persona.productId;
      const lines = [
        `Opening ${persona.name}’s day one…`,
        `Checking week ${persona.week}…`,
        persona.doubt.doubtType === 'shedding_increase' ? 'Comparing the hair counts…' : persona.doubt.doubtType === 'no_change' ? 'Comparing the photos…' : persona.doubt.doubtType === 'product_issue' ? 'Reading the label…' : 'Looking at what changed since day one…',
      ];
      void card;
      for (const l of lines) {
        setLine(l);
        await sleep(620);
      }
      const answer = await ready;
      router.replace(`/answer/${answer.id}`);
    })();
  }, [personaId, persona, reduce, router, voiceReplies]);

  if (line) return <Thinking line={line} />;
  return (
    <div className="flex flex-1 flex-col gap-8 pt-6" data-testid="sample-playback">
      <div>
        <MonoLabel as="p" className="mb-2">{persona.name}, {persona.age} · {persona.label}</MonoLabel>
        <h1 className="text-h1">What’s on your mind?</h1>
      </div>
      <div className="flex items-center gap-4" aria-hidden="true">
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-[1.5px] border-kohl bg-kohl">
          <span className="block size-3.5 rounded-[3px] bg-sheet" />
        </span>
        <Waveform ticks={seededWaveform(persona.id.length * 31, 40)} className="min-w-0 flex-1" progress={typed.length / persona.doubt.text.length} />
      </div>
      <p className="min-h-[56px] border-b border-rule pb-2 font-serif text-[22px] italic leading-[28px] text-ink" aria-live="polite">
        {typed ? <>“{typed}<span className="not-italic text-ink-soft">{typed.length < persona.doubt.text.length ? '|' : '”'}</span></> : null}
      </p>
      <p className="label-mono text-ink-soft">sample journey · no AI calls</p>
    </div>
  );
}

// ───────────────────────── Live doubt flow ─────────────────────────
type Stage = 'input' | 'effect' | 'triggers' | 'rumour' | 'worth' | 'capture' | 'questions' | 'thinking' | 'safety';

function LiveDoubt({ initialChip, autoVoice }: { initialChip: string | null; autoVoice: boolean }) {
  const router = useRouter();
  const { journey, card, week, loading } = useActiveJourney();
  const [stage, setStage] = useState<Stage>('input');
  const [line, setLine] = useState('Reading what you said…');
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
  const capture = useRef<{ photo?: PhotoRef; blob?: Blob; label?: Promise<Awaited<ReturnType<typeof analyzeLabel>>> }>({});
  const chipDone = useRef(false);

  const go = useCallback(
    (c: Classified) => {
      setCls(c);
      if (c.redFlag) {
        setSafety(c.redFlag);
        setStage('safety');
        recordInsight({ kind: 'doubt', week, doubtType: 'other' });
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
      if (c.needsCapture !== 'none') return setStage('capture');
      setStage('thinking');
    },
    [week],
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

  useEffect(() => {
    if (!initialChip || chipDone.current || !card) return;
    const c = CHIP_TYPES.find((x) => x.type === initialChip);
    if (c) { chipDone.current = true; fromChip(c.type, c.text); }
  }, [initialChip, card, fromChip]);

  const submit = async (t: string, m: 'voice' | 'text') => {
    if (!card) return;
    setText(t);
    setMode(m);
    setLine('Reading what you said…');
    setStage('thinking');
    const c = await classify(t, card);
    if (c.needsCapture === 'none' && !['side_effect', 'rumour', 'worth_it'].includes(c.doubtType) && !c.redFlag) {
      setCls(c);
      return; // thinking effect below resolves
    }
    go(c);
  };

  // Resolve when we land in 'thinking' with a classification.
  const resolving = useRef(false);
  useEffect(() => {
    if (stage !== 'thinking' || !cls || !journey || !card || resolving.current) return;
    resolving.current = true;
    (async () => {
      const m: Measurements = {};
      const ph = capture.current.photo;
      const blob = capture.current.blob;
      try {
        setLine('Looking at your day one…');
        if (cls.needsCapture === 'drain' && blob && ph) {
          setLine('Counting the hairs in your photo…');
          const r = await analyzeShed(blob);
          if (r) m.shed = { ...r, photo: ph };
        } else if (cls.needsCapture === 'aligned_photo' && blob && ph) {
          setLine('Comparing the photos…');
          const dayOne = journey.baseline.photos.find((p) => p.view === ph.view);
          if (dayOne) {
            const r = await analyzeCompare(dayOne, ph, blob);
            m.comparison = { ...r, photo: { ...ph, analysis: { visibleScalpRatio: r.nowRatio, notes: r.notes ?? '', confidence: r.confidence } }, dayOne };
          }
        } else if (cls.needsCapture === 'closeup' && blob && ph) {
          setLine('Looking closely at the photo…');
          const r = await analyzeCloseup(blob);
          if (r) m.closeup = { ...r, photo: ph };
        }
        if (cls.doubtType === 'product_issue') {
          setLine('Reading the label…');
          const label = capture.current.label ? await capture.current.label : null;
          const colour = label?.liquidColour ?? 'unknown';
          m.product = {
            batch: label?.batch ?? journey.batch,
            expiry: label?.expiry ?? journey.expiry,
            colour,
            smellChanged: smell,
            textureChanged: texture,
            confidence: label?.confidence ?? 'low',
            photo: ph,
          };
          if (label?.batch && !journey.batch) await db().journeys.update(journey.id, { batch: label.batch, expiry: label.expiry ?? journey.expiry });
        }
        if (cls.doubtType === 'worth_it') m.worth = worth;
        setLine(`Checking week ${week}…`);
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
        router.push(`/answer/${answer.id}`);
      } catch (e) {
        console.warn('doubt resolution failed', e);
        resolving.current = false;
        setStage('input');
      }
    })();
  }, [stage, cls, journey, card, week, text, mode, effectKey, triggers, rumourKey, worth, smell, texture, audio, router]);

  if (loading) return <div className="flex-1" />;
  if (!journey || !card) return <NoJourney />;
  if (stage === 'safety' && safety) return <div className="pt-4"><SafetyCard kind={safety} /></div>;
  if (stage === 'thinking') return <Thinking line={line} />;

  if (stage === 'effect')
    return (
      <Step title="Which feels closest?" sub="One tap is enough.">
        {card.commonEffects.map((e) => (
          <RuledOption key={e.key} onClick={() => { setEffectKey(e.key); setStage('triggers'); }} testId={`effect-${e.key}`}>{e.label}</RuledOption>
        ))}
        <RuledOption onClick={() => { setEffectKey(undefined); setStage('capture'); }}>Something else</RuledOption>
      </Step>
    );

  if (stage === 'triggers') {
    const eff = card.commonEffects.find((e) => e.key === effectKey);
    return (
      <Step title="Is any of this happening?" sub={eff ? `About ${eff.label.toLowerCase()}.` : undefined}>
        <div className="flex flex-wrap gap-2">
          {(eff?.seeDoctorIf ?? []).map((t) => (
            <TextChip key={t} selected={triggers.includes(t)} onClick={() => setTriggers((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>
              {t}
            </TextChip>
          ))}
        </div>
        <div className="mt-6">
          <InkButton onClick={() => setStage('capture')} testId="triggers-continue">{triggers.length ? 'Continue' : 'None of these'}</InkButton>
        </div>
      </Step>
    );
  }

  if (stage === 'rumour')
    return (
      <Step title="Which one did you read?" sub="Ask before you switch.">
        {card.rumours.map((r) => (
          <RuledOption key={r.key} onClick={() => { setRumourKey(r.key); setCls((c) => c && { ...c, doubtType: 'rumour', rumourKey: r.key }); setStage('thinking'); }} testId={`rumour-${r.key}`}>
            “{r.claim}”
          </RuledOption>
        ))}
        <RuledOption onClick={() => { setCls((c) => c && { ...c, doubtType: 'other' }); setStage('thinking'); }}>Something else</RuledOption>
      </Step>
    );

  if (stage === 'worth') {
    const isEnergy = card.category === 'energy';
    return (
      <Step title="Compared with your day one, how does it feel?" sub="Your own sense counts. There’s no wrong answer.">
        <RuledOption onClick={() => setWorth((w) => ({ ...w, improved: true }))} selected={worth?.improved === true} testId="worth-better">Better than day one</RuledOption>
        <RuledOption onClick={() => setWorth((w) => ({ ...w, improved: false }))} selected={worth?.improved === false} testId="worth-same">About the same</RuledOption>
        <RuledOption onClick={() => setWorth((w) => ({ ...w, improved: undefined }))} selected={worth?.improved === undefined}>Not sure</RuledOption>
        {isEnergy && (
          <button
            type="button"
            onClick={async () => {
              const baseline = journey.baseline.healthSnapshot ?? { avgSteps: 4200, sleepHours: 5.9, workoutsPer2Weeks: 1 };
              if (!journey.baseline.healthSnapshot) await db().journeys.update(journey.id, { baseline: { ...journey.baseline, healthSnapshot: baseline } });
              const health = { avgSteps: Math.round(baseline.avgSteps * 1.22), sleepHours: +(baseline.sleepHours + 0.5).toFixed(1), workoutsPer2Weeks: baseline.workoutsPer2Weeks + 2 };
              setWorth((w) => ({ ...w, health, improved: w?.improved ?? true }));
            }}
            className="mt-4 min-h-11 text-left text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]"
          >
            {worth?.health ? `Connected · steps ≈ ${worth.health.avgSteps.toLocaleString('en-IN')}/day (demo data)` : 'Connect health data (demo)'}
          </button>
        )}
        <div className="mt-6"><InkButton onClick={() => setStage('thinking')} testId="worth-continue">Show me</InkButton></div>
      </Step>
    );
  }

  if (stage === 'capture' && cls) return <CaptureStep cls={cls} journey={journey} card={card} onDone={(r) => {
    capture.current = r;
    if (cls.doubtType === 'product_issue') setStage('questions');
    else setStage('thinking');
  }} />;

  if (stage === 'questions')
    return (
      <Step title="Two quick questions about the bottle.">
        <YesNo label="Has the smell changed?" value={smell} onChange={setSmell} testId="q-smell" />
        <YesNo label="Has the texture changed — thicker, gritty, separated?" value={texture} onChange={setTexture} testId="q-texture" />
        <div className="mt-6"><InkButton onClick={() => setStage('thinking')} disabled={smell === undefined || texture === undefined} testId="questions-continue">Check it</InkButton></div>
      </Step>
    );

  // Screen A — Tell me
  return (
    <div className="flex flex-1 flex-col gap-7 pt-4" data-testid="doubt-input">
      <div>
        <MonoLabel as="p" className="mb-2">Week {week}<span className="discreet-hide"> · {card.shortName}</span></MonoLabel>
        <h1 className="text-h1">What’s on your mind?</h1>
      </div>
      <InkLine
        autoStart={autoVoice}
        onResult={(r) => setAudio(r.audio)}
        onSubmit={submit}
        submitLabel="Ask →"
        placeholder="Say it, or type it — e.g. “hair fall badh gaya hai”"
        testId="doubt-ink"
      />
      <div>
        <MonoLabel as="p" className="mb-3">Or one tap</MonoLabel>
        <div className="flex flex-wrap gap-2" data-testid="doubt-chips">
          {CHIP_TYPES.filter((c) => card.category === 'hair' || card.category === 'beard' || c.type !== 'shedding_increase').map((c) => (
            <TextChip key={c.type} onClick={() => fromChip(c.type, c.text)} testId={`chip-${c.type}`}>{c.label}</TextChip>
          ))}
        </div>
      </div>
    </div>
  );
}

function CaptureStep({ cls, journey, card, onDone }: { cls: Classified; journey: Journey; card: ProductCard; onDone: (r: { photo?: PhotoRef; blob?: Blob; label?: Promise<Awaited<ReturnType<typeof analyzeLabel>>> }) => void }) {
  const [ghost, setGhost] = useState<{ url: string; landmarks?: number[] } | undefined>();
  const need = cls.needsCapture === 'none' && cls.doubtType === 'side_effect' ? 'closeup' : cls.needsCapture;
  const dayOne = need === 'aligned_photo' ? journey.baseline.photos.find((p) => p.blobId) ?? journey.baseline.photos[0] : undefined;
  useEffect(() => {
    if (dayOne?.blobId) getBlobUrl(dayOne.blobId).then((url) => url && setGhost({ url, landmarks: dayOne.capture.landmarks }));
  }, [dayOne?.blobId, dayOne?.capture.landmarks]);

  const kind = need === 'drain' ? 'drain' : need === 'bottle' ? 'bottle' : need === 'closeup' ? 'closeup' : card.captureType.includes('beard') ? 'beard' : 'scalp';
  const copy: Record<string, { title: string; hint: string }> = {
    drain: { title: 'Hairs on a plain surface, phone straight above.', hint: 'A tissue or a tile works. I’ll count, roughly.' },
    bottle: { title: 'Show me the bottle and its label.', hint: 'Batch and expiry are usually printed on the side.' },
    closeup: { title: 'A close-up of the spot that bothers you.', hint: 'Good light, about a hand’s width away.' },
    scalp: { title: 'Same spot, same light. I’ll remember the angle.', hint: dayOne ? 'Line up with your day-one photo.' : 'No day-one photo for this view yet, so this will be your first.' },
    beard: { title: 'Same spot, same light. I’ll remember the angle.', hint: 'Line up with your day-one photo.' },
  };
  const finish = async (r: CaptureResult | null) => {
    if (!r) return onDone({});
    const blobId = await putBlob(r.blob);
    const photo: PhotoRef = {
      id: uid('p_'),
      journeyId: journey.id,
      blobId,
      view: kind === 'scalp' || kind === 'beard' ? dayOne?.view ?? card.photoViews[0] : kind,
      takenAt: new Date().toISOString(),
      week: 0,
      capture: { brightness: r.brightness, sharpness: r.sharpness, alignmentScore: r.alignmentScore, landmarks: r.landmarks },
    };
    const { appNow } = await import('@/lib/settings');
    const { weekOf } = await import('@/lib/time');
    photo.week = weekOf(journey.startDate, appNow());
    onDone({ photo, blob: r.blob, label: kind === 'bottle' ? analyzeLabel(r.blob) : undefined });
  };
  if (need === 'aligned_photo' && !dayOne) {
    // No baseline photo to compare with → nothing to align. Answer from his words.
    return (
      <Step title="There’s no day-one photo to compare with." sub="That’s fine — I’ll answer from what you said and where you are on the timeline.">
        <InkButton onClick={() => onDone({})} testId="no-baseline-continue">Continue</InkButton>
      </Step>
    );
  }
  return (
    <div className="pt-4">
      <GuidedCamera kind={kind} view={dayOne?.view} title={copy[kind].title} hint={copy[kind].hint} ghost={ghost} onCapture={finish} onSkip={() => finish(null)} allowFile={kind !== 'scalp' && kind !== 'beard'} />
    </div>
  );
}

function Step({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col pt-6" data-testid="doubt-step">
      <h1 className="text-h1">{title}</h1>
      {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
      <div className="mt-6 flex flex-col">{children}</div>
    </div>
  );
}

function YesNo({ label, value, onChange, testId }: { label: string; value?: boolean; onChange: (v: boolean) => void; testId: string }) {
  return (
    <div className="border-b border-rule py-4" data-testid={testId}>
      <p className="mb-3 font-serif text-[20px] leading-[26px]">{label}</p>
      <div className="flex gap-2">
        <TextChip selected={value === false} onClick={() => onChange(false)} testId={`${testId}-no`}>No</TextChip>
        <TextChip selected={value === true} onClick={() => onChange(true)} testId={`${testId}-yes`}>Yes</TextChip>
      </div>
    </div>
  );
}

function NoJourney() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-6 pt-6">
      <h1 className="text-h1">First, your day one.</h1>
      <p className="text-ink-soft">I can only compare against a starting point. It takes about 90 seconds — or try a sample journey to see how it works.</p>
      <InkButton href="/start">Start my day one</InkButton>
      <InkButton href="/" variant="quiet">Try a sample journey</InkButton>
    </div>
  );
}
