'use client';
// Settings & privacy. Plain rows. Signed in: records sync to your account; examples stay on this device.
import { CONSENT_ITEMS, setConsent, useConsent } from '@/lib/data/consent';
import { useState } from 'react';
import Link from 'next/link';
import { Camera, ChevronRight, MessageCircle, Mic } from 'lucide-react';
import { treatmentShort } from '@/content/catalog';
import { toISODate } from '@/lib/utils/time';
import { appNow } from '@/lib/data/settings';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteEverything } from '@/lib/data/db';
import { deleteAllData } from '@/lib/sync/client';
import { sessionReady, useSession } from '@/lib/auth/client';
import { resetSettingsCache, setSettings, useSettings, type Settings } from '@/lib/data/settings';
import { useActiveJourney, useMyJourneys } from '@/lib/data/journey';
import { InkButton, MonoLabel, PageHeader, TextChip, Toggle } from '@/components/ui/base';
import { Spot } from '@/components/illustrations/Spots';

export function Privacy() {
  const s = useSettings();
  const consent = useConsent();
  const { journey, week } = useActiveJourney();
  const mine = useMyJourneys();
  const [dateSaved, setDateSaved] = useState<string | null>(null);
  const counts = useLiveQuery(async () => {
    const d = db();
    const own = <T extends { journeyId?: string }>(x: T) => !String(x.journeyId ?? '').startsWith('sample-');
    const [journeys, doubts, answers, photos] = await Promise.all([d.journeys.filter((j) => !j.isSample).toArray(), d.doubts.filter(own).toArray(), d.answers.filter(own).count(), d.photos.filter(own).count()]);
    const voice = journeys.filter((j) => j.baseline.audioBlobId).length + doubts.filter((x) => x.input.audioBlobId).length;
    return { answers, photos, voice };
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

  // Everything his account holds, as readable JSON. Photos themselves stay behind sign-in; their records are included.
  const downloadData = async () => {
    let payload: unknown;
    const r = (await sessionReady()) ? await fetch('/api/sync', { cache: 'no-store' }).catch(() => null) : null;
    if (r?.ok) {
      const data = await r.json();
      payload = { exportedAt: new Date().toISOString(), account: data.user, settings: data.settings, records: data.records };
    } else {
      const d = db();
      payload = { exportedAt: new Date().toISOString(), device: true, records: { journeys: await d.journeys.toArray(), answers: await d.answers.toArray(), photos: await d.photos.toArray(), quitEvents: await d.quitEvents.toArray() } };
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `thrivepal-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  return (
    <div className="flex w-full max-w-[860px] flex-col gap-6" data-testid="privacy">
      <PageHeader className="!pb-0" art={<Spot kind="privacy" className="size-28" />} eyebrow="Yours, and only yours" title="Settings & privacy" sub={signedIn ? 'What you add is saved to your account, privately. You can change or delete any of it here.' : 'Examples stay on this device.'} />

      <section aria-label="Your treatments" className="rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] px-5 md:px-7" data-testid="privacy-treatments">
        <h2 className="pt-5 font-display text-[20px] font-extrabold">Your treatments</h2>
        <p className="text-small text-ink-soft">Got the start date wrong? Fix it here. Weeks and answers follow it.</p>
        {(mine ?? []).length === 0 && <p className="py-4 text-ink-soft">None yet.</p>}
        {(mine ?? []).map((j, i) => (
          <label key={j.id} className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b-2 border-line py-3 last:border-b-0">
            <span className="min-w-0"><span className="discreet-hide block truncate text-[16px] font-bold">{treatmentShort(j)}</span><span className="discreet-only block text-[16px] font-bold">Treatment {i + 1}</span><span className="text-small text-ink-soft">Started on</span></span>
            <input type="date" value={j.startDate} max={toISODate(appNow())} aria-label={`Start date for ${treatmentShort(j)}`} onChange={async (e) => { const v = e.target.value; if (!v || v > toISODate(appNow())) return; await db().journeys.update(j.id, { startDate: v }); setDateSaved(j.id); }} className="min-h-11 rounded-full border border-line-strong bg-card px-4 font-semibold focus:border-ink focus:outline-none" data-testid={`start-${j.id}`} />
            {dateSaved === j.id && <span role="status" className="w-full text-[14px] font-semibold text-teal-ink">Saved.</span>}
          </label>
        ))}
      </section>

      <section aria-label={signedIn ? 'In your account' : 'On this device'} className="rounded-[20px] border border-ink/10 bg-mint p-5 text-on-color md:p-7" data-testid="stored-list">
        <MonoLabel as="h2" className="mb-3 !text-on-color">{signedIn ? 'Your data, in your account' : 'On this device'}</MonoLabel>
        <ul className="flex flex-col gap-2">
          {[
            { Icon: Camera, label: 'Photos', n: counts?.photos ?? 0, href: '/photos' },
            { Icon: Mic, label: 'Voice notes', n: counts?.voice ?? 0 },
            { Icon: MessageCircle, label: 'Answers', n: counts?.answers ?? 0, href: '/answers' },
          ].map(({ Icon, label, n, href }) => {
            const inner = <><Icon size={20} strokeWidth={2.25} aria-hidden="true" /><span className="flex-1 font-bold">{label}</span><span className="font-semibold">{n}</span>{href && <ChevronRight size={18} aria-hidden="true" />}</>;
            return <li key={label}>{href ? <Link href={href} className="flex min-h-12 items-center gap-3 rounded-[16px] bg-card/70 px-4 hover:bg-card">{inner}</Link> : <span className="flex min-h-12 items-center gap-3 rounded-[16px] bg-card/70 px-4">{inner}</span>}</li>;
          })}
        </ul>
        <p className="mt-4 text-[15px]">{signedIn ? 'Stored in our database and private file store; photos are only shown to you, after you sign in. ' : ''}When you ask, your words or photo go to our AI providers (Google, Groq, OpenRouter, Sarvam) and straight back; they don’t keep them. No ads, no tracking.</p>
      </section>

      <section aria-label="Settings" className="rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] px-5 md:px-7">
        {row('Read answers out loud', 'Off unless you turn it on.', <Toggle checked={s.voiceReplies} onChange={(v) => setSettings({ voiceReplies: v })} label="Read answers out loud" testId="toggle-voice" />)}
        {row('Discreet mode', 'Hides product names and covers photos until tapped.', <Toggle checked={s.discreet} onChange={(v) => setSettings({ discreet: v })} label="Discreet mode" testId="toggle-discreet" />)}
        <div className="py-4">
          <span className="block text-[17px] font-bold">Appearance</span>
          <div className="mt-2 flex gap-2">
            {([['day', 'Light'], ['night', 'Dark']] as [Settings['theme'], string][]).map(([k, l]) => (
              <TextChip key={k} selected={(s.theme === 'system' ? 'day' : s.theme) === k} onClick={() => setSettings({ theme: k })}>{l}</TextChip>
            ))}
          </div>
        </div>
      </section>

      {/* Always rendered (no layout jump when the session loads); signed out, it exports this device's data. */}
      {(
        <section className="flex flex-wrap items-center gap-3" aria-label="Download my data">
          <button type="button" onClick={downloadData} className="tp-press inline-flex min-h-12 items-center gap-2 rounded-full border border-line-strong bg-card px-6 font-bold text-ink hover:border-ink" data-testid="download-data">
            Download my data
          </button>
          <span className="text-[14px] text-ink-soft">Your treatments, answers, photo records and settings, as a file you can keep.</span>
        </section>
      )}

      <section aria-label="Delete everything">
        {deleted ? (
          <p className="text-[20px] font-bold" role="status" data-testid="deleted">{signedIn ? 'Everything is deleted from your account and this device.' : 'Everything is deleted from this device.'}</p>
        ) : !confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className="tp-press min-h-12 rounded-full border-2 border-alert px-6 font-bold text-alert" data-testid="delete-everything">
            Delete everything
          </button>
        ) : (
          <div role="alertdialog" aria-label="Confirm delete" className="rounded-[20px] border-2 border-alert bg-alert-soft p-5 text-on-color">
            <p className="text-[16px]">Delete your product, words, voice notes, photos and answers{signedIn ? ' from your account and this device' : ' from this device'}? You can’t undo this.</p>
            <div className="mt-3 flex gap-5">
              <button type="button" className="tp-press min-h-12 rounded-full border border-ink/10 bg-alert px-6 font-bold text-white" data-testid="confirm-delete" onClick={async () => { if (await sessionReady()) await deleteAllData(); else await deleteEverything(); resetSettingsCache(); setDeleted(true); setConfirm(false); setTimeout(() => window.location.assign('/'), 1400); }}>Yes, delete</button>
              <button type="button" className="min-h-11 text-[15px] text-ink-soft" onClick={() => setConfirm(false)}>Keep it</button>
            </div>
          </div>
        )}
      </section>


      <section aria-label="Demo tools" className="rounded-[20px] border-2 border-dashed border-line-strong bg-card p-5" data-testid="demo-tools">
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

      {/* Near the end: it appears once the session is known, so the controls above it never move under a tap. */}
      {signedIn && (
        <section aria-label="What you agreed to" className="rounded-[20px] border border-line bg-card px-5 shadow-[var(--shadow-card)] md:px-7" data-testid="consent-settings">
          <h2 className="pt-5 font-display text-[20px] font-extrabold">What you agreed to</h2>
          <p className="text-small text-ink-soft">
            {consent ? `You chose on ${new Date(consent.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. Change any of it here; it applies straight away.` : 'You’ll be asked once, plainly, before anything optional is kept.'}
          </p>
          {row('Your treatment and answers', 'Needed — it’s what Thrivepal is. Delete it any time below.', <span className="text-[14px] font-bold text-ink-soft">Always on</span>)}
          {consent && CONSENT_ITEMS.map((it) => <div key={it.id} className="last:[&>div]:border-b-0">{row(it.title, it.body, <Toggle checked={consent[it.id]} onChange={(v) => setConsent(it.id, v)} label={it.title} testId={`privacy-consent-${it.id}`} />, `privacy-row-${it.id}`)}</div>)}
        </section>
      )}
      <div className="max-w-[400px]"><InkButton href="/">Done</InkButton></div>
    </div>
  );
}
