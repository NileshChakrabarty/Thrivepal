'use client';
// Mosaic page — PRD §7.9, DESIGN §6.6: simple bar charts in brand colours on white cards.
import { STORYLINES } from '@/content/story';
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
  if (!mounted) return <div className="min-h-[60vh]" />;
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
  const reorders = of('reorder');
  const onTime = reorders.filter((r) => r.daysLeft >= 3).length;
  const batches = Object.values(
    of('batch').reduce<Record<string, { batch: string; productId: string; reports: number; first: string; last: string }>>((acc, b) => {
      const a = (acc[b.batch] ??= { batch: b.batch, productId: b.productId, reports: 0, first: b.at, last: b.at });
      a.reports++;
      if (b.at < a.first) a.first = b.at;
      if (b.at > a.last) a.last = b.at;
      return acc;
    }, {}),
  ).sort((a, b) => b.last.localeCompare(a.last));
  const [weekAgo] = useState(() => new Date(Date.now() - 7 * 86_400_000).toISOString());
  const storySteps = (session ?? []).filter((e): e is Of<'story'> => e.kind === 'story' && !e.step.startsWith('cta:'));
  const storyCounts = STORYLINES.map((l) => ({
    id: l.id,
    title: `${l.name}: “${l.worry}”`,
    started: storySteps.filter((e) => e.step === `${l.id}:${l.beats[0].id}`).length,
    finished: storySteps.filter((e) => e.step === `${l.id}:your-turn`).length,
  }));

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2" data-testid="insights">
      <p className="-mt-2 text-[15px] leading-[22px] text-ink-soft md:col-span-2" data-testid="insights-count">
        {events.length} events · {SEED_EVENTS.length} made-up demo events{sessionCount ? ` · ${sessionCount} from this visit` : ''}. No names or words — only what was asked, and when.
      </p>

      <Panel n="1" title="When people worry" note={`${clusterShare}% of questions come in weeks ${bestStart}–${bestStart + 3}.`} testId="panel-doubt">
        <DoubtByWeek data={byWeek} />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {Object.entries(TYPE_TONES).map(([k, t]) => (
            <li key={k} className="label-mono flex items-center gap-1.5 text-[10px] text-ink-soft"><span className="size-3 rounded-full border border-ink" style={{ background: t.color }} aria-hidden="true" />{t.label}</li>
          ))}
        </ul>
      </Panel>

      <Panel n="2" title="Why people stop" note={`${Math.round((switched / Math.max(1, quits.length)) * 100)}% switched to another brand of the same drug.`} testId="panel-quit">
        <QuitReasons data={reasonCounts} />
      </Panel>

      <Panel n="3" title="Stayed after more hair fall" note="More hair fall in weeks 2–8 is common. These people heard that and kept going." testId="panel-saved">
        <p className="text-[20px] font-semibold leading-[29px]"><span className="font-display text-[28px] font-extrabold text-tomato">{saved.length}</span> customers reported more shedding in weeks 2–8 and kept going.</p>
      </Panel>

      <Panel n="4" title="Sent to a doctor" note="Told plainly, instead of quietly leaving." testId="panel-routed">
        <p className="text-[20px] font-semibold leading-[29px]"><span className="font-display text-[28px] font-extrabold text-tomato">{routed.length}</span> were told it wasn’t working yet and offered a free doctor call — median week <span className="font-display text-[28px] font-extrabold text-tomato">{median(routed.map((r) => r.week))}</span>.</p>
      </Panel>

      <Panel n="5" title="Batch reports" note="Two or more reports in a week gets a batch checked." testId="panel-batch">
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


      <Panel n="6" title="Reorders sent to Man Matters" note="Every reorder opens that exact product on manmatters.com, tagged utm_source=thrivepal, so it shows up in Man Matters’ own analytics." testId="panel-reorder">
        <p className="text-[20px] font-semibold leading-[29px]"><span className="font-display text-[28px] font-extrabold text-normal">{reorders.length}</span> reorders. <span className="font-display text-[28px] font-extrabold text-normal">{Math.round((onTime / Math.max(1, reorders.length)) * 100)}%</span> placed with 3 or more days of pack left — before a gap could start.</p>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-wash" aria-hidden="true">
          <span className="bg-normal" style={{ width: `${(onTime / Math.max(1, reorders.length)) * 100}%` }} />
          <span className="bg-tomato" style={{ width: `${(1 - onTime / Math.max(1, reorders.length)) * 100}%` }} />
        </div>
        <div className="label-mono mt-1 flex justify-between text-[10px] text-ink-soft"><span>On time</span><span>Late</span></div>
      </Panel>

      <Panel n="7" title="Days without treatment" note="Late refills turn into missed weeks." testId="panel-gap">
        <p className="text-[20px] font-semibold leading-[29px]">Median gap from a late refill: <span className="font-display text-[28px] font-extrabold text-tomato">{median(gaps)}</span> days. Longest: <span className="font-display text-[28px] font-extrabold text-tomato">{Math.max(...gaps)}</span>.</p>
        <svg viewBox="0 0 300 24" className="mt-3 h-6 w-full" aria-hidden="true">
          <line x1="0" y1="12" x2="300" y2="12" stroke="var(--ink)" strokeWidth="1" />
          {gaps.map((g, i) => <circle key={i} cx={(Math.min(g, 24) / 24) * 296 + 2} cy={12 + ((i % 3) - 1) * 5} r="3" fill="var(--tomato)" />)}
        </svg>
        <div className="label-mono flex justify-between text-[10px] text-ink-soft"><span>0 days</span><span>24</span></div>
      </Panel>

      <Panel n="8" title="Stories: started and finished" note="Which guided story people pick, and whether they reach the end, on this device." testId="panel-story">
        {storySteps.length === 0 ? (
          <p className="text-[16px] text-ink-soft">No one has opened a story on this device yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {storyCounts.map((s) => (
              <li key={s.id} className="flex items-baseline justify-between gap-3 text-[15px]">
                <span className="min-w-0 truncate">{s.title}</span>
                <span className="shrink-0 font-semibold">{s.started} started · {s.finished} finished</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Panel({ n, title, note, children, testId }: { n: string; title: string; note: string; children: React.ReactNode; testId: string }) {
  return (
    <section data-testid={testId} className="rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] p-5 md:p-7">
      <div className="mb-3 flex items-baseline gap-3">
        <span className="grid size-8 place-items-center rounded-full border border-ink/10 bg-marigold text-[13px] font-bold text-on-color">{n}</span>
        <h2 className="text-h2">{title}</h2>
      </div>
      {children}
      <p className="mt-3 rounded-2xl bg-cream px-4 py-2.5 text-[15px] font-medium leading-[22px] text-ink-soft">{note}</p>
    </section>
  );
}
