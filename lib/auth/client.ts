'use client';
// Who is signed in, on the browser. Clerk owns the account (sign-up, sign-in, Google, password, session); this file
// gives the rest of the app the small shape it has always used: { user: { id, name, email, image } }.
// Name and avatar live in the Clerk user's unsafeMetadata ({ name, avatar }), set on the first screen after sign-up
// (components/account/ConsentGate) and on the account page. Google fills in a first name to start from.
import { useUser } from '@clerk/nextjs';
import type { UserResource } from '@clerk/nextjs/types';

export interface SessionUser { id: string; name: string; email: string; image: string | null; createdAt: Date; hasPassword: boolean }

type Meta = { name?: string; avatar?: string };
const meta = (u: UserResource) => (u.unsafeMetadata ?? {}) as Meta;

export function toSessionUser(u: UserResource): SessionUser {
  const email = u.primaryEmailAddress?.emailAddress ?? '';
  const m = meta(u);
  return {
    id: u.id,
    name: (m.name || u.fullName || u.firstName || email.split('@')[0] || '').trim(),
    email,
    image: m.avatar ?? null,
    createdAt: u.createdAt ?? new Date(),
    hasPassword: u.passwordEnabled,
  };
}

/** Has he told us what to call him and picked an avatar? (Set once, on the first screen after signing up.) */
export const hasProfile = (u: UserResource | null | undefined) => !!u && !!meta(u).name && !!meta(u).avatar;

/** The same shape the app used before Clerk: data is null when signed out; isPending until Clerk has loaded. */
export function useSession(): { data: { user: SessionUser } | null; isPending: boolean } {
  const { isLoaded, user } = useUser();
  return { data: user ? { user: toSessionUser(user) } : null, isPending: !isLoaded };
}

type ClerkGlobal = { loaded?: boolean; signOut?: (opts?: { redirectUrl?: string }) => Promise<unknown>; user?: UserResource | null };
const clerk = () => (typeof window === 'undefined' ? undefined : (window as unknown as { Clerk?: ClerkGlobal }).Clerk);

/** Is he signed in? Waits (up to 10 s) for Clerk to finish loading first, so an action tapped right after the page
 *  opens (delete, download) isn't taken for a signed-out one. */
export async function sessionReady(timeoutMs = 10_000): Promise<boolean> {
  const t0 = Date.now();
  while (!clerk()?.loaded && Date.now() - t0 < timeoutMs) await new Promise((r) => setTimeout(r, 100));
  return !!clerk()?.user;
}

/** Sign out of Clerk without navigating (the caller decides where he lands). Safe to call outside React. */
export async function clerkSignOut() {
  await clerk()?.signOut?.({ redirectUrl: undefined });
}

/** Save his name and/or avatar (avatar ids are stored as avatarValue(id), e.g. "avatar:mountain"). */
export async function saveProfile(u: UserResource, p: { name?: string; avatar?: string }) {
  const next: Meta = {};
  if (p.name !== undefined) next.name = p.name.trim();
  if (p.avatar !== undefined) next.avatar = p.avatar;
  await u.updateMetadata({ unsafeMetadata: next });
}
