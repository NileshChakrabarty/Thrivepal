'use client';
// Your account: name, email, what's stored, password, sign out, delete account.
import { useAllowed } from '@/lib/data/consent';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Trophy } from 'lucide-react';
import { treatmentShort } from '@/content/catalog';
import { findProduct } from '@/content/products';
import { switchTreatment, useMyJourneys } from '@/lib/data/journey';
import { appNow, useSettings } from '@/lib/data/settings';
import { formatDate, weekOf } from '@/lib/utils/time';
import { useLiveQuery } from 'dexie-react-hooks';
import { useUser } from '@clerk/nextjs';
import { saveProfile, useSession } from '@/lib/auth/client';
import { db } from '@/lib/data/db';
import { onSession } from '@/lib/sync/client';
import { InkButton, MonoLabel, PageHeader } from '@/components/ui/base';
import { Spot } from '@/components/illustrations/Spots';
import { Avatar, AvatarPicker, avatarId, avatarValue } from '@/components/account/Avatar';
import { endSession } from '@/lib/auth/session';
import { ProductThumb } from '@/components/products/ProductThumb';

const field = 'min-h-[52px] w-full rounded-[18px] border border-line-strong bg-card px-5 text-[17px] text-ink focus:border-ink focus:outline-none';

export function Account() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { user: clerkUser } = useUser();
  const counts = useLiveQuery(async () => {
    const d = db();
    const [journeys, answers, photos] = await Promise.all([
      d.journeys.filter((j) => !j.isSample).count(),
      d.answers.filter((a) => !a.journeyId.startsWith('sample-')).count(),
      d.photos.filter((p) => !String(p.journeyId ?? '').startsWith('sample-')).count(),
    ]);
    return { journeys, answers, photos };
  }, []);
  const [name, setName] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const mine = useMyJourneys();
  const [standing, setStanding] = useState<{ members: number | null; weeks: number | null; top: number | null; optedOut?: boolean } | null>(null);
  const compareOk = useAllowed('compare', false);
  useEffect(() => {
    if (!session) return;
    // A moment's wait so a just-changed choice has reached the account before we ask.
    const t = setTimeout(() => fetch('/api/account/standing', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(setStanding).catch(() => {}), 800);
    return () => clearTimeout(t);
  }, [session, compareOk]);

  // Account-only page: signed out → straight to sign in, and back here after.
  useEffect(() => { if (!isPending && !session) router.replace('/sign-in?next=/account'); }, [isPending, session, router]);
  if (isPending) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  if (!session) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 pt-8" data-testid="account-signed-out">
        <h1 className="text-h1">Sign in to see your account.</h1>
        <InkButton href="/sign-in?next=/account">Sign in</InkButton>
      </div>
    );
  }
  const user = session.user;

  const saveAvatar = async (id: string) => {
    setAvatarMsg(null);
    const ok = clerkUser ? await saveProfile(clerkUser, { avatar: avatarValue(id) }).then(() => true, () => false) : false;
    setAvatarMsg(ok ? 'Avatar updated.' : 'That didn’t save. Try again.');
  };
  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!name?.trim()) return;
    const ok = clerkUser ? await saveProfile(clerkUser, { name: name.trim() }).then(() => true, () => false) : false;
    setSaved(ok ? 'Saved.' : 'That didn’t save. Try again.');
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return setPwMsg({ ok: false, text: 'Use at least 8 characters.' });
    const error = clerkUser ? await clerkUser.updatePassword({ currentPassword: pw.current, newPassword: pw.next, signOutOfOtherSessions: true }).then(() => null, (e: { errors?: { code?: string; longMessage?: string }[] }) => e?.errors?.[0] ?? {}) : {};
    setPwMsg(error
      ? { ok: false, text: error.code === 'form_password_incorrect' ? 'Your current password isn’t right.' : error.code === 'form_password_pwned' ? 'That password has appeared in a data leak. Pick another one.' : error.longMessage ?? 'That didn’t work. Try again.' }
      : { ok: true, text: 'Password changed. Other devices are signed out.' });
    if (!error) setPw({ current: '', next: '' });
  };
  const signOut = async () => {
    setBusy(true);
    await endSession('signed-out'); // sends anything unsynced, clears this device and every open tab
  };
  const deleteAccount = async () => {
    setBusy(true);
    const r = await fetch('/api/account', { method: 'DELETE' }).catch(() => null);
    if (!r?.ok) { setBusy(false); setSaved('That didn’t work. Try again.'); return; }
    try { sessionStorage.setItem('tp-explicit-signout', '1'); } catch {}
    await onSession(null);
    window.location.replace('/'); // a full load: Clerk drops the deleted session
  };

  return (
    <div className="flex w-full max-w-[860px] flex-col gap-6" data-testid="account">
      <PageHeader className="!pb-0" art={<Spot kind="calendar" className="size-28" />} eyebrow="You" title="Your account" sub={<>Signed in as <span className="break-all font-semibold text-ink" data-testid="account-email">{user.email}</span></>} />

      <MemberCard since={new Date(user.createdAt)} standing={standing} journeys={mine ?? []} />

      <section aria-label="Your treatments" className="flex flex-col gap-3" data-testid="account-treatments">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[22px] font-extrabold">Your treatments</h2>
          <Link href="/add" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[6px]" data-testid="account-add">+ Add a treatment</Link>
        </div>
        {(mine ?? []).length === 0 ? <p className="text-ink-soft">None yet. <Link href="/" className="font-semibold underline">Set one up</Link>.</p> : (
          <ul className="flex flex-col gap-2">
            {(mine ?? []).map((j, i) => (
              <li key={j.id} className="flex items-center gap-3">
                <ProductThumb journey={j} size={52} link className="!rounded-[14px]" />
                <Link href="/" onClick={() => switchTreatment(j.id)} className="tp-press flex min-w-0 flex-1 items-center justify-between gap-3 rounded-[20px] border border-line bg-card px-4 py-3 hover:border-ink">
                  <span className="min-w-0"><span className="discreet-hide block truncate font-bold">{treatmentShort(j, findProduct(j.productId))}</span><span className="discreet-only block font-bold">Treatment {i + 1}</span><span className="text-[14px] text-ink-soft">Started {formatDate(j.startDate)}</span></span>
                  <span className="shrink-0 rounded-full border border-ink/10 bg-marigold px-3 py-0.5 text-[14px] font-bold text-on-color">Week {weekOf(j.startDate, appNow())}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Stored in your account" className="rounded-[18px] border border-line bg-card p-5" data-testid="account-stored">
        <MonoLabel as="h2" className="mb-2">Stored in your account</MonoLabel>
        <p className="text-[16px]">{counts?.journeys ?? 0} treatment{counts?.journeys === 1 ? '' : 's'} · {counts?.answers ?? 0} answer{counts?.answers === 1 ? '' : 's'} · {counts?.photos ?? 0} photo{counts?.photos === 1 ? '' : 's'}. <Link href="/privacy" className="font-semibold underline underline-offset-4">Settings &amp; privacy</Link></p>
      </section>

      <section className="flex flex-col gap-3 rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" aria-label="Your avatar" data-testid="account-avatar">
        <div className="flex items-center gap-4">
          <Avatar image={user.image} name={user.name} size={56} />
          <div>
            <p className="text-[17px] font-bold">Your avatar</p>
            <p className="text-[14px] text-ink-soft">Shown as your profile picture. Only you see it.</p>
          </div>
        </div>
        <AvatarPicker value={avatarId(user.image)} onChange={saveAvatar} size={44} />
        {avatarMsg && <p role="status" className="font-semibold" data-testid="avatar-saved">{avatarMsg}</p>}
      </section>

      <form onSubmit={saveName} className="flex flex-col gap-3 rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] p-5 md:p-7">
        <label className="flex flex-col gap-1.5"><span className="text-[17px] font-bold">Your name</span>
          <input className={field} value={name ?? user.name} onChange={(e) => { setName(e.target.value); setSaved(null); }} autoComplete="name" data-testid="account-name" />
        </label>
        <div className="flex items-center gap-4">
          <InkButton type="submit" variant="outline" className="!w-auto" testId="save-name">Save name</InkButton>
          {saved && <p role="status" className="font-semibold" data-testid="saved">{saved}</p>}
        </div>
      </form>

      {!user.hasPassword ? (
        <section className="rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-7" data-testid="google-account">
          <p className="text-[17px] font-bold">You sign in with Google</p>
          <p className="mt-1 text-[15px] text-ink-soft">There’s no Thrivepal password to change. Your Google account keeps you signed in.</p>
        </section>
      ) : (
      <form onSubmit={changePassword} className="flex flex-col gap-3 rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)] p-5 md:p-7">
        <span className="text-[17px] font-bold">Change password</span>
        <label className="flex flex-col gap-1.5"><span className="text-[15px] font-semibold text-ink-soft">Current password</span>
          <input className={field} type={showPw ? 'text' : 'password'} value={pw.current} onChange={(e) => { setPw({ ...pw, current: e.target.value }); setPwMsg(null); }} autoComplete="current-password" />
        </label>
        <label className="flex flex-col gap-1.5"><span className="text-[15px] font-semibold text-ink-soft">New password</span>
          <input className={field} type={showPw ? 'text' : 'password'} value={pw.next} onChange={(e) => { setPw({ ...pw, next: e.target.value }); setPwMsg(null); }} autoComplete="new-password" aria-describedby="pw-rule" />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="pw-rule" className={pw.next && pw.next.length < 8 ? 'text-[14px] font-semibold text-tomato' : 'text-[14px] text-ink-soft'}>{pw.next.length >= 8 ? '✓ Long enough' : `At least 8 characters${pw.next ? ` · ${8 - pw.next.length} to go` : ''}`}</p>
          <button type="button" onClick={() => setShowPw((v) => !v)} className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-ink-soft hover:text-ink" aria-pressed={showPw}>{showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{showPw ? 'Hide' : 'Show'} passwords</button>
        </div>
        <InkButton type="submit" variant="outline" className="!w-auto self-start" disabled={!pw.current || pw.next.length < 8}>Change password</InkButton>
        {pwMsg && <p role="status" className={pwMsg.ok ? 'font-semibold' : 'font-semibold text-tomato'}>{pwMsg.text}</p>}
      </form>
      )}

      <section className="flex flex-col gap-3">
        <InkButton variant="outline" onClick={signOut} disabled={busy} testId="sign-out">Sign out</InkButton>
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 self-center font-semibold text-tomato underline underline-offset-[6px]" data-testid="delete-account">Delete my account</button>
        ) : (
          <div className="rounded-[18px] border-2 border-alert bg-alert-soft p-5 text-on-color" role="alertdialog" aria-label="Delete account">
            <p className="text-[17px] font-bold">Delete your account and everything in it?</p>
            <p className="mt-1 text-[15px]">Your answers, photos and voice notes are removed for good.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <InkButton tone="alert" onClick={deleteAccount} disabled={busy} className="!w-auto" testId="confirm-delete-account">Delete account</InkButton>
              <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-11 px-3 font-semibold underline underline-offset-4">Keep it</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** Why it's worth staying: how long he's been at it, and — once there are enough members to mean something —
 *  how that compares with other Thrivepal members. Never a claim about Man Matters' customers as a whole. */
function MemberCard({ since, standing, journeys }: { since: Date; standing: { members: number | null; weeks: number | null; top: number | null; optedOut?: boolean } | null; journeys: import('@/lib/types').Journey[] }) {
  const days = Math.max(1, Math.round((appNow().getTime() - since.getTime()) / 86_400_000));
  const longest = [...journeys].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const card = longest ? findProduct(longest.productId) : undefined;
  const weeks = longest ? weekOf(longest.startDate, appNow()) : 0;
  const { discreet } = useSettings();
  const named = (j: import('@/lib/types').Journey, c: import('@/lib/types').ProductCard) => (discreet ? 'your treatment' : treatmentShort(j, c));
  let line = 'Every week you stay with it is a week closer to knowing if it works.';
  if (standing?.top != null) line = `You’re in the top ${standing.top}% of Thrivepal members for sticking with a treatment.`;
  else if (longest && card) line = weeks >= card.judgeAtWeek
    ? `${weeks} weeks of ${named(longest, card)}. You’ve stayed long enough to judge it fairly — that’s the hard part done.`
    : `Week ${weeks} of ${named(longest, card)}. ${card.judgeAtWeek - weeks} more week${card.judgeAtWeek - weeks === 1 ? '' : 's'} to week ${card.judgeAtWeek}, when it’s fair to judge.`;
  return (
    <section className="tp-pop relative overflow-hidden rounded-[20px] border border-ink/10 bg-marigold p-5 text-on-color shadow-[var(--shadow-sticker)] md:p-7" aria-label="Your membership" data-testid="member-card">
      <div className="flex items-start gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full border border-ink/10 bg-card" aria-hidden="true"><Trophy size={26} strokeWidth={2.25} /></span>
        <div className="min-w-0">
          <p className="text-[14px] font-bold uppercase tracking-wide opacity-80">Member since {since.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · {days} day{days === 1 ? '' : 's'}</p>
          <p className="mt-1 font-display text-[19px] font-extrabold leading-6 md:text-[26px] md:leading-8" data-testid="member-line">{line}</p>
          {standing?.optedOut ? (
            <p className="mt-2 text-[14px] opacity-80" data-testid="compare-off">You chose not to be compared with other members. <Link href="/privacy" className="font-semibold underline underline-offset-4">Change that</Link></p>
          ) : standing?.top == null && standing && <p className="mt-2 text-[14px] opacity-80">Once more members join, you’ll see how you compare.</p>}
        </div>
      </div>
    </section>
  );
}
