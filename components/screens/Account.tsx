'use client';
// Your account: name, email, what's stored, password, sign out, delete account.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { authClient, useSession } from '@/lib/auth-client';
import { db } from '@/lib/db';
import { flush, onSession } from '@/lib/sync/client';
import { InkButton, MonoLabel } from '@/components/primitives/base';

const field = 'min-h-[52px] w-full rounded-[18px] border-2 border-line-strong bg-card px-5 text-[17px] text-ink focus:border-ink focus:outline-none';

export function Account() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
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
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (isPending) return <div className="flex-1" aria-busy="true" />;
  if (!session) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 pt-8" data-testid="account-signed-out">
        <h1 className="text-h1">Sign in to see your account.</h1>
        <InkButton href="/sign-in?next=/account">Sign in</InkButton>
      </div>
    );
  }
  const user = session.user;

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!name?.trim()) return;
    const { error } = await authClient.updateUser({ name: name.trim() });
    setSaved(error ? 'That didn’t save. Try again.' : 'Saved.');
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return setPwMsg({ ok: false, text: 'Use at least 8 characters.' });
    const { error } = await authClient.changePassword({ currentPassword: pw.current, newPassword: pw.next, revokeOtherSessions: true });
    setPwMsg(error ? { ok: false, text: 'Your current password isn’t right.' } : { ok: true, text: 'Password changed. Other devices are signed out.' });
    if (!error) setPw({ current: '', next: '' });
  };
  const signOut = async () => {
    setBusy(true);
    await flush(); // send anything still waiting before this device is cleared
    await authClient.signOut();
    await onSession(null);
    router.replace('/');
  };
  const deleteAccount = async () => {
    setBusy(true);
    const { error } = await authClient.deleteUser();
    if (error) { setBusy(false); setSaved('That didn’t work. Try again.'); return; }
    await onSession(null);
    router.replace('/');
  };

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8 pt-4 md:pt-8" data-testid="account">
      <header>
        <h1 className="text-h1">Your account</h1>
        <p className="mt-2 text-ink-soft">Signed in as <span className="font-semibold text-ink" data-testid="account-email">{user.email}</span></p>
      </header>

      <section aria-label="Stored in your account" className="rounded-[28px] border-2 border-ink bg-sky p-5 text-on-color md:p-7" data-testid="account-stored">
        <MonoLabel as="h2" className="mb-2 !text-on-color">Stored in your account</MonoLabel>
        <ul className="flex flex-col gap-1 text-[16px] font-medium leading-6">
          <li>— treatments: {counts?.journeys ?? 0}</li>
          <li>— answers: {counts?.answers ?? 0}</li>
          <li>— photos: {counts?.photos ?? 0}</li>
        </ul>
        <p className="mt-3 text-[15px]">Member since {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. <Link href="/privacy" className="font-semibold underline underline-offset-4">Settings &amp; privacy</Link></p>
      </section>

      <form onSubmit={saveName} className="flex flex-col gap-3 rounded-[28px] border-2 border-line bg-card p-5 md:p-7">
        <label className="flex flex-col gap-1.5"><span className="text-[17px] font-bold">Your name</span>
          <input className={field} value={name ?? user.name} onChange={(e) => { setName(e.target.value); setSaved(null); }} autoComplete="name" data-testid="account-name" />
        </label>
        <div className="flex items-center gap-4">
          <InkButton type="submit" variant="outline" className="!w-auto" testId="save-name">Save name</InkButton>
          {saved && <p role="status" className="font-semibold" data-testid="saved">{saved}</p>}
        </div>
      </form>

      <form onSubmit={changePassword} className="flex flex-col gap-3 rounded-[28px] border-2 border-line bg-card p-5 md:p-7">
        <span className="text-[17px] font-bold">Change password</span>
        <input className={field} type="password" placeholder="Current password" aria-label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
        <input className={field} type="password" placeholder="New password (8+ characters)" aria-label="New password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
        <InkButton type="submit" variant="outline" className="!w-auto self-start" disabled={!pw.current || !pw.next}>Change password</InkButton>
        {pwMsg && <p role="status" className={pwMsg.ok ? 'font-semibold' : 'font-semibold text-tomato'}>{pwMsg.text}</p>}
      </form>

      <section className="flex flex-col gap-3">
        <InkButton variant="outline" onClick={signOut} disabled={busy} testId="sign-out">Sign out</InkButton>
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 self-center font-semibold text-tomato underline underline-offset-[6px]" data-testid="delete-account">Delete my account</button>
        ) : (
          <div className="rounded-[24px] border-2 border-alert bg-alert-soft p-5 text-on-color" role="alertdialog" aria-label="Delete account">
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
