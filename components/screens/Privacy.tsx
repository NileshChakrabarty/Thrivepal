'use client';
// Settings & privacy. Plain rows. Signed in: records sync to your account; examples stay on this device.
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteEverything } from '@/lib/db';
import { deleteAllData } from '@/lib/sync/client';
import { useSession } from '@/lib/auth-client';
import { resetSettingsCache, setSettings, useSettings, type Settings } from '@/lib/settings';
import { useActiveJourney } from '@/lib/journey';
import { InkButton, MonoLabel, TextChip, Toggle } from '@/components/primitives/base';

export function Privacy() {
  const s = useSettings();
  const { journey, week } = useActiveJourney();
  const counts = useLiveQuery(async () => {
    const d = db();
    const [journeys, doubts, answers, photos, shed, blobs] = await Promise.all([d.journeys.count(), d.doubts.count(), d.answers.count(), d.photos.count(), d.shedCounts.count(), d.blobs.count()]);
    return { journeys, doubts, answers, photos, shed, blobs };
  }, []);
  const { data: session } = useSession();
  const signedIn = !!session;
  const [confirm, setConfirm] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const row = (label: string, sub: string, el: React.ReactNode, id?: string) => (
    <div className="flex min-h-[64px] items-center justify-between gap-4 border-b-2 border-line py-4" data-testid={id}>
      <span><span className="block text-[17px] font-bold">{label}</span><span className="text-small text-ink-soft">{sub}</span></span>
      {el}
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8 pt-4 md:pt-8" data-testid="privacy">
      <header>
        <h1 className="text-h1">Settings &amp; privacy</h1>
        <p className="mt-2 text-ink-soft">{signedIn ? 'What you add is saved to your account, privately.' : 'Examples stay on this device.'}</p>
      </header>

      <section aria-label={signedIn ? 'In your account' : 'On this device'} className="rounded-[28px] border-2 border-ink bg-mint p-5 text-on-color md:p-7">
        <MonoLabel as="h2" className="mb-2 !text-on-color">{signedIn ? 'In your account' : 'On this device'}</MonoLabel>
        <ul className="flex flex-col gap-1 text-[16px] font-medium leading-6" data-testid="stored-list">
          <li>— your product and start date</li>
          <li>— what you said ({(counts?.doubts ?? 0) + (counts?.journeys ?? 0)} time{(counts?.doubts ?? 0) + (counts?.journeys ?? 0) === 1 ? '' : 's'})</li>
          <li>— photos and voice notes ({counts?.blobs ?? 0})</li>
          <li>— answers ({counts?.answers ?? 0}) and hair counts ({counts?.shed ?? 0})</li>
        </ul>
        <p className="mt-3 text-[15px]">{signedIn ? 'Stored in our database and private file store; photos are only shown to you, after you sign in. ' : ''}When you ask, your words or photo go to our AI providers (Google, Groq, OpenRouter, Sarvam) and straight back; they don’t keep them. No ads, no tracking.</p>
      </section>

      <section aria-label="Settings" className="rounded-[28px] border-2 border-line bg-card px-5 md:px-7">
        {row('Read answers out loud', 'Off unless you turn it on.', <Toggle checked={s.voiceReplies} onChange={(v) => setSettings({ voiceReplies: v })} label="Read answers out loud" testId="toggle-voice" />)}
        {row('Discreet mode', 'Hides product names and covers photos until tapped.', <Toggle checked={s.discreet} onChange={(v) => setSettings({ discreet: v })} label="Discreet mode" testId="toggle-discreet" />)}
        <div className="border-b-2 border-line py-4">
          <span className="block text-[17px] font-bold">Answer language</span>
          <div className="mt-2 flex gap-2">
            {([['en', 'English'], ['hinglish', 'Hinglish'], ['hi', 'हिंदी']] as [Settings['language'], string][]).map(([k, l]) => (
              <TextChip key={k} selected={s.language === k} onClick={() => setSettings({ language: k })}>{l}</TextChip>
            ))}
          </div>
          <p className="text-small mt-2 text-ink-soft">Speak however you like — English words stay English.</p>
        </div>
        <div className="py-4">
          <span className="block text-[17px] font-bold">Appearance</span>
          <div className="mt-2 flex gap-2">
            {([['day', 'Light'], ['night', 'Dark']] as [Settings['theme'], string][]).map(([k, l]) => (
              <TextChip key={k} selected={(s.theme === 'system' ? 'day' : s.theme) === k} onClick={() => setSettings({ theme: k })}>{l}</TextChip>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Delete everything">
        {deleted ? (
          <p className="text-[20px] font-bold" role="status" data-testid="deleted">{signedIn ? 'Everything is deleted from your account and this device.' : 'Everything is deleted from this device.'}</p>
        ) : !confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className="tp-press min-h-12 rounded-full border-2 border-alert px-6 font-bold text-alert" data-testid="delete-everything">
            Delete everything
          </button>
        ) : (
          <div role="alertdialog" aria-label="Confirm delete" className="rounded-[28px] border-2 border-alert bg-alert-soft p-5 text-on-color">
            <p className="text-[16px]">Delete your product, words, voice notes, photos and answers{signedIn ? ' from your account and this device' : ' from this device'}? You can’t undo this.</p>
            <div className="mt-3 flex gap-5">
              <button type="button" className="tp-press min-h-12 rounded-full border-2 border-ink bg-alert px-6 font-bold text-white" data-testid="confirm-delete" onClick={async () => { if (signedIn) await deleteAllData(); else await deleteEverything(); resetSettingsCache(); setDeleted(true); setConfirm(false); setTimeout(() => window.location.assign('/'), 1400); }}>Yes, delete</button>
              <button type="button" className="min-h-11 text-[15px] text-ink-soft" onClick={() => setConfirm(false)}>Keep it</button>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Demo tools" className="rounded-[28px] border-2 border-dashed border-line-strong bg-card p-5" data-testid="demo-tools">
        <MonoLabel as="h2" className="mb-1 text-ink">For testing</MonoLabel>
        <p className="text-small text-ink-soft">Move time forward to see later weeks.</p>
        <p className="data-mono mt-3">+{Math.round(s.timeOffsetDays / 7)} weeks{journey ? ` · now week ${week}` : ''}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <TextChip onClick={() => setSettings({ timeOffsetDays: s.timeOffsetDays + 7 })} testId="advance-1">+1 week</TextChip>
          <TextChip onClick={() => setSettings({ timeOffsetDays: s.timeOffsetDays + 28 })} testId="advance-4">+4 weeks</TextChip>
          <TextChip onClick={() => setSettings({ timeOffsetDays: 0, dismissedNudges: [] })}>Reset</TextChip>
        </div>
        <label className="mt-4 flex items-center justify-between gap-3">
          <span className="text-small">Delivery time (days)</span>
          <input type="number" min={0} max={20} value={s.courierDelayDays} onChange={(e) => setSettings({ courierDelayDays: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })} className="data-mono min-h-11 w-16 border-0 border-b border-rule bg-transparent text-right focus:border-kohl focus:outline-none" />
        </label>
      </section>

      <div className="max-w-[400px]"><InkButton href="/">Done</InkButton></div>
    </div>
  );
}
