'use client';
// Welcome (signed out), sign up and sign in — same card as setup: colour panel + one form, one primary action.
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { signIn, signUp } from '@/lib/auth/client';
import { StepArt } from '@/components/illustrations/brand';
import { Growth } from '@/components/illustrations/Spots';
import { InkButton } from '@/components/ui/base';
import { AvatarPicker, avatarValue } from '@/components/account/Avatar';
import { GoogleButton } from '@/components/account/GoogleButton';

function Card({ panel, art, children, testId, reasons }: { panel: string; art: 1 | 2 | 3 | 4; children: ReactNode; testId: string; reasons?: string[] }) {
  return (
    <div className="flex flex-1 items-start justify-center pt-2 md:pt-8" data-testid={testId}>
      <div className="tp-pop flex w-full max-w-[860px] flex-col overflow-hidden rounded-[24px] border border-line bg-card shadow-[var(--shadow-card)] md:min-h-[520px] md:flex-row">
        <div className={`flex items-center gap-4 px-5 py-4 text-on-color md:w-[38%] md:flex-col md:items-start md:justify-center md:gap-6 md:px-8 md:py-10 ${panel}`}>
          {reasons ? <Growth stage={4} className="size-16 shrink-0 md:size-36" /> : <StepArt step={art} className="size-16 md:size-32" />}
          {reasons && (
            <ul className="hidden flex-col gap-3 md:flex">
              {reasons.map((r) => (
                <li key={r} className="flex gap-2.5 text-[15px] font-semibold leading-5">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-card text-[12px] text-on-color" aria-hidden="true">✓</span>{r}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5 md:p-9">{children}</div>
      </div>
    </div>
  );
}

const field = 'min-h-[52px] w-full rounded-[18px] border border-line-strong bg-card px-5 text-[17px] text-ink placeholder:text-ink-soft focus:border-ink focus:outline-none';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] font-bold">{label}</span>
      {children}
    </label>
  );
}

const nextFrom = (q: URLSearchParams | null) => {
  const n = q?.get('next') ?? '/';
  return n.startsWith('/') && !n.startsWith('//') ? n : '/';
};

export { Welcome } from './Welcome';

export function SignUpScreen() {
  const router = useRouter();
  const q = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(false);
  const [avatar, setAvatar] = useState('mountain');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    if (!agree) return setError('Tick the box so we can keep your answers in your account.');
    setBusy(true);
    const { error: err } = await signUp.email({ name: name.trim(), email: email.trim(), password, image: avatarValue(avatar) });
    if (err) {
      setBusy(false);
      return setError(err.status === 429 ? 'Too many tries. Wait a minute and try again.' : err.code === 'USER_ALREADY_EXISTS' || err.status === 422 ? 'That email already has an account. Sign in instead.' : 'That didn’t work. Check your email and try again.');
    }
    router.replace(nextFrom(q));
  };

  return (
    <Card panel="bg-[#ffefcc]" art={2} testId="sign-up" reasons={['Every answer compared with your own first day', 'One straight answer — on track, too early, or see a doctor', 'Private: discreet mode, delete anything', 'Free. Not an official Man Matters product.']}>
      <h1 className="text-h1">Create your account.</h1>
      <p className="mt-2 text-ink-soft">Your answers and photos stay with you, on any device.</p>
      <div className="mt-6 flex flex-col gap-3"><GoogleButton next={nextFrom(q)} /></div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4" noValidate>
        <Field label="Your name"><input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required data-testid="name" /></Field>
        <div className="flex flex-col gap-2">
          <span className="flex items-center justify-between text-[15px] font-bold">Pick an avatar <span className="text-[13px] font-medium text-ink-soft">You can change it later</span></span>
          <AvatarPicker value={avatar} onChange={setAvatar} size={40} />
        </div>
        <Field label="Email"><input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required data-testid="email" /></Field>
        <Field label="Password"><input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" data-testid="password" /></Field>
        <label className="flex items-start gap-3 text-[15px] leading-6">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-5 accent-[var(--ink)]" data-testid="agree" />
          <span>Keep my treatment and answers in my account. I can delete them any time. <Link href="/privacy-policy" target="_blank" className="font-semibold underline underline-offset-4">Privacy policy</Link></span>
        </label>
        {error && <p className="font-semibold text-tomato" role="alert" data-testid="auth-error">{error}</p>}
        <InkButton type="submit" disabled={busy || !name.trim() || !email.trim() || !password} testId="sign-up-submit">{busy ? 'Creating…' : 'Create account'}</InkButton>
      </form>
      <p className="mt-6 text-[15px]">Already have one? <Link href={`/sign-in${q?.get('next') ? `?next=${encodeURIComponent(q.get('next')!)}` : ''}`} className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="to-sign-in">Sign in</Link></p>
    </Card>
  );
}

// Why he's on the sign-in page, when it wasn't his choice.
const REASONS: Record<string, string> = {
  idle: 'You were signed out after 30 minutes without activity, to keep your notes private. Sign in to carry on.',
  expired: 'Your session has ended. Sign in again to see your treatments.',
  'other-tab': 'You signed out in another tab.',
  google: 'Google sign-in didn’t finish. Try again, or use your email.',
};

/** Why Google sign-in stopped, in plain words (the code is kept so it can be reported). */
function googleWhy(code?: string | null) {
  if (code === 'access_denied') return 'Google sign-in was cancelled. Try again, or use your email.';
  if (code === 'account_not_linked') return 'This email already has a Thrivepal account. Sign in with your email and password below.';
  if (code === 'state_mismatch' || code === 'please_restart_the_process') return 'Google sign-in took too long or was opened in another browser. Please try again.';
  return `Google sign-in didn’t finish${code ? ` (${code.replace(/_/g, ' ')})` : ''}. Try again, or use your email.`;
}

export function SignInScreen() {
  const router = useRouter();
  const q = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    const { error: err } = await signIn.email({ email: email.trim(), password });
    if (err) {
      setBusy(false);
      return setError(err.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'That email and password don’t match.');
    }
    router.replace(nextFrom(q));
  };

  return (
    <Card panel="bg-mint" art={3} testId="sign-in">
      {REASONS[q?.get('reason') ?? ''] && <p className="mb-4 rounded-[14px] bg-[#ffefcc] px-4 py-3 text-[15px] font-semibold text-on-color" role="status" data-testid="signed-out-reason">{q?.get('reason') === 'google' ? googleWhy(q?.get('error')) : REASONS[q?.get('reason') ?? '']}</p>}
      <h1 className="text-h1">Welcome back.</h1>
      <p className="mt-2 text-ink-soft">Sign in to see your weeks and answers.</p>
      <div className="mt-6 flex flex-col gap-3"><GoogleButton next={nextFrom(q)} /></div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4" noValidate>
        <Field label="Email"><input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required data-testid="email" /></Field>
        <Field label="Password"><input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required data-testid="password" /></Field>
        {error && <p className="font-semibold text-tomato" role="alert" data-testid="auth-error">{error}</p>}
        <InkButton type="submit" disabled={busy || !email.trim() || !password} testId="sign-in-submit">{busy ? 'Signing in…' : 'Sign in'}</InkButton>
      </form>
      <p className="mt-6 text-[15px]">New here? <Link href={`/sign-up${q?.get('next') ? `?next=${encodeURIComponent(q.get('next')!)}` : ''}`} className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4" data-testid="to-sign-up">Create an account</Link></p>
    </Card>
  );
}
