'use client';
// First visit (or "Add a treatment"): product → when you started → what's bothering you → (hair/scalp) one photo → Home.
// Step 3 quietly becomes the starting point he is compared against later.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { skuForGuide, type Sku } from '@/content/catalog';
import { JUST_ADDED, useMyJourneys } from '@/lib/journey';
import { ProductPicker } from '@/components/ProductPicker';
import { findProduct } from '@/content/products';
import { db, putBlob, uid } from '@/lib/db';
import { callAI } from '@/lib/ai/client';
import { BaselineSchema } from '@/lib/ai/schemas';
import { detectRedFlag, extractBaselineFallback } from '@/lib/classify';
import { analyzeLabel } from '@/lib/analyze';
import { appNow, setSettings } from '@/lib/settings';
import { addDays, toISODate } from '@/lib/time';
import { seededWaveform } from '@/lib/wave';
import { STARTING_CHIPS } from '@/lib/chips';
import type { Journey, PhotoRef, ProductCard } from '@/lib/types';
import { GuidedCamera, type CaptureResult } from '@/components/GuidedCamera';
import { TalkBox, type VoiceResult } from '@/components/primitives/TalkBox';
import { InkButton, RuledOption, TextChip } from '@/components/primitives/base';
import { StepArt } from '@/components/illustrations/brand';
import { SafetyCard } from '@/components/AnswerCard';

type StepId = 'product' | 'scan' | 'start' | 'bother' | 'photo' | 'camera';

const WHEN: { label: string; daysAgo: number | null; testId: string }[] = [
  { label: 'This week', daysAgo: 3, testId: 'start-week' },
  { label: '2–4 weeks ago', daysAgo: 21, testId: 'start-2-4' },
  { label: '1–3 months ago', daysAgo: 60, testId: 'start-1-3m' },
  { label: 'More than 3 months ago', daysAgo: 120, testId: 'start-3m' },
  { label: 'Pick a date', daysAgo: null, testId: 'start-date' },
];

const VIEW_GUIDE: Record<string, string> = {
  hairline: 'Face the camera, hairline in view.',
  left_temple: 'Turn a little right so your left temple shows.',
  crown: 'Top of your head — use a mirror or ask someone.',
  beard_left: 'Left cheek, facing the camera.',
  beard_right: 'Right cheek, facing the camera.',
  chin: 'Chin, straight on.',
};

