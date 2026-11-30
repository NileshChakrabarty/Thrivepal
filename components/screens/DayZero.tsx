'use client';
// Day Zero — PRD §7.2, DESIGN §6.7 / §7. One sheet per step, five ticks, back allowed, skips where noted.
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { PRODUCTS, findProduct } from '@/content/products';
import { db, putBlob, uid } from '@/lib/db';
import { callAI } from '@/lib/ai/client';
import { BaselineSchema } from '@/lib/ai/schemas';
import { extractBaselineFallback } from '@/lib/classify';
import { analyzeLabel } from '@/lib/analyze';
import { appNow, setSettings } from '@/lib/settings';
import { addDays, formatMonth, toISODate } from '@/lib/time';
import { seededWaveform } from '@/lib/wave';
import type { Journey, Marker, PhotoRef, ProductCard } from '@/lib/types';
import type { LabelResult } from '@/lib/ai/schemas';
import { GuidedCamera, type CaptureResult } from '@/components/GuidedCamera';
import { InkLine, type VoiceResult } from '@/components/primitives/InkLine';
import { Almanac } from '@/components/primitives/Almanac';
import { InkButton, MonoLabel, RuledOption, StepTicks, TextChip, ThenNowMark } from '@/components/primitives/base';
import { Frame } from '@/components/primitives/media';

type StepId = 'pack' | 'photos' | 'voice' | 'expect' | 'promise';

const VIEW_COPY: Record<string, string> = {
  hairline: 'Front, hairline in view',
  left_temple: 'Front, a little to your right so the left temple shows',
  crown: 'Top of your head — ask someone, or use a mirror',
  beard_left: 'Left cheek',
  beard_right: 'Right cheek',
  chin: 'Chin, straight on',
  scalp_closeup: 'Close-up of the scalp',
};

