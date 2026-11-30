'use client';
// Starts sync whenever the session is known or changes (sign in, sign out, switch account).
import { useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { onSession } from '@/lib/sync/client';

export function SyncBoot() {
  const { data, isPending } = useSession();
  const uid = data?.user.id ?? null;
  useEffect(() => {
    if (isPending) return;
    void onSession(uid);
  }, [uid, isPending]);
  return null;
}
