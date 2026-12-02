import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/base';

export const metadata: Metadata = { title: 'Privacy policy', description: 'What Thrivepal keeps, why, who processes it, and how to delete it.' };

const UPDATED = '3 December 2026';

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: 'Who we are',
    body: <>Thrivepal is a concept built for the Mosaic Fellowship by Nilesh. It is not an official Man Matters (Mosaic Wellness) product, and it doesn’t sell or prescribe anything. It tells people on a treatment whether what they’re seeing is normal for their week, compared with when they started.</>,
  },
  {
    title: 'What we keep, and why',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>Your account:</b> name, email and password (stored hashed), or — if you use Google — the name, email and profile picture Google shares. Used to sign you in.</li>
        <li><b>Your treatment and answers</b> (always, it’s what the service is): the product, the date you started, what you told us when you started, your questions and the answers you got.</li>
        <li><b>Only if you turn them on:</b> photos you take, voice notes, calendar reminders, and being counted (as a number of weeks, never by name) when members compare how long they’ve stuck with a treatment.</li>
        <li><b>Settings:</b> theme, discreet mode, read-aloud, and what you agreed to and when.</li>
      </ul>
    ),
  },
  {
    title: 'What we don’t do',
    body: <>No ads, no tracking or analytics cookies, no selling or sharing your data with Man Matters or anyone else. Links to manmatters.com carry a tag saying Thrivepal sent you — never anything about you.</>,
  },
  {
    title: 'Who processes it',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>Storage:</b> Neon (database) and Vercel (hosting and private file storage for photos and voice notes). Photos are shown only to you, after you sign in.</li>
        <li><b>Answers:</b> when you ask, your words or photo are sent to AI providers (Google, Groq, OpenRouter, Sarvam) to read them and word the answer, then come straight back. Whether it’s normal, too early or time for a doctor is decided by fixed rules, not the AI.</li>
        <li><b>Google sign-in:</b> if you choose it, Google confirms who you are. We ask only for your name, email and picture. We never access your Google Calendar, Drive or anything else — “Remind me” just opens Google Calendar with the event filled in for you to save.</li>
      </ul>
    ),
  },
  {
    title: 'Your control',
    body: <>In <Link href="/privacy" className="font-semibold underline underline-offset-4">Settings &amp; privacy</Link> you can change what you agreed to, download everything as a file, and delete all your data; in Your account you can delete the account itself. Deleting removes it from our database and file storage. Sessions end after 30 minutes of inactivity and after 12 hours at most.</>,
  },
  {
    title: 'Not medical advice',
    body: <>Thrivepal explains what’s usual for your week of treatment. It doesn’t diagnose or prescribe. If something worries you, talk to a doctor. In an emergency, call 112.</>,
  },
  {
    title: 'Changes',
    body: <>If this policy changes in a way that matters, you’ll be asked again before anything new is kept.</>,
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="flex w-full max-w-[760px] flex-col gap-6 pb-8" data-testid="privacy-policy">
      <PageHeader className="!pb-0" eyebrow={`Updated ${UPDATED}`} title="Privacy policy" sub="Plainly: what Thrivepal keeps, why, who handles it, and how you delete it." />
      {SECTIONS.map((s) => (
        <section key={s.title} className="rounded-[20px] border border-line bg-card p-5 text-[15px] leading-6 shadow-[var(--shadow-card)] md:p-6">
          <h2 className="mb-2 font-display text-[19px] font-extrabold">{s.title}</h2>
          {s.body}
        </section>
      ))}
    </div>
  );
}
