'use client';
// Privacy — PRD §7.10, DESIGN §7. A short, plainly written letter with toggles as ruled rows.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteEverything } from '@/lib/db';
import { resetSettingsCache, setSettings, useSettings, type Settings } from '@/lib/settings';
import { useActiveJourney } from '@/lib/journey';
import { MonoLabel, TextChip } from '@/components/primitives/base';
import { Toggle } from './DayZero';

export function Privacy() {
  const s = useSettings();
  const { journey, week } = useActiveJourney();
  const counts = useLiveQuery(async () => {
    const d = db();
    const [journeys, doubts, answers, photos, shed, blobs] = await Promise.all([d.journeys.count(), d.doubts.count(), d.answers.count(), d.photos.count(), d.shedCounts.count(), d.blobs.count()]);
    return { journeys, doubts, answers, photos, shed, blobs };
  }, []);
  const [confirm, setConfirm] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const row = (label: string, sub: string, el: React.ReactNode, id?: string) => (
    <div className="flex min-h-[60px] items-center justify-between gap-4 border-b border-rule py-3" data-testid={id}>
      <span><span className="block text-[16px]">{label}</span><span className="text-small text-ink-soft">{sub}</span></span>
      {el}
    </div>
  );

  return (
    <div className="flex flex-col gap-8 pt-4" data-testid="privacy">
      <header>
        <MonoLabel as="p" className="mb-2">Privacy &amp; settings</MonoLabel>
        <h1 className="text-h1">Everything stays on this phone.</h1>
      </header>
      <div className="flex flex-col gap-3 font-serif text-[19px] leading-[27px]">
        <p>What you give Thrivepal is stored only in this browser, on this device:</p>
        <ul className="data-mono flex flex-col gap-1 text-[13px] leading-5 text-ink" data-testid="stored-list">
          <li>— product, batch and start date ({counts?.journeys ?? 0} journey{counts?.journeys === 1 ? '' : 's'})</li>
          <li>— your words: transcripts of {counts?.doubts ?? 0} question{counts?.doubts === 1 ? '' : 's'} and your day one</li>
          <li>— audio and photos ({counts?.blobs ?? 0} file{counts?.blobs === 1 ? '' : 's'}, {counts?.photos ?? 0} photo record{counts?.photos === 1 ? '' : 's'})</li>
          <li>— measurements ({counts?.shed ?? 0} hair count{counts?.shed === 1 ? '' : 's'}) and {counts?.answers ?? 0} answer{counts?.answers === 1 ? '' : 's'}</li>
        </ul>
        <p>When you ask something, the words or photo pass through our server to Google Gemini (reasoning, vision) or Sarvam (speech) and come straight back. Our server keeps nothing and doesn’t log what you send.</p>
        <p className="text-ink-soft">No account. No phone number. No tracking.</p>
      </div>

      <section aria-label="Settings">
        {row('Voice replies', 'Read answers aloud. Off by default.', <Toggle checked={s.voiceReplies} onChange={(v) => setSettings({ voiceReplies: v })} label="Voice replies" testId="toggle-voice" />)}
        {row('Discreet mode', 'Blurs photos until tapped, hides condition words.', <Toggle checked={s.discreet} onChange={(v) => setSettings({ discreet: v })} label="Discreet mode" testId="toggle-discreet" />)}
        <div className="border-b border-rule py-3">
          <span className="block text-[16px]">Reply language</span>
          <div className="mt-2 flex gap-2">
            {([['en', 'English'], ['hinglish', 'Hinglish'], ['hi', 'हिंदी']] as [Settings['language'], string][]).map(([k, l]) => (
              <TextChip key={k} selected={s.language === k} onClick={() => setSettings({ language: k })}>{l}</TextChip>
            ))}
          </div>
          <p className="text-small mt-2 text-ink-soft">Speech is transcribed in code-mix, so English words stay English. Hindi replies need AI; without it you’ll see English.</p>
        </div>
        <div className="border-b border-rule py-3">
          <span className="block text-[16px]">Appearance</span>
          <div className="mt-2 flex gap-2">
            {([['system', 'System'], ['day', 'Day'], ['night', 'Night ink']] as [Settings['theme'], string][]).map(([k, l]) => (
              <TextChip key={k} selected={s.theme === k} onClick={() => setSettings({ theme: k })}>{l}</TextChip>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Delete everything">
        {deleted ? (
          <p className="font-serif text-[20px]" role="status" data-testid="deleted">Everything is deleted from this phone.</p>
        ) : !confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className="min-h-11 font-serif text-[20px] text-ink underline decoration-rule-strong underline-offset-[5px] hover:text-kohl" data-testid="delete-everything">
            Delete everything
          </button>
        ) : (
          <div role="alertdialog" aria-label="Confirm delete" className="rounded-[14px] border border-rule bg-sheet p-4">
            <p className="text-[16px]">Delete all journeys, words, audio, photos and answers on this phone? This can’t be undone.</p>
            <div className="mt-3 flex gap-5">
              <button type="button" className="min-h-11 font-serif text-[19px] text-kohl underline underline-offset-4" data-testid="confirm-delete" onClick={async () => { await deleteEverything(); resetSettingsCache(); setDeleted(true); setConfirm(false); setTimeout(() => window.location.assign('/'), 1400); }}>Yes, delete</button>
              <button type="button" className="min-h-11 text-[15px] text-ink-soft" onClick={() => setConfirm(false)}>Keep it</button>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Demo tools" className="rounded-[14px] border border-dashed border-rule-strong p-4" data-testid="demo-tools">
        <MonoLabel as="h2" className="mb-1 text-ink">Demo tools</MonoLabel>
        <p className="text-small text-ink-soft">For reviewers: move time forward to see the timeline and milestone nudges change.</p>
        <p className="data-mono mt-3">Time offset: +{Math.round(s.timeOffsetDays / 7)} weeks{journey ? ` · you are at week ${week}` : ''}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <TextChip onClick={() => setSettings({ timeOffsetDays: s.timeOffsetDays + 7 })} testId="advance-1">+1 week</TextChip>
          <TextChip onClick={() => setSettings({ timeOffsetDays: s.timeOffsetDays + 28 })} testId="advance-4">+4 weeks</TextChip>
          <TextChip onClick={() => setSettings({ timeOffsetDays: 0, dismissedNudges: [] })}>Reset</TextChip>
        </div>
        <label className="mt-4 flex items-center justify-between gap-3">
          <span className="text-small">Simulated courier delay (days)</span>
          <input type="number" min={0} max={20} value={s.courierDelayDays} onChange={(e) => setSettings({ courierDelayDays: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })} className="data-mono min-h-11 w-16 border-0 border-b border-rule bg-transparent text-right focus:border-kohl focus:outline-none" />
        </label>
      </section>
    </div>
  );
}
