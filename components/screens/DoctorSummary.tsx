'use client';
// Talk to a doctor: one button to Man Matters' verified doctors, then the notes to take along (prints cleanly on A4).
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/data/db';
import { buildPersona } from '@/content/personas';
import { findProduct } from '@/content/products';
import { appNow } from '@/lib/data/settings';
import { estimateAdherence } from '@/lib/utils/supply';
import { formatDate, formatMonth, weekOf } from '@/lib/utils/time';
import { answerHeadline } from '@/lib/answers/copy';
import type { Answer, Doubt, Journey, PhotoRef, ShedCount } from '@/lib/types';
import { InkButton, MonoLabel, Wordmark } from '@/components/ui/base';
import { Frame, photoCaption } from '@/components/ui/media';
import { Spot } from '@/components/illustrations/Spots';
import { skuOf } from '@/content/catalog';
import { doctorUrl } from '@/content/catalog';
import { ServiceLink } from '@/components/ui/ServiceLink';
import { ExternalLink } from 'lucide-react';

interface Data { journey: Journey; answers: Answer[]; photos: PhotoRef[]; shed: ShedCount[]; doubts: Doubt[] }

const DEFAULT_QS = [
  'Is there a different or stronger option that suits me?',
  'Should I keep using it while we decide?',
  'Could something else be causing this?',
];

