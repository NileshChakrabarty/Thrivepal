'use client';
// Mosaic Insights — PRD §7.9, DESIGN §7. A printed research report, not a dashboard.
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { seedEvents } from '@/content/insights-seed';
import { findProduct } from '@/content/products';
import { median } from '@/lib/verdict';
import { formatDate } from '@/lib/time';
import type { InsightEvent, QuitReason } from '@/lib/types';
import { MonoLabel } from '@/components/primitives/base';
import { TYPE_TONES } from '@/components/insights/Charts';

const DoubtByWeek = dynamic(() => import('@/components/insights/Charts').then((m) => m.DoubtByWeek), { ssr: false, loading: () => <div className="h-[200px]" /> });
const QuitReasons = dynamic(() => import('@/components/insights/Charts').then((m) => m.QuitReasons), { ssr: false, loading: () => <div className="h-[220px]" /> });

const REASON_WORDS: Record<QuitReason, string> = {
  too_early: 'too early', money: 'money', not_working: 'not working', switching_brand: 'switching brand', side_effect: 'side effect', need_over: 'need is over', other: 'other',
};

type Of<K extends InsightEvent['kind']> = Extract<InsightEvent, { kind: K }>;

export function Insights() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="flex-1" />;
  return <Report />;
}

function Report() {
  const SEED_EVENTS = useMemo(() => seedEvents(), []);
  const session = useLiveQuery(() => db().insightEvents.toArray(), []);
  const events = useMemo(() => [...SEED_EVENTS, ...(session ?? [])], [SEED_EVENTS, session]);
  const sessionCount = session?.length ?? 0;
  const of = <K extends InsightEvent['kind']>(k: K) => events.filter((e) => e.kind === k) as Of<K>[];

  const doubts = of('doubt');
  const byWeek = Array.from({ length: 25 }, (_, w) => {
    const row: Record<string, number | string> = { week: w };
    for (const k of Object.keys(TYPE_TONES)) row[k] = 0;
    for (const d of doubts) if (Math.min(24, d.week) === w) row[d.doubtType] = (row[d.doubtType] as number) + 1;
    return row;
  });
  const totals = byWeek.map((r) => Object.keys(TYPE_TONES).reduce((s, k) => s + (r[k] as number), 0));
  let best = 0, bestStart = 0;
  for (let i = 0; i <= 21; i++) { const s = totals.slice(i, i + 4).reduce((a, b) => a + b, 0); if (s > best) { best = s; bestStart = i; } }
  const clusterShare = Math.round((best / Math.max(1, doubts.length)) * 100);

  const quits = of('quit');
  const reasonCounts = (Object.keys(REASON_WORDS) as QuitReason[]).map((r) => ({ reason: REASON_WORDS[r], count: quits.filter((q) => q.reason === r).length })).filter((x) => x.count).sort((a, b) => b.count - a.count);
  const switched = quits.filter((q) => q.switchedSameDrug).length;
  const saved = of('saved');
  const routed = of('routed');
  const gaps = of('gap').map((g) => g.days);
  const batches = Object.values(
    of('batch').reduce<Record<string, { batch: string; productId: string; reports: number; first: string; last: string }>>((acc, b) => {
      const a = (acc[b.batch] ??= { batch: b.batch, productId: b.productId, reports: 0, first: b.at, last: b.at });
      a.reports++;
      if (b.at < a.first) a.first = b.at;
      if (b.at > a.last) a.last = b.at;
      return acc;
    }, {}),
  ).sort((a, b) => b.last.localeCompare(a.last));
  const weekAgo = useMemo(() => new Date(Date.now() - 7 * 86_400_000).toISOString(), []);

  return (
    <article className="flex flex-col gap-10 pt-4" data-testid="insights">
      <header>
        <MonoLabel as="p" className="mb-2">For Mosaic · anonymised demo data</MonoLabel>
        <h1 className="text-h1">What customers are telling us.</h1>
        <p className="mt-2 text-[15px] leading-[22px] text-ink-soft">
          {events.length} events · {SEED_EVENTS.length} synthetic (seeded, deterministic){sessionCount ? ` · ${sessionCount} from this session` : ''}. No names, no transcripts — only event types and weeks.
        </p>
      </header>

      <Panel n="1" title="Where doubt happens" note={`${clusterShare}% of doubt clusters in weeks ${bestStart}–${bestStart + 3}.`} testId="panel-doubt">
        <DoubtByWeek data={byWeek} />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {Object.entries(TYPE_TONES).map(([k, t]) => (
            <li key={k} className="label-mono flex items-center gap-1.5 text-[10px] text-ink-soft"><span className="h-2 w-2" style={{ background: t.color }} aria-hidden="true" />{t.label}</li>
          ))}
        </ul>
      </Panel>

      <Panel n="2" title="Why people leave" note={`${Math.round((switched / Math.max(1, quits.length)) * 100)}% switched to a competitor’s version of the same drug.`} testId="panel-quit">
        <QuitReasons data={reasonCounts} />
      </Panel>

      <Panel n="3" title="Moments saved" note="Shedding in weeks 2–8 is commonly expected; these people heard that and stayed." testId="panel-saved">
        <p className="font-serif text-[22px] leading-[29px]"><span className="data-mono text-[20px]">{saved.length}</span> customers reported more shedding in weeks 2–8 and kept going.</p>
      </Panel>

      <Panel n="4" title="Non-responders routed to doctors" note="Honest verdicts, not quiet churn." testId="panel-routed">
        <p className="font-serif text-[22px] leading-[29px]"><span className="data-mono text-[20px]">{routed.length}</span> were told plainly it wasn’t working yet and handed a doctor summary — median week <span className="data-mono text-[20px]">{median(routed.map((r) => r.week))}</span>.</p>
      </Panel>

      <Panel n="5" title="Batch alerts" note="Two or more reports in a week flags a batch for checking." testId="panel-batch">
        <table className="data-mono w-full text-left text-[12px]">
          <thead><tr className="border-b border-ink text-ink-soft"><th className="py-1.5 font-normal">BATCH</th><th className="font-normal">PRODUCT</th><th className="font-normal">REPORTS</th><th className="font-normal">FIRST SEEN</th><th className="font-normal">STATUS</th></tr></thead>
          <tbody>
            {batches.map((b) => {
              const recent = of('batch').filter((x) => x.batch === b.batch && x.at > weekAgo).length;
              return (
                <tr key={b.batch} className="border-b border-rule">
                  <td className="py-1.5 text-ink">{b.batch}</td>
                  <td>{findProduct(b.productId)?.shortName.split(' ')[0]}</td>
                  <td>{b.reports}</td>
                  <td>{formatDate(b.first).replace(/ \d{4}$/, '')}</td>
                  <td className={recent >= 2 ? 'text-ink' : 'text-ink-soft'}>{recent >= 2 ? 'checking' : b.last > weekAgo ? 'watching' : 'closed'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      <Panel n="6" title="Treatment gap days" note="Late refills quietly become missed weeks." testId="panel-gap">
        <p className="font-serif text-[22px] leading-[29px]">Median gap from a late refill: <span className="data-mono text-[20px]">{median(gaps)}</span> days. Longest: <span className="data-mono text-[20px]">{Math.max(...gaps)}</span>.</p>
        <svg viewBox="0 0 300 24" className="mt-3 h-6 w-full" aria-hidden="true">
          <line x1="0" y1="12" x2="300" y2="12" stroke="var(--ink)" strokeWidth="1" />
          {gaps.map((g, i) => <circle key={i} cx={(Math.min(g, 24) / 24) * 296 + 2} cy={12 + ((i % 3) - 1) * 5} r="2" fill="var(--kohl)" />)}
        </svg>
        <div className="label-mono flex justify-between text-[10px] text-ink-soft"><span>0 days</span><span>24</span></div>
      </Panel>
    </article>
  );
}

function Panel({ n, title, note, children, testId }: { n: string; title: string; note: string; children: React.ReactNode; testId: string }) {
  return (
    <section data-testid={testId} className="border-t border-ink pt-3">
      <div className="mb-3 flex items-baseline gap-3">
        <span className="label-mono text-ink-soft">{n.padStart(2, '0')}</span>
        <h2 className="text-h2">{title}</h2>
      </div>
      {children}
      <p className="mt-3 border-l border-rule pl-3 font-serif text-[16px] italic leading-[22px] text-ink-soft">{note}</p>
    </section>
  );
}
