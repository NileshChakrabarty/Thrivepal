'use client';
// Welcome (signed out), sign up and sign in — same card as setup: colour panel + one form, one primary action.
// The forms themselves are Clerk's (Google, email + password, email codes), styled to match; name and avatar are
// asked on the first screen after signing up (components/account/ConsentGate).
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { SignIn, SignUp } from '@clerk/nextjs';
import { StepArt } from '@/components/illustrations/brand';
import { Growth } from '@/components/illustrations/Spots';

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

/** Clerk's sign-in/up box, dressed as part of our card: our colours, fonts and corners; its own title hidden (ours is
 *  above it); Google first, then email. */
const appearance = {
  variables: {
    colorPrimary: 'var(--ink)',
    colorPrimaryForeground: 'var(--cream)',
    colorForeground: 'var(--ink)',
    colorMutedForeground: 'var(--ink-soft)',
    colorBackground: 'var(--card)',
    colorInput: 'var(--card)',
    colorInputForeground: 'var(--ink)',
    colorBorder: 'var(--line-strong)',
    colorDanger: 'var(--tomato)',
    colorRing: 'var(--marigold)',
    fontFamily: 'var(--font-jakarta), system-ui, sans-serif',
    fontSize: '16px',
    borderRadius: '14px',
  },
  // Clerk runs in development mode (production needs a custom domain); its "Development mode" label is hidden.
  options: { socialButtonsPlacement: 'top' as const, socialButtonsVariant: 'blockButton' as const, unsafe_disableDevelopmentModeWarnings: true },
  elements: {
    rootBox: '!w-full',
    cardBox: '!w-full !max-w-none !shadow-none !border-0 !rounded-none !bg-transparent',
    card: '!shadow-none !px-0 !pt-0 !pb-2 !bg-transparent !border-0',
    // Clerk's own heading is hidden only on the first step (our h1 says it); later steps keep it, e.g. "Verify your
    // email · Enter the code sent to …" — see .cl-signUp-start / .cl-signIn-start in globals.css.
    headerTitle: '!text-[22px] !font-extrabold !text-left',
    headerSubtitle: '!text-[15px] !text-left',
    header: '!items-start',
    otpCodeFieldInput: '!border !border-line-strong !bg-card !shadow-none',
    socialButtonsBlockButton: '!min-h-[52px] !rounded-full !border !border-line-strong !shadow-none !text-[16px] !font-bold',
    formButtonPrimary: '!min-h-[52px] !rounded-full !text-[17px] !font-bold !normal-case',
    formFieldInput: '!min-h-[50px] !text-[17px] !border !border-line-strong !shadow-none !rounded-[14px]',
    formFieldLabel: '!text-[15px] !font-bold',
    footer: '!bg-none !bg-transparent !px-0',
    footerAction: '!justify-start',
  },
};

const nextFrom = (q: URLSearchParams | null) => {
  const n = q?.get('next') ?? '/';
  return n.startsWith('/') && !n.startsWith('//') ? n : '/';
};

export { Welcome } from './Welcome';

export function SignUpScreen() {
  const q = useSearchParams();
  const next = nextFrom(q);
  return (
    <Card panel="bg-[#ffefcc]" art={2} testId="sign-up" reasons={['Every answer compared with your own first day', 'One straight answer — on track, too early, or see a doctor', 'Private: discreet mode, delete anything', 'Free. Not an official Man Matters product.']}>
      <h1 className="text-h1">Create your account.</h1>
      <p className="mt-2 mb-5 text-ink-soft">Your answers and photos stay with you, on any device. <Link href="/privacy-policy" target="_blank" className="font-semibold text-ink underline underline-offset-4">Privacy policy</Link></p>
      <SignUp routing="hash" signInUrl={`/sign-in${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} fallbackRedirectUrl={next} forceRedirectUrl={next} appearance={appearance} />
    </Card>
  );
}

// Why he's on the sign-in page, when it wasn't his choice.
const REASONS: Record<string, string> = {
  idle: 'You were signed out after 30 minutes without activity, to keep your notes private. Sign in to carry on.',
  expired: 'Your session has ended. Sign in again to see your treatments.',
  'other-tab': 'You signed out in another tab.',
};

export function SignInScreen() {
  const q = useSearchParams();
  const next = nextFrom(q);
  const why = REASONS[q?.get('reason') ?? ''];
  return (
    <Card panel="bg-mint" art={3} testId="sign-in">
      {why && <p className="mb-4 rounded-[14px] bg-[#ffefcc] px-4 py-3 text-[15px] font-semibold text-on-color" role="status" data-testid="signed-out-reason">{why}</p>}
      <h1 className="text-h1">Welcome back.</h1>
      <p className="mt-2 mb-5 text-ink-soft">Sign in to see your weeks and answers.</p>
      <SignIn routing="hash" signUpUrl={`/sign-up${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} fallbackRedirectUrl={next} forceRedirectUrl={next} appearance={appearance} />
    </Card>
  );
}
