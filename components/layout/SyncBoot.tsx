'use client';
// Starts sync whenever the session is known or changes (sign in, sign out, switch account). If the session ended
// on its own (expired on the server while he was away), this device is cleared and he goes to sign in, told why.
import { useEffect } from 'react';
import { useSession } from '@/lib/auth/client';
import { onSession } from '@/lib/sync/client';
import { takeExplicitSignOut } from '@/lib/auth/session';

export function SyncBoot() {
  const { data, isPending } = useSession();
  const uid = data?.user.id ?? null;
  useEffect(() => {
    if (isPending) return;
    void onSession(uid).then((r) => {
      if (r === 'wiped' && !takeExplicitSignOut()) {
        const next = window.location.pathname;
        window.location.replace(`/sign-in?reason=expired${next !== '/' ? `&next=${encodeURIComponent(next)}` : ''}`);
      }
    });
  }, [uid, isPending]);
  return null;
}
