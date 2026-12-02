'use client';
// His starting point: how it was, in his own words, when he began (or when he joined, if he'd already started).
// Every answer sets "Today" against this. Shown back right away, and addable later if he skipped it in setup.
import { useState } from 'react';
import { db, uid } from '@/lib/data/db';
import { appNow } from '@/lib/data/settings';
import { formatDate, weekOf } from '@/lib/utils/time';
import { extractBaselineFallback } from '@/lib/answers/classify';
import { pickQuote } from '@/lib/answers/copy';
import type { Journey, ProductCard } from '@/lib/types';
import { MonoLabel, SerifQuote } from '@/components/ui/base';
import { PlayStrip } from '@/components/ui/media';

/** "Your first day" when he wrote it in week 0–1; otherwise "When you joined · week N" — never pretend. */
export function startingLabel(j: Journey) {
  const w = j.baseline.recordedWeek ?? 0;
  return { week: w, title: w <= 1 ? 'Your first day' : `When you joined · week ${w}`, date: j.baseline.recordedAt ? formatDate(j.baseline.recordedAt) : formatDate(j.startDate) };
}

export function StartingPoint({ journey, card, className }: { journey: Journey; card: ProductCard; className?: string }) {
  const quote = pickQuote(journey.baseline.transcript, 24);
  const label = startingLabel(journey);
  const isExample = !!journey.isSample;
  const emptyState = isExample ? <p className="mt-1 text-ink-soft">No words were saved for this example.</p> : <AddStartingPoint journey={journey} card={card} />;
  return (
    <section className={['rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-6', className].filter(Boolean).join(' ')} aria-label="Your starting point" data-testid="starting-point">
      <MonoLabel as="h2">Your starting point{quote ? ` · ${label.date}` : ''}</MonoLabel>
      {quote ? (
        <>
          <p className="mb-2 mt-1 font-display text-[17px] font-bold">{label.title}</p>
          <SerifQuote size="sm">{quote}</SerifQuote>
          {(journey.baseline.audioSrc || journey.baseline.audioBlobId) && (
            <div className="mt-3"><PlayStrip ticks={journey.baseline.waveform ?? []} src={journey.baseline.audioSrc} blobId={journey.baseline.audioBlobId} sample={journey.isSample} label="Play your first voice note" /></div>
          )}
          <p className="mt-3 text-[13px] text-ink-soft">Every answer sets “Today” against this.</p>
        </>
      ) : emptyState}
    </section>
  );
}

/** For someone who skipped it in setup: add it now, labelled honestly with the week it's written. */
export function AddStartingPoint({ journey, card }: { journey: Journey; card: ProductCard }) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const week = weekOf(journey.startDate, appNow());
  const save = async () => {
    const t = text.trim();
    if (!t || saving) return;
    setSaving(true);
    const markers = extractBaselineFallback(t, card).markers.slice(0, 5).map((m) => ({ id: uid('m_'), label: m.label, dimension: m.dimension }));
    await db().journeys.update(journey.id, { baseline: { ...journey.baseline, transcript: t, markers, recordedWeek: week, recordedAt: new Date().toISOString() } });
    setSaving(false);
  };
  return (
    <div className="mt-1" data-testid="add-starting-point">
      <p className="font-display text-[17px] font-bold">How is it now, in your own words?</p>
      <p className="mt-1 text-[14px] text-ink-soft">I’ll show you this next to how it is in a few weeks. {week > 1 ? `It’ll be labelled week ${week}, when you wrote it.` : ''}</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="e.g. My temples are going back and I see hair on the pillow" aria-label="Your starting point"
        className="mt-3 w-full resize-none rounded-[14px] border border-line-strong bg-card px-4 py-3 text-[16px] focus:border-ink focus:outline-none" data-testid="starting-input" />
      <button type="button" onClick={save} disabled={!text.trim() || saving} className="tp-press mt-2 inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-bold text-cream disabled:opacity-40" data-testid="save-starting-point">{saving ? 'Saving…' : 'Save my starting point'}</button>
    </div>
  );
}
