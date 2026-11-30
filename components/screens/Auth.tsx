'use client';
// Welcome (signed out), sign up and sign in — same card as setup: colour panel + one form, one primary action.
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { signIn, signUp } from '@/lib/auth-client';
import { startSample } from '@/lib/journey';
import { StepArt } from '@/components/illustrations/brand';
import { InkButton } from '@/components/primitives/base';

function Card({ panel, art, children, testId }: { panel: string; art: 1 | 2 | 3 | 4; children: ReactNode; testId: string }) {
  return (
    <div className="flex flex-1 items-start justify-center pt-2 md:pt-8" data-testid={testId}>
      <div className="tp-pop flex w-full max-w-[760px] flex-col overflow-hidden rounded-[28px] border-2 border-ink bg-card md:min-h-[500px] md:flex-row">
        <div className={`flex items-center justify-center gap-4 border-b-2 border-ink px-5 py-4 text-on-color md:w-1/3 md:border-b-0 md:border-r-2 md:py-10 ${panel}`}>
          <StepArt step={art} className="size-16 md:size-32" />
        </div>
        <div className="flex flex-1 flex-col p-5 md:p-9">{children}</div>
      </div>
    </div>
  );
}

const field = 'min-h-[52px] w-full rounded-[18px] border-2 border-line-strong bg-card px-5 text-[17px] text-ink placeholder:text-ink-soft focus:border-ink focus:outline-none';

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

/** "/" when signed out. */
export function Welcome() {
  const [opening, setOpening] = useState(false);
  return (
    <Card panel="bg-marigold" art={1} testId="welcome">
      <h1 className="text-h1">Know if your treatment is working.</h1>
      <p className="mt-2 text-ink-soft">Ask any time. Get a straight answer for your week.</p>
      <div className="mt-8 flex flex-col gap-3">
        <InkButton href="/sign-up" testId="welcome-sign-up">Create a free account</InkButton>
        <InkButton href="/sign-in" variant="outline" testId="welcome-sign-in">I have an account</InkButton>
      </div>
      <div className="mt-auto pt-8">
        <button type="button" disabled={opening} onClick={async () => { setOpening(true); await startSample('kabir'); }} className="inline-flex min-h-11 items-center font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid="see-example">
          Just looking? See an example
        </button>
      </div>
    </Card>
  );
}

export function SignUpScreen() {
  const router = useRouter();
  const q = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters for your password.');
    if (!agree) return setError('Tick the box so we can keep your answers in your account.');
    setBusy(true);
    const { error: err } = await signUp.email({ name: name.trim(), email: email.trim(), password });
    if (err) {
      setBusy(false);
      return setError(err.status === 429 ? 'Too many tries. Wait a minute and try again.' : err.code === 'USER_ALREADY_EXISTS' || err.status === 422 ? 'That email already has an account. Sign in instead.' : 'That didn’t work. Check your email and try again.');
    }
    router.replace(nextFrom(q));
  };

  return (
    <Card panel="bg-sky" art={2} testId="sign-up">
      <h1 className="text-h1">Create your account.</h1>
      <p className="mt-2 text-ink-soft">Your answers and photos stay with you, on any device.</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
        <Field label="Your name"><input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required data-testid="name" /></Field>
        <Field label="Email"><input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required data-testid="email" /></Field>
        <Field label="Password"><input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" data-testid="password" /></Field>
        <label className="flex items-start gap-3 text-[15px] leading-6">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-5 accent-[var(--ink)]" data-testid="agree" />
          <span>Keep my answers, photos and voice notes in my account. I can delete them any time.</span>
        </label>
        {error && <p className="font-semibold text-tomato" role="alert" data-testid="auth-error">{error}</p>}
        <InkButton type="submit" disabled={busy || !name.trim() || !email.trim() || !password} testId="sign-up-submit">{busy ? 'Creating…' : 'Create account'}</InkButton>
      </form>
      <p className="mt-6 text-[15px]">Already have one? <Link href={`/sign-in${q?.get('next') ? `?next=${encodeURIComponent(q.get('next')!)}` : ''}`} className="font-semibold text-teal-ink underline underline-offset-4" data-testid="to-sign-in">Sign in</Link></p>
    </Card>
  );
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
      <h1 className="text-h1">Welcome back.</h1>
      <p className="mt-2 text-ink-soft">Sign in to see your weeks and answers.</p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
        <Field label="Email"><input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required data-testid="email" /></Field>
        <Field label="Password"><input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required data-testid="password" /></Field>
        {error && <p className="font-semibold text-tomato" role="alert" data-testid="auth-error">{error}</p>}
        <InkButton type="submit" disabled={busy || !email.trim() || !password} testId="sign-in-submit">{busy ? 'Signing in…' : 'Sign in'}</InkButton>
      </form>
      <p className="mt-6 text-[15px]">New here? <Link href={`/sign-up${q?.get('next') ? `?next=${encodeURIComponent(q.get('next')!)}` : ''}`} className="font-semibold text-teal-ink underline underline-offset-4" data-testid="to-sign-up">Create an account</Link></p>
    </Card>
  );
}
