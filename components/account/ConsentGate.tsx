'use client';
// The one conscious choice, asked once right after his account exists (email or Google), and once for members who
// joined before it existed. Nothing optional is pre-ticked: he turns on what he wants. Pages that explain what we
// keep (About, Settings & privacy) stay readable so he can look before he agrees.
import { useState, type FormEvent, type ReactNode } from 'react';
import { useUser } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Bell, Camera, Check, Lock, Mic, Users } from 'lucide-react';
import { hasProfile, saveProfile, useSession } from '@/lib/auth/client';
import { AvatarPicker, avatarValue } from '@/components/account/Avatar';
import { useSyncState } from '@/lib/sync/client';
import { endSession } from '@/lib/auth/session';
import { CONSENT_ITEMS, saveConsent, useConsent, type ConsentChoice } from '@/lib/data/consent';
import { InkButton, Toggle } from '@/components/ui/base';

const OPEN_PATHS = ['/about', '/privacy', '/sign-in', '/sign-up'];
const ICONS: Record<ConsentChoice, ReactNode> = {
  photos: <Camera size={18} strokeWidth={2.25} />,
  voice: <Mic size={18} strokeWidth={2.25} />,
  reminders: <Bell size={18} strokeWidth={2.25} />,
  compare: <Users size={18} strokeWidth={2.25} />,
};

/** Loaded lazily by the frame; when he hasn't chosen yet it covers the page (the page stays server-rendered under it). */
export function ConsentGate() {
  const { data: session } = useSession();
  const sync = useSyncState();
  const consent = useConsent();
  const path = usePathname();
  // Only once his account's saved choices have loaded, so a member who already chose is never asked again.
  const { user } = useUser();
  const open = !!session && !OPEN_PATHS.some((p) => path?.startsWith(p));
  // First: what to call him (Clerk only asks for an email; Google gives a first name to start from).
  if (open && user && !hasProfile(user)) {
    return (
      <div className="fixed inset-0 z-[60] overflow-y-auto bg-cream px-5 md:px-8" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <ProfileStep />
      </div>
    );
  }
  // Then the one conscious choice — only once his account's saved choices have loaded, so a member who already
  // chose is never asked again.
  const ask = open && !consent && sync === 'ready';
  if (!ask) return null;
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-cream px-5 md:px-8" role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <ConsentStep />
    </div>
  );
}

/** Name and avatar, once, right after the account exists. */
function ProfileStep() {
  const { user } = useUser();
  // A real name only (Google gives one); never the start of his email address.
  const [name, setName] = useState(() => (user?.fullName || user?.firstName || '').trim());
  const [avatar, setAvatar] = useState('mountain');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim() || busy) return;
    setBusy(true); setError(false);
    const ok = await saveProfile(user, { name, avatar: avatarValue(avatar) }).then(() => true, () => false);
    setBusy(false);
    if (!ok) setError(true);
  };
  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-[560px] flex-col gap-5 py-8 md:py-14" data-testid="profile">
      <div>
        <p className="eyebrow mb-2">Welcome</p>
        <h1 id="profile-title" className="text-h1 text-balance">What should we call you?</h1>
        <p className="mt-2 text-[16px] leading-6 text-ink-soft md:text-[17px] md:leading-7">Just for this app. Only you see it.</p>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-bold">Your name</span>
        <input className="min-h-[52px] w-full rounded-[18px] border border-line-strong bg-card px-5 text-[17px] text-ink focus:border-ink focus:outline-none" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" autoFocus required data-testid="name" />
      </label>
      <div className="flex flex-col gap-2">
        <span className="flex items-center justify-between text-[15px] font-bold">Pick an avatar <span className="text-[13px] font-medium text-ink-soft">You can change it later</span></span>
        <AvatarPicker value={avatar} onChange={setAvatar} size={44} />
      </div>
      {error && <p className="font-semibold text-tomato" role="alert">That didn’t save. Try again.</p>}
      <InkButton type="submit" disabled={busy || !name.trim()} testId="profile-continue">{busy ? 'Saving…' : 'Continue'}</InkButton>
    </form>
  );
}

export function ConsentStep() {
  const [choices, setChoices] = useState<Record<ConsentChoice, boolean>>({ photos: false, voice: false, reminders: false, compare: false });
  const all = Object.values(choices).every(Boolean);
  return (
    <section className="mx-auto w-full max-w-[680px] py-8 md:py-14" data-testid="consent">
      <p className="eyebrow mb-2">Before we start</p>
      <h1 id="consent-title" className="text-h1 text-balance">What may Thrivepal keep, and do for you?</h1>
      <p className="mt-2 text-[16px] leading-6 text-ink-soft md:text-[17px] md:leading-7">
        Your choice, and you can change any of it later in Settings &amp; privacy. Nothing is sold or shared with Man Matters. To answer you, your words or photo go to our AI providers and straight back.
      </p>

      <div className="mt-6 flex gap-3 rounded-[20px] border border-line bg-wash p-5" data-testid="consent-core">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-ink text-paper" aria-hidden="true"><Lock size={18} strokeWidth={2.25} /></span>
        <div>
          <p className="text-[17px] font-bold">Needed: your treatment and your answers</p>
          <p className="text-small text-ink-soft">The product, the day you started, how things looked when you started, and what you ask. Kept in your account so it’s there on any device. Without this Thrivepal can’t tell you if this week is normal for you.</p>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <h2 className="eyebrow">Your choice</h2>
        <button type="button" className="min-h-11 text-[14px] font-semibold underline decoration-marigold decoration-2 underline-offset-4" onClick={() => setChoices({ photos: !all, voice: !all, reminders: !all, compare: !all })} data-testid="consent-all">
          {all ? 'Turn all off' : 'Turn all on'}
        </button>
      </div>
      <ul className="mt-1 flex flex-col">
        {CONSENT_ITEMS.map((it) => (
          <li key={it.id} className="flex min-h-[72px] items-center justify-between gap-4 border-b-2 border-line py-4">
            <span className="flex gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] bg-wash text-ink" aria-hidden="true">{ICONS[it.id]}</span>
              <span><span className="block text-[17px] font-bold">{it.title}</span><span className="text-small text-ink-soft">{it.body}</span></span>
            </span>
            <Toggle checked={choices[it.id]} onChange={(v) => setChoices((c) => ({ ...c, [it.id]: v }))} label={it.title} testId={`consent-${it.id}`} />
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-auto sm:min-w-[260px]">
          <InkButton onClick={() => saveConsent(choices)} testId="consent-agree"><Check size={18} strokeWidth={2.75} aria-hidden="true" /> I agree, continue</InkButton>
        </div>
        <button type="button" className="min-h-11 px-2 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink" onClick={() => void endSession('signed-out')} data-testid="consent-decline">
          I don’t agree — sign me out
        </button>
      </div>
      <p className="mt-4 text-small text-ink-soft">
        Read exactly what’s kept on <Link href="/privacy" className="font-semibold text-ink underline underline-offset-4">Settings &amp; privacy</Link> and <Link href="/about" className="font-semibold text-ink underline underline-offset-4">About</Link>.
      </p>
    </section>
  );
}