export function Setup({ adding = false }: { adding?: boolean }) {
  const router = useRouter();
  const mine = useMyJourneys();
  const [step, setStep] = useState<StepId>('product');
  const [productId, setProductId] = useState<string | null>(null);
  const [sku, setSku] = useState<Sku | undefined>();
  const [batch, setBatch] = useState<string | undefined>();
  const [expiry, setExpiry] = useState<string | undefined>();
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [picking, setPicking] = useState(false);
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<VoiceResult | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => setStartDate(toISODate(addDays(appNow(), -3))), []);

  const card: ProductCard | undefined = findProduct(productId);
  const wantsPhoto = !!card && (card.captureType.includes('scalp') || card.captureType.includes('beard'));
  const order: StepId[] = ['product', 'start', 'bother', ...(wantsPhoto ? (['photo'] as StepId[]) : [])];
  const back = () => {
    if (step === 'scan') return setStep('product');
    if (step === 'camera') return setStep('photo');
    const i = order.indexOf(step);
    if (i > 0) setStep(order[i - 1]);
  };

  const onScan = async (r: CaptureResult) => {
    setStep('product');
    setScanNote('Reading the label…');
    const res = await analyzeLabel(r.blob);
    setBatch(res?.batch ?? undefined);
    setExpiry(res?.expiry ?? undefined);
    if (res?.productIdFromList) { setProductId(res.productIdFromList); setSku(skuForGuide(res.productIdFromList)); setScanNote(null); setStep('start'); }
    else setScanNote('I couldn’t read the product. Pick it below.');
  };

  const finish = async (photo?: CaptureResult) => {
    if (!card || saving) return;
    setSaving(true);
    const id = uid('j_');
    const transcript = text.trim();
    const audioBlobId = voice?.audio ? await putBlob(voice.audio) : undefined;
    const photos: PhotoRef[] = [];
    if (photo) {
      const blobId = await putBlob(photo.blob);
      photos.push({ id: uid('p_'), journeyId: id, blobId, view: card.photoViews[0], takenAt: new Date().toISOString(), week: 0, capture: { brightness: photo.brightness, sharpness: photo.sharpness, alignmentScore: photo.alignmentScore || 0.9, landmarks: photo.landmarks } });
    }
    const markers = transcript ? extractBaselineFallback(transcript, card).markers.slice(0, 5).map((m) => ({ id: uid('m_'), label: m.label, dimension: m.dimension })) : [];
    const standardDose = card.doseOptions?.includes('twice') ? 'twice' : (card.doseOptions?.[0] as Journey['doseFrequency']);
    const j: Journey = {
      id,
      isSample: false,
      productId: card.id,
      skuId: sku?.id,
      batch,
      expiry,
      startDate,
      doseFrequency: standardDose,
      packDays: card.packOptions[0].days,
      refillDates: [],
      baseline: { transcript, audioBlobId, waveform: voice?.waveform ?? (transcript ? seededWaveform(transcript.length, 44) : undefined), markers, photos },
      nudgesOn: false,
      createdAt: new Date().toISOString(),
    };
    const d = db();
    await d.transaction('rw', [d.journeys, d.photos], async () => {
      await d.journeys.put(j);
      if (photos.length) await d.photos.bulkPut(photos);
    });
    try { sessionStorage.setItem(JUST_ADDED, id); } catch {}
    setSettings({ activeJourneyId: id });
    if (adding) router.push('/');
    // Sharper markers in the background, if AI is available. Never blocks him.
    if (transcript) {
      callAI('baseline', { text: transcript, productId: card.id, dimensions: card.dimensions }, BaselineSchema).then(async (ai) => {
        if (!ai.data) return;
        const ms = ai.data.markers.filter((m) => m.label.trim()).slice(0, 5).map((m) => ({ id: uid('m_'), label: m.label.trim(), dimension: m.dimension }));
        if (ms.length) await d.journeys.update(id, { baseline: { ...j.baseline, markers: ms } });
      });
    }
  };

  // QA-04: red flags are checked here too — a red flag shows only the safety card, like on Home.
  const [safety, setSafety] = useState<'medical' | 'self_harm' | null>(null);
  const today = toISODate(appNow());
  const startDateError = !startDate ? 'Choose a start date.' : startDate > today ? 'Choose today or an earlier date.' : null;
  const validStartDate = !startDateError;

  useEffect(() => {
    if (safety || step === 'camera') return;
    const heading = document.querySelector<HTMLElement>('[data-testid="setup"] h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  }, [safety, step]);

  const nextAfterBother = (said = '') => {
    const flag = detectRedFlag(said);
    if (flag) { setSafety(flag); return; }
    return wantsPhoto ? setStep('photo') : finish();
  };


  const visible: StepId = step === 'scan' ? 'product' : step === 'camera' ? 'photo' : step;
  const n = (order.indexOf(visible) + 1) as 1 | 2 | 3 | 4;
  const total = card ? order.length : 4;
  const PANEL = { 1: 'bg-marigold', 2: 'bg-sky', 3: 'bg-blush', 4: 'bg-mint' } as const;

  if (safety) return <div className="mx-auto w-full max-w-[640px] pt-6"><SafetyCard kind={safety} /></div>;

  return (
    <div className="flex flex-1 items-start justify-center pt-2 md:pt-8" data-testid="setup" data-step={step}>
      <div className={`tp-pop flex w-full flex-col overflow-hidden rounded-[28px] border-2 border-ink bg-card md:min-h-[520px] md:flex-row ${visible === 'product' ? 'max-w-[1000px]' : 'max-w-[760px]'}`}>
        {/* Solid colour panel: illustration + step number (DESIGN §6.2) */}
        <div className={`${visible === 'product' ? 'hidden' : 'flex'} items-center justify-between gap-4 border-b-2 border-ink px-5 py-4 text-on-color md:w-1/3 md:flex-col md:justify-center md:border-b-0 md:border-r-2 md:py-10 ${PANEL[n]}`}>
          <StepArt step={n} className="size-16 md:size-32" />
          <p className="text-[15px] font-bold" data-testid="step-count">{n} of {total}</p>
        </div>

        <div key={visible} className="tp-slide flex flex-1 flex-col p-5 md:p-9">
          {visible !== 'product' && (
            <button type="button" onClick={back} className="-ml-1 mb-3 inline-flex min-h-11 items-center self-start px-1 font-semibold text-ink-soft hover:text-ink" data-testid="setup-back">← Back</button>
          )}

          {visible === 'product' && (
            <>
              <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">{adding ? 'Add a treatment' : `Step 1 of ${total}`}</p>
              <h1 className="text-h1 mt-1">{adding ? 'Which other Man Matters product are you using?' : 'Which Man Matters product are you using?'}</h1>
              {scanNote ? <p className="mt-2 font-semibold text-tomato-ink" role="status">{scanNote}</p> : <p className="mt-2 text-ink-soft">{adding ? 'Each one gets its own timeline, answers and refill reminders.' : 'Tap yours. Using more than one? You can add the others next.'}</p>}
              <div className="mt-6">
                <ProductPicker owned={(mine ?? []).map((j) => j.skuId ?? '')} onPick={(p) => { setSku(p); setProductId(p.guide); setStep('start'); }} />
              </div>
              <button type="button" onClick={() => setStep('scan')} className="mt-4 inline-flex min-h-11 items-center self-start font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid="scan-pack">
                Scan your pack instead
              </button>
              <div className="mt-auto pt-6">
                {adding
                  ? <InkButton variant="outline" href="/" testId="cancel-add">Cancel</InkButton>
                  : <InkButton variant="outline" href="/story" testId="see-example">Just looking? See how it works</InkButton>}
              </div>
              {step === 'scan' && (
                <GuidedCamera kind="pack" title="Show the front of the pack." hint="I’ll read the product, batch and expiry." onCapture={onScan} allowFile onSkip={() => setStep('product')} skipLabel="Pick from the list" skipTestId="choose-instead" />
              )}
            </>
          )}

          {visible === 'start' && card && (
            <>
              <h1 className="text-h1">When did you start?</h1>
              <p className="mt-2 text-ink-soft">A rough guess is fine.</p>
              <div className="mt-6">
                {WHEN.map((w) => (
                  <RuledOption
                    key={w.label}
                    testId={w.testId}
                    selected={w.daysAgo === null && picking}
                    onClick={() => {
                      if (w.daysAgo === null) { setPicking(true); return; }
                      setStartDate(toISODate(addDays(appNow(), -w.daysAgo)));
                      setStep('bother');
                    }}
                  >
                    {w.label}
                  </RuledOption>
                ))}
              </div>
              {picking && (
                <div className="mt-4 flex flex-col gap-4">
                  <label htmlFor="start-date-input" className="text-sm font-semibold text-ink">Start date</label>
                  <input id="start-date-input" type="date" value={startDate} max={today} onChange={(e) => setStartDate(e.target.value)} aria-invalid={!!startDateError} aria-describedby={startDateError ? 'start-date-error' : undefined} className="min-h-[52px] rounded-full border-2 border-line-strong bg-card px-5 font-semibold focus:border-ink focus:outline-none" data-testid="start-date-input" />
                  {startDateError && <p id="start-date-error" role="alert" className="text-[14px] font-semibold text-tomato-ink"><span className="sr-only">Error: </span>{startDateError}</p>}
                  <InkButton onClick={() => { if (validStartDate) setStep('bother'); }} disabled={!validStartDate} testId="step-next">Next</InkButton>
                </div>
              )}
            </>
          )}

          {visible === 'bother' && card && (
            <>
              <h1 className="text-h1">What’s bothering you most right now?</h1>
              <p className="mb-6 mt-2 text-ink-soft">Say it, type it or tap below.</p>
              <TalkBox text={text} onText={setText} onVoice={setVoice} submitLabel="Next" onSubmit={(t) => nextAfterBother(t)} placeholder="Or type here…" testId="bother">
                <div className="flex flex-wrap gap-2.5">
                  {STARTING_CHIPS[card.category].map((c) => {
                    const on = text.split(', ').includes(c);
                    return (
                      <TextChip
                        key={c}
                        selected={on}
                        onClick={() => {
                          const parts = text.split(', ').map((x) => x.trim()).filter(Boolean);
                          setText((on ? parts.filter((x) => x !== c) : [...parts, c]).join(', '));
                        }}
                      >
                        {c}
                      </TextChip>
                    );
                  })}
                </div>
              </TalkBox>
              <button type="button" onClick={() => { setText(''); setVoice(null); nextAfterBother(); }} className="mt-6 min-h-11 self-start font-semibold text-ink-soft underline underline-offset-[6px] hover:text-ink" data-testid="skip-bother">
                Skip
              </button>
            </>
          )}

          {visible === 'photo' && card && (
            <>
              <h1 className="text-h1">Take a photo now, so you can compare later.</h1>
              <p className="mt-2 text-ink-soft">It’s saved privately to your account.</p>
              <div className="mt-auto flex flex-col gap-2 pt-8">
                <InkButton onClick={() => setStep('camera')} testId="take-photo">Take photo</InkButton>
                <button type="button" onClick={() => finish()} disabled={saving} className="min-h-11 self-center font-semibold text-ink-soft underline underline-offset-[6px] hover:text-ink" data-testid="skip-photos">
                  Skip
                </button>
              </div>
              {step === 'camera' && (
                <GuidedCamera
                  kind={card.captureType.includes('beard') ? 'beard' : 'scalp'}
                  view={card.photoViews[0]}
                  title={VIEW_GUIDE[card.photoViews[0]] ?? 'Hold still.'}
                  onCapture={(r) => finish(r)}
                  onSkip={() => finish()}
                  skipLabel="Skip"
                  skipTestId="skip-camera"
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