export function DoctorSummary({ id }: { id: string }) {
  const fromDb = useLiveQuery(async () => {
    const journey = await db().journeys.get(id);
    if (!journey) return null;
    const [answers, photos, shed, doubts] = await Promise.all([
      db().answers.where('journeyId').equals(id).sortBy('createdAt'),
      db().photos.where('journeyId').equals(id).toArray(),
      db().shedCounts.where('journeyId').equals(id).sortBy('week'),
      db().doubts.where('journeyId').equals(id).sortBy('createdAt'),
    ]);
    return { journey, answers, photos, shed, doubts } as Data;
  }, [id]);
  const [fallback, setFallback] = useState<Data | null | undefined>(undefined);
  const [qs, setQs] = useState<string[]>(DEFAULT_QS);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (fromDb !== null) return;
    const m = /^sample-([a-z]+)$/.exec(id);
    if (!m) { setFallback(null); return; }
    try {
      const b = buildPersona(m[1], appNow());
      setFallback({ journey: b.journey, answers: b.answers, photos: b.photos, shed: b.shedCounts, doubts: [] });
    } catch { setFallback(null); }
  }, [fromDb, id]);

  useEffect(() => {
    try { const saved = localStorage.getItem(`tp-qs:${id}`); if (saved) setQs(JSON.parse(saved)); } catch {}
  }, [id]);
  const saveQs = (next: string[]) => { setQs(next); try { localStorage.setItem(`tp-qs:${id}`, JSON.stringify(next)); } catch {} };

  const data = fromDb ?? fallback;
  if (data === undefined) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  if (data === null) return <p className="pt-6 text-ink-soft">These notes aren’t in your account.</p>;
  const { journey, answers, photos } = data;
  const card = findProduct(journey.productId)!;
  const now = appNow();
  const week = weekOf(journey.startDate, now);
  const effectivePack = journey.packDays * (journey.doseFrequency === 'once' && card.doseOptions?.includes('twice') ? 2 : 1);
  const adh = estimateAdherence(journey.startDate, journey.refillDates ?? (journey.lastRefillDate ? [journey.lastRefillDate] : []), effectivePack, now);
  // Adherence is only estimated from reorders he logged; with none logged past the first pack, we don't know it.
  const adhKnown = (journey.refillDates?.length ?? 0) > 0 || !!journey.lastRefillDate || week * 7 <= effectivePack;
  const latest = answers[answers.length - 1];
  const views = [...new Set(photos.map((p) => p.view))]; // the first photo of each spot, whenever it was taken
  const pairs = views.map((v) => {
    const same = photos.filter((p) => p.view === v).sort((a, b) => a.week - b.week);
    return { then: same[0], now: same.length > 1 ? same[same.length - 1] : undefined };
  });
  const symptoms = answers.filter((a) => /^R(3|4|5|9)/.test(a.ruleId));

  return (
    <div className="mx-auto w-full max-w-[820px] pt-2 md:pt-8" data-testid="doctor-summary">
      <div className="no-print mb-6 flex items-start justify-between gap-6 pt-2">
        <div className="min-w-0 flex-1">
        <p className="eyebrow mb-2">Before you talk to a doctor</p>
        <h1 className="text-h1">Talk to a Man Matters doctor.</h1>
        <p className="mt-2 text-ink-soft">Man Matters has verified doctors for hair, skin and nutrition. Take these notes with you — they say what you’ve tried, for how long, and what changed.</p>
        <div className="mt-6 flex max-w-[460px] flex-col gap-2">
          <a href={doctorUrl(journey.productId)} target="_blank" rel="noopener noreferrer" className="tp-press flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-doctor px-6 text-[17px] font-bold text-white" data-testid="book-consult">
            Consult a Man Matters doctor <ExternalLink size={17} strokeWidth={2.25} aria-hidden="true" />
          </a>
          <p className="text-[13px] text-ink-soft">Opens manmatters.com. Download these notes below to share with the doctor.</p>
          {card.category === 'hair' && <ServiceLink className="mt-3" service="bloodTest" from="doctor_summary" why="Doctors often ask for thyroid, iron and vitamin levels with hair fall. Having them ready saves a step." cta="See the blood test" />}
        </div>
        </div>
        <Spot kind="doctor" className="hidden size-28 shrink-0 md:block" />
      </div>

      <article className="print-plain overflow-hidden rounded-[20px] border border-line bg-white text-[15px] leading-[22px] text-[#1c1a26]">
        <div className="h-3 bg-doctor print:bg-[#2f5bff]" aria-hidden="true" />
        <div className="p-5 md:p-8">
        <header className="flex items-start justify-between border-b-2 border-[#1c1a26] pb-3">
          <Wordmark />
          <div className="text-right">
            <p className="label-mono text-ink">Notes for the doctor</p>
            <p className="label-mono text-ink-soft">{formatDate(now.toISOString())}</p>
          </div>
        </header>

        <dl className="data-mono mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px]" data-testid="summary-meta">
          <dt className="text-ink-soft">PRODUCT</dt><dd>{skuOf(journey)?.name ?? card.name}{card.isRx ? ' (doctor-prescribed)' : ''}</dd>
          <dt className="text-ink-soft">BATCH</dt><dd>{journey.batch ?? '—'}{journey.expiry ? ` · exp ${formatMonth(journey.expiry)}` : ''}</dd>
          <dt className="text-ink-soft">STARTED</dt><dd>{formatDate(journey.startDate)}</dd>
          <dt className="text-ink-soft">WEEKS</dt><dd>{week} of {card.courseWeeks} (judge from week {card.judgeAtWeek})</dd>
          {journey.doseFrequency && (<><dt className="text-ink-soft">DOSE</dt><dd>{journey.doseFrequency === 'twice' ? 'twice daily' : 'once daily'}</dd></>)}
          <dt className="text-ink-soft">ADHERENCE</dt><dd>{adhKnown ? <>{adh.label} (estimated from refills · {Math.round(adh.ratio * 100)}% of days covered{adh.gapDays ? `, ${adh.gapDays} gap days` : ''})</> : 'Not known — no reorders logged yet'}</dd>
          {journey.isSample && (<><dt className="text-ink-soft">NOTE</dt><dd>Example — not a real person</dd></>)}
        </dl>

        <section className="print-avoid-break mt-5">
          <MonoLabel as="h2" className="mb-1.5 text-ink">{(journey.baseline.recordedWeek ?? 0) > 1 ? `When he joined (week ${journey.baseline.recordedWeek})` : "When he started"}</MonoLabel>
          <p className="text-[17px] font-medium italic leading-6">{journey.baseline.transcript ? `“${journey.baseline.transcript}”` : '—'}</p>
          {journey.baseline.markers.length > 0 && <p className="text-small mt-1.5 text-ink-soft">Main concerns: {journey.baseline.markers.map((m) => m.label).join(' · ')}</p>}
        </section>

        {pairs.length > 0 && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-2 text-ink">Photos · first vs latest</MonoLabel>
            <div className="flex flex-wrap gap-4">
              {pairs.map((p) => (
                <div key={p.then.id} className="flex gap-5">
                  <Frame photo={p.then} caption={photoCaption(p.then)} size="sm" />
                  {p.now && <Frame photo={p.now} caption={photoCaption(p.now)} size="sm" />}
                </div>
              ))}
            </div>
            <p className="text-small mt-1.5 text-ink-soft">Same view each time. Not a diagnosis.{journey.isSample ? ' Examples use drawings instead of photos.' : ''}</p>
          </section>
        )}

        {symptoms.length > 0 && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-1.5 text-ink">Symptoms reported</MonoLabel>
            <ul className="flex flex-col gap-1">
              {symptoms.map((a) => (
                <li key={a.id}><span className="data-mono text-ink-soft">{formatDate(a.createdAt)} · wk {a.week}</span> — “{a.now.quote}”</li>
              ))}
            </ul>
          </section>
        )}

        <section className="print-avoid-break mt-5">
          <MonoLabel as="h2" className="mb-1.5 text-ink">Previous answers</MonoLabel>
          <ul className="flex flex-col gap-1">
            {answers.map((a) => (
              <li key={a.id} className="flex gap-2">
                <span className="data-mono w-[52px] shrink-0 text-ink-soft">wk {a.week}</span>
                <span>{answerHeadline(a)}{a.now.measurementLine ? <span className="text-ink-soft"> — {a.now.measurementLine}</span> : null}</span>
              </li>
            ))}
          </ul>
        </section>

        {latest && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-1.5 text-ink">In his words, today</MonoLabel>
            <p className="text-[17px] font-medium italic leading-6">“{latest.now.quote}”</p>
          </section>
        )}

        <section className="print-avoid-break mt-5">
          <MonoLabel as="h2" className="mb-1 text-ink">Questions I want to ask</MonoLabel>
          <ol className="flex flex-col">
            {qs.map((q, i) => (
              <li key={i} className="flex items-baseline gap-2 border-b border-rule">
                <span className="data-mono text-ink-soft">{i + 1}.</span>
                <textarea
                  value={q}
                  rows={1}
                  onChange={(e) => saveQs(qs.map((x, j) => (j === i ? e.target.value : x)))}
                  aria-label={`Question ${i + 1}`}
                  className="min-h-11 w-full resize-none bg-transparent py-2.5 text-[15px] leading-6 [field-sizing:content] focus:outline-none"
                />
              </li>
            ))}
            <li className="no-print">
              <button type="button" onClick={() => saveQs([...qs, ''])} className="label-mono min-h-11 text-ink-soft hover:text-kohl">+ add a question</button>
            </li>
          </ol>
        </section>

        <footer className="mt-6 border-t-2 border-[#efe6d8] pt-2">
          <p className="text-small text-ink-soft">Made on the patient’s device. Self-reported, not a diagnosis. Product information not yet reviewed by a doctor.</p>
        </footer>
        </div>
      </article>

      <div className="no-print mt-6 flex flex-col gap-3">
        <InkButton variant="quiet" onClick={() => window.print()} className="self-start">Download as PDF</InkButton>
        <button
          type="button"
          className="min-h-11 self-start text-[15px] font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[5px]"
          onClick={async () => {
            const url = window.location.href;
            if (navigator.share) {
              try { await navigator.share({ title: 'Notes for my doctor', url }); return; } catch { return; }
            }
            try { await navigator.clipboard.writeText(url); setShareNote('Link copied. It only opens for you, signed in — send the PDF instead.'); }
            catch { setShareNote('These notes are private to your account. Send the PDF instead.'); }
          }}
        >
          Share
        </button>
        {shareNote && <p className="text-small text-ink-soft" role="status">{shareNote}</p>}
      </div>
    </div>
  );
}
