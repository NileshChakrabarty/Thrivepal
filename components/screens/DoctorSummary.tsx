'use client';
// Doctor summary — PRD §7.7, DESIGN §6.10. A clinical letter that prints cleanly on A4.
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { buildPersona } from '@/content/personas';
import { findProduct } from '@/content/products';
import { appNow } from '@/lib/settings';
import { estimateAdherence } from '@/lib/supply';
import { formatDate, formatMonth, weekOf } from '@/lib/time';
import { VERDICT_WORDS } from '@/lib/copy';
import type { Answer, Doubt, Journey, PhotoRef, ShedCount } from '@/lib/types';
import { InkButton, MonoLabel, ThenNowMark } from '@/components/primitives/base';
import { Frame, photoCaption } from '@/components/primitives/media';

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
  const [booked, setBooked] = useState(false);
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
  if (data === undefined) return <div className="flex-1" aria-busy="true" />;
  if (data === null) return <p className="pt-6 text-ink-soft">No journey with this summary on this device.</p>;
  const { journey, answers, photos, shed } = data;
  const card = findProduct(journey.productId)!;
  const now = appNow();
  const week = weekOf(journey.startDate, now);
  const effectivePack = journey.packDays * (journey.doseFrequency === 'once' && card.doseOptions?.includes('twice') ? 2 : 1);
  const adh = estimateAdherence(journey.startDate, journey.refillDates ?? (journey.lastRefillDate ? [journey.lastRefillDate] : []), effectivePack, now);
  const latest = answers[answers.length - 1];
  const honest = latest?.verdict === 'talk_to_doctor';
  const views = [...new Set(photos.map((p) => p.view))].filter((v) => photos.some((p) => p.view === v && p.week === 0));
  const pairs = views.map((v) => {
    const same = photos.filter((p) => p.view === v).sort((a, b) => a.week - b.week);
    return { then: same[0], now: same.length > 1 ? same[same.length - 1] : undefined };
  });
  const symptoms = answers.filter((a) => /^R(3|4|5|9)/.test(a.ruleId));

  return (
    <div className="pt-2" data-testid="doctor-summary">
      {honest && (
        <div className="no-print mb-6">
          <p className="font-serif text-[24px] leading-[30px]">This doesn’t look like it’s working for you yet. That’s not your fault, and it doesn’t mean nothing will.</p>
          <p className="mt-2 text-ink-soft">Here’s a summary a doctor can use.</p>
        </div>
      )}

      <article className="print-plain rounded-[14px] border border-rule bg-sheet p-5 text-[15px] leading-[22px]">
        <header className="flex items-start justify-between border-b border-ink pb-3">
          <div className="flex items-center gap-2">
            <ThenNowMark size={9} />
            <span className="font-serif text-[22px] leading-none">thrivepal</span>
          </div>
          <div className="text-right">
            <p className="label-mono text-ink">Pre-consult summary</p>
            <p className="label-mono text-ink-soft">{formatDate(now.toISOString())}</p>
          </div>
        </header>

        <dl className="data-mono mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px]" data-testid="summary-meta">
          <dt className="text-ink-soft">PRODUCT</dt><dd>{card.name}{card.isRx ? ' (doctor-prescribed)' : ''}</dd>
          <dt className="text-ink-soft">BATCH</dt><dd>{journey.batch ?? '—'}{journey.expiry ? ` · exp ${formatMonth(journey.expiry)}` : ''}</dd>
          <dt className="text-ink-soft">STARTED</dt><dd>{formatDate(journey.startDate)}</dd>
          <dt className="text-ink-soft">WEEKS</dt><dd>{week} of {card.courseWeeks} (judge from week {card.judgeAtWeek})</dd>
          {journey.doseFrequency && (<><dt className="text-ink-soft">DOSE</dt><dd>{journey.doseFrequency === 'twice' ? 'twice daily' : 'once daily'}</dd></>)}
          <dt className="text-ink-soft">ADHERENCE</dt><dd>{adh.label} (estimated from refills · {Math.round(adh.ratio * 100)}% of days covered{adh.gapDays ? `, ${adh.gapDays} gap days` : ''})</dd>
          {journey.isSample && (<><dt className="text-ink-soft">NOTE</dt><dd>Sample journey — fictional person</dd></>)}
        </dl>

        <section className="print-avoid-break mt-5">
          <MonoLabel as="h2" className="mb-1.5 text-ink">Day one</MonoLabel>
          <p className="font-serif text-[18px] italic leading-6">“{journey.baseline.transcript}”</p>
          <p className="text-small mt-1.5 text-ink-soft">Markers: {journey.baseline.markers.map((m) => m.label).join(' · ') || '—'}</p>
        </section>

        {pairs.length > 0 && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-2 text-ink">Aligned photos · day 1 vs latest</MonoLabel>
            <div className="flex flex-wrap gap-4">
              {pairs.map((p) => (
                <div key={p.then.id} className="flex gap-2">
                  <Frame photo={p.then} caption={photoCaption(p.then)} size="sm" />
                  {p.now && <Frame photo={p.now} caption={photoCaption(p.now)} size="sm" />}
                </div>
              ))}
            </div>
            <p className="text-small mt-1.5 text-ink-soft">Illustrated trends, not a diagnosis.{journey.isSample ? ' Sample journeys use drawings instead of photos.' : ''}</p>
          </section>
        )}

        {shed.length > 0 && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-1.5 text-ink">Shed counts</MonoLabel>
            <table className="data-mono w-full text-left text-[12.5px]">
              <thead><tr className="border-b border-rule text-ink-soft"><th className="py-1 font-normal">WEEK</th><th className="font-normal">COUNT</th><th className="font-normal">RANGE</th><th className="font-normal">CONFIDENCE</th></tr></thead>
              <tbody>
                {shed.map((s) => (
                  <tr key={s.id} className="border-b border-rule/60"><td className="py-1">{s.week}</td><td>≈ {s.count}</td><td>{s.range ? `${s.range[0]}–${s.range[1]}` : '—'}</td><td>{s.confidence}</td></tr>
                ))}
              </tbody>
            </table>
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
                <span className="data-mono w-[92px] shrink-0 text-ink-soft">wk {a.week} · {a.ruleId.split('_')[0]}</span>
                <span>{a.verdictLabel ?? VERDICT_WORDS[a.verdict]}{a.now.measurementLine ? <span className="text-ink-soft"> — {a.now.measurementLine}</span> : null}</span>
              </li>
            ))}
          </ul>
        </section>

        {latest && (
          <section className="print-avoid-break mt-5">
            <MonoLabel as="h2" className="mb-1.5 text-ink">His own words today</MonoLabel>
            <p className="font-serif text-[18px] italic leading-6">“{latest.now.quote}”</p>
          </section>
        )}

        <section className="print-avoid-break mt-5">
          <MonoLabel as="h2" className="mb-1 text-ink">Questions I want to ask</MonoLabel>
          <ol className="flex flex-col">
            {qs.map((q, i) => (
              <li key={i} className="flex items-baseline gap-2 border-b border-rule">
                <span className="data-mono text-ink-soft">{i + 1}.</span>
                <input
                  value={q}
                  onChange={(e) => saveQs(qs.map((x, j) => (j === i ? e.target.value : x)))}
                  aria-label={`Question ${i + 1}`}
                  className="min-h-11 w-full bg-transparent text-[15px] focus:outline-none"
                />
              </li>
            ))}
            <li className="no-print">
              <button type="button" onClick={() => saveQs([...qs, ''])} className="label-mono min-h-11 text-ink-soft hover:text-kohl">+ add a question</button>
            </li>
          </ol>
        </section>

        <footer className="mt-6 border-t border-rule pt-2">
          <p className="text-small text-ink-soft">Generated on the patient’s device by Thrivepal (concept). Self-reported data and illustrative trends — not a diagnosis. Clinical content pending review.</p>
        </footer>
      </article>

      <div className="no-print mt-6 flex flex-col gap-3">
        {booked ? (
          <p className="rounded-[14px] border border-rule bg-sheet p-4 font-serif text-[19px] leading-6" role="status" data-testid="consult-booked">Requested. A Man Matters doctor will see this summary before your call.<span className="label-mono mt-1 block text-ink-soft">simulated — no booking was made</span></p>
        ) : (
          <InkButton onClick={() => setBooked(true)} testId="book-consult">Book free consult</InkButton>
        )}
        <InkButton variant="outline" onClick={() => window.print()}>Download PDF</InkButton>
        <button
          type="button"
          className="min-h-11 self-start text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]"
          onClick={async () => {
            const url = window.location.href;
            if (navigator.share) {
              try { await navigator.share({ title: 'My treatment summary', url }); return; } catch { return; }
            }
            try { await navigator.clipboard.writeText(url); setShareNote('Link copied. It opens only on this device — for a doctor, use Download PDF.'); }
            catch { setShareNote('This summary lives only on this device. Use Download PDF to share it.'); }
          }}
        >
          Share
        </button>
        {shareNote && <p className="text-small text-ink-soft" role="status">{shareNote}</p>}
      </div>
    </div>
  );
}