export function DayZero() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState<StepId>('pack');
  const [productId, setProductId] = useState<string | null>(null);
  const [batch, setBatch] = useState('');
  const [expiry, setExpiry] = useState<string | undefined>();
  const [label, setLabel] = useState<LabelResult | null>(null);
  const [packMode, setPackMode] = useState<'camera' | 'reading' | 'label' | 'picker'>('camera');
  const [start, setStart] = useState<'today' | 'week' | 'date' | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  useEffect(() => setStartDate(toISODate(appNow())), []);
  const [dose, setDose] = useState<'once' | 'twice' | undefined>();
  const [photos, setPhotos] = useState<PhotoRef[]>([]);
  const [viewIdx, setViewIdx] = useState(0);
  const [voice, setVoice] = useState<VoiceResult | null>(null);
  const [transcript, setTranscript] = useState('');
  const [markers, setMarkers] = useState<Marker[] | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [newMarker, setNewMarker] = useState('');
  const [nudges, setNudges] = useState(true);
  const [saving, setSaving] = useState(false);

  const card: ProductCard | undefined = findProduct(productId);
  const needsPhotos = !!card && (card.captureType.includes('scalp') || card.captureType.includes('beard'));
  const steps: StepId[] = useMemo(() => ['pack', ...(needsPhotos || !card ? (['photos'] as StepId[]) : []), 'voice', 'expect', 'promise'], [needsPhotos, card]);
  const idx = steps.indexOf(step);
  const total = card ? steps.length : 5;
  const next = () => setStep(steps[Math.min(steps.length - 1, idx + 1)]);
  const back = () => (idx > 0 ? setStep(steps[idx - 1]) : router.push('/'));

  const onPack = async (r: CaptureResult) => {
    setPackMode('reading');
    const res = await analyzeLabel(r.blob);
    if (res?.productIdFromList) {
      setLabel(res);
      setProductId(res.productIdFromList);
      setBatch(res.batch ?? '');
      setExpiry(res.expiry ?? undefined);
      setPackMode('label');
    } else {
      setLabel(res);
      if (res?.batch) setBatch(res.batch);
      if (res?.expiry) setExpiry(res.expiry);
      setPackMode('picker');
    }
  };

  const onPhoto = async (r: CaptureResult) => {
    if (!card) return;
    const view = card.photoViews[viewIdx];
    const blobId = await putBlob(r.blob);
    const p: PhotoRef = { id: uid('p_'), blobId, view, takenAt: new Date().toISOString(), week: 0, capture: { brightness: r.brightness, sharpness: r.sharpness, alignmentScore: r.alignmentScore || 0.9, landmarks: r.landmarks } };
    setPhotos((ps) => [...ps.filter((x) => x.view !== view), p]);
    if (viewIdx + 1 < card.photoViews.length) setViewIdx(viewIdx + 1);
    else next();
  };

  const extract = async () => {
    if (!card || !transcript.trim()) return;
    setExtracting(true);
    const ai = await callAI('baseline', { text: transcript, productId: card.id, dimensions: card.dimensions }, BaselineSchema);
    const res = ai.data ?? extractBaselineFallback(transcript, card);
    const ms = res.markers.filter((m) => m.label.trim()).slice(0, 5).map((m) => ({ id: uid('m_'), label: m.label.trim(), dimension: m.dimension }));
    setMarkers(ms);
    setExtracting(false);
  };

  const finish = async () => {
    if (!card || saving) return;
    setSaving(true);
    const id = uid('j_');
    const audioBlobId = voice?.audio ? await putBlob(voice.audio) : undefined;
    const ps = photos.map((p) => ({ ...p, journeyId: id }));
    const j: Journey = {
      id,
      isSample: false,
      productId: card.id,
      batch: batch.trim() || undefined,
      expiry,
      startDate,
      doseFrequency: dose ?? (card.doseOptions?.[0] as Journey['doseFrequency']),
      packDays: card.packOptions[0].days,
      refillDates: [],
      baseline: { transcript: transcript.trim(), audioBlobId, waveform: voice?.waveform ?? (transcript ? seededWaveform(transcript.length, 44) : undefined), markers: markers ?? [], photos: ps },
      nudgesOn: nudges,
      createdAt: new Date().toISOString(),
    };
    const d = db();
    await d.transaction('rw', [d.journeys, d.photos], async () => {
      await d.journeys.put(j);
      if (ps.length) await d.photos.bulkPut(ps);
    });
    setSettings({ activeJourneyId: id });
    router.push('/journey');
  };

  const packReady = !!card && !!start && (!card.doseOptions || card.doseOptions.length < 2 || !!dose);

  return (
    <div className="flex flex-1 flex-col pt-3" data-testid="day-zero">
      <div className="mb-6 flex items-center justify-between">
        <StepTicks total={total} current={idx + 1} />
        <button type="button" onClick={back} className="label-mono min-h-11 px-1 text-ink-soft hover:text-kohl">← back</button>
      </div>

      <motion.div key={step + viewIdx} initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }} className="flex flex-1 flex-col">
        {step === 'pack' && (
          <div className="flex flex-col gap-6">
            {packMode === 'camera' && (
              <GuidedCamera kind="pack" title="Point at the front label." hint="I’ll read the product, batch and expiry." onCapture={onPack} allowFile onSkip={() => setPackMode('picker')} skipLabel="No camera? Choose instead" skipTestId="choose-instead" />
            )}
            {packMode === 'reading' && (
              <div className="flex items-center gap-4 py-10" role="status">
                <ThenNowMark size={14} drawing />
                <p className="font-serif text-[22px]">Reading the label…</p>
              </div>
            )}
            {packMode === 'label' && card && (
              <div className="flex flex-col gap-4">
                <h1 className="text-h1">Is this yours?</h1>
                <LabelCard product={card.name} batch={batch || '—'} expiry={expiry ? formatMonth(expiry) : '—'} />
                <button type="button" onClick={() => setPackMode('picker')} className="min-h-11 self-start text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]">Not right? Choose your product</button>
              </div>
            )}
            {packMode === 'picker' && (
              <div className="flex flex-col">
                <h1 className="text-h1">Which one are you using?</h1>
                {label && !label.productIdFromList && <p className="text-small mt-2 text-ink-soft">I couldn’t read the product name. Choose it here.</p>}
                <div className="mt-4">
                  {PRODUCTS.map((p) => (
                    <RuledOption key={p.id} onClick={() => setProductId(p.id)} selected={productId === p.id} testId={`pick-${p.id}`} hint={p.category}>
                      {p.shortName}
                    </RuledOption>
                  ))}
                </div>
                <label className="mt-4 block">
                  <MonoLabel>Batch (optional)</MonoLabel>
                  <input value={batch} onChange={(e) => setBatch(e.target.value.toUpperCase())} placeholder="e.g. GX2611" className="data-mono mt-1 block min-h-11 w-full border-0 border-b border-rule bg-transparent text-[15px] focus:border-kohl focus:outline-none" />
                </label>
              </div>
            )}

            {card && packMode !== 'reading' && packMode !== 'camera' && (
              <div className="flex flex-col gap-5 border-t border-rule pt-5">
                <div>
                  <p className="mb-2 font-serif text-[20px]">When did you start?</p>
                  <div className="flex flex-wrap gap-2">
                    <TextChip selected={start === 'today'} onClick={() => { setStart('today'); setStartDate(toISODate(appNow())); }} testId="start-today">Today</TextChip>
                    <TextChip selected={start === 'week'} onClick={() => { setStart('week'); setStartDate(toISODate(addDays(appNow(), -4))); }} testId="start-week">This week</TextChip>
                    <TextChip selected={start === 'date'} onClick={() => setStart('date')} testId="start-date">Pick a date</TextChip>
                  </div>
                  {start === 'date' && (
                    <input type="date" value={startDate} max={toISODate(appNow())} onChange={(e) => setStartDate(e.target.value)} aria-label="Start date" className="data-mono mt-3 min-h-11 border-0 border-b border-rule bg-transparent focus:border-kohl focus:outline-none" />
                  )}
                </div>
                {card.doseOptions && card.doseOptions.length > 1 && (
                  <div>
                    <p className="mb-2 font-serif text-[20px]">How often do you apply it?</p>
                    <div className="flex gap-2">
                      <TextChip selected={dose === 'once'} onClick={() => setDose('once')} testId="dose-once">Once a day</TextChip>
                      <TextChip selected={dose === 'twice'} onClick={() => setDose('twice')} testId="dose-twice">Twice a day</TextChip>
                    </div>
                  </div>
                )}
                <InkButton onClick={next} disabled={!packReady} testId="step-next">Continue</InkButton>
              </div>
            )}
          </div>
        )}

        {step === 'photos' && card && (
          <div className="flex flex-col gap-4">
            <MonoLabel as="p">Photo {viewIdx + 1} of {card.photoViews.length} · {VIEW_COPY[card.photoViews[viewIdx]] ?? card.photoViews[viewIdx]}</MonoLabel>
            <GuidedCamera
              kind={card.captureType.includes('beard') ? 'beard' : 'scalp'}
              view={card.photoViews[viewIdx]}
              title="Same spot, same light, every time. I’ll remember the angle for you."
              onCapture={onPhoto}
              onSkip={next}
              skipLabel="Skip photos — verdicts will rely on your words"
              skipTestId="skip-photos"
            />
            {photos.length > 0 && (
              <div className="flex gap-2">{photos.map((p) => <Frame key={p.id} photo={p} caption={p.view.replace('_', ' ')} size="sm" />)}</div>
            )}
          </div>
        )}

        {step === 'voice' && card && (
          <div className="flex flex-col gap-6">
            <h1 className="text-h1">Your voice note.</h1>
            <InkLine
              prompt="Tell me where you are right now — what bothers you, and what you hope changes. Take up to 30 seconds."
              placeholder="Or type it — a few honest lines are enough."
              onResult={(r) => { setVoice(r); setMarkers(null); }}
              onTranscriptChange={(t) => setTranscript(t)}
              testId="baseline-ink"
            />
            {!markers && (
              <InkButton onClick={extract} disabled={transcript.trim().length < 6 || extracting} testId="baseline-extract">{extracting ? 'Reading…' : 'Use these words'}</InkButton>
            )}
            {markers && (
              <div className="flex flex-col gap-3" data-testid="marker-chips">
                <MonoLabel as="p">What I’ll remember · tap × to remove</MonoLabel>
                <div className="flex flex-wrap gap-2">
                  {markers.map((m) => (
                    <TextChip key={m.id} onRemove={() => setMarkers(markers.filter((x) => x.id !== m.id))}>{m.label}</TextChip>
                  ))}
                  {markers.length === 0 && <p className="text-small text-ink-soft">No markers picked out — add one if you like.</p>}
                </div>
                {markers.length < 5 && (
                  <form onSubmit={(e) => { e.preventDefault(); if (newMarker.trim()) { setMarkers([...markers, { id: uid('m_'), label: newMarker.trim().slice(0, 32), dimension: 'custom' }]); setNewMarker(''); } }} className="flex items-end gap-3">
                    <label className="flex-1">
                      <span className="sr-only">Add a marker</span>
                      <input value={newMarker} onChange={(e) => setNewMarker(e.target.value)} placeholder="Add one, e.g. “Wears a cap”" className="min-h-11 w-full border-0 border-b border-rule bg-transparent text-[15px] focus:border-kohl focus:outline-none" />
                    </label>
                    <button type="submit" className="label-mono min-h-11 text-kohl">add</button>
                  </form>
                )}
                <InkButton onClick={next} testId="step-next">Continue</InkButton>
              </div>
            )}
          </div>
        )}

        {step === 'expect' && card && (
          <div className="flex flex-col gap-6" data-testid="expectations">
            <h1 className="text-h1">What to expect.</h1>
            <dl className="flex flex-col divide-y divide-rule border-y border-rule">
              {[['Early weeks', card.expectations.early], ['When change usually shows', card.expectations.whenChangeShows], ['What “working” means', card.expectations.whatWorkingMeans]].map(([k, v]) => (
                <div key={k} className="py-3">
                  <dt className="label-mono mb-1 text-ink-soft">{k}</dt>
                  <dd className="font-serif text-[19px] leading-[25px]">{v}</dd>
                </div>
              ))}
            </dl>
            <Almanac card={card} week={0} caption="Day one. The ruler starts here." />
            {card.evidenceNote && <p className="text-small text-ink-soft">{card.evidenceNote}</p>}
            <InkButton onClick={next} testId="step-next">Got it</InkButton>
          </div>
        )}

        {step === 'promise' && card && (
          <div className="flex flex-1 flex-col gap-8" data-testid="promise">
            <p className="text-display mt-4">That’s it. I’ll stay quiet.</p>
            <p className="font-serif text-[22px] italic leading-[28px] text-ink-soft">Open me whenever something feels off.</p>
            <label className="flex min-h-14 items-center justify-between gap-4 border-y border-rule py-3">
              <span>
                <span className="block text-[16px]">Allow up to 3 milestone nudges</span>
                <span className="text-small text-ink-soft">Neutral words only. In-app.</span>
              </span>
              <Toggle checked={nudges} onChange={setNudges} label="Allow up to 3 milestone nudges" />
            </label>
            <div className="mt-auto">
              <InkButton onClick={finish} disabled={saving} testId="go-journey">Go to my journey</InkButton>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

/** The pack read typeset as a pharmacy label (DESIGN §6.7). */
export function LabelCard({ product, batch, expiry }: { product: string; batch: string; expiry: string }) {
  return (
    <div className="relative rounded-[6px] border border-ink/70 bg-sheet p-4" data-testid="label-card">
      <span className="absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l border-t border-ink" aria-hidden="true" />
      <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r border-t border-ink" aria-hidden="true" />
      <span className="absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l border-ink" aria-hidden="true" />
      <span className="absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b border-r border-ink" aria-hidden="true" />
      <dl className="data-mono grid grid-cols-[72px_1fr] gap-y-2 text-[13px]">
        <dt className="text-ink-soft">PRODUCT</dt><dd className="text-ink">{product}</dd>
        <dt className="text-ink-soft">BATCH</dt><dd className="text-ink">{batch}</dd>
        <dt className="text-ink-soft">EXPIRY</dt><dd className="text-ink">{expiry}</dd>
      </dl>
    </div>
  );
}

export function Toggle({ checked, onChange, label, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      data-testid={testId}
      className="relative inline-flex h-11 w-[52px] shrink-0 items-center"
    >
      <span className={`absolute inset-x-0 h-[26px] rounded-full border transition-colors ${checked ? 'border-kohl bg-kohl' : 'border-rule-strong bg-transparent'}`} />
      <span className={`relative size-5 rounded-full transition-transform duration-200 ${checked ? 'translate-x-[28px] bg-sheet' : 'translate-x-[4px] bg-ink-soft'}`} />
    </button>
  );
}
