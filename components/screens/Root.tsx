'use client';
// "/" — signed out: Welcome (or an example, which needs no account). Signed in: setup on first use, then Home.
import { useActiveJourney } from '@/lib/data/journey';
import { useSession } from '@/lib/auth/client';
import { useSyncState } from '@/lib/sync/client';
import { Thinking } from '@/components/ui/Thinking';
import { Home } from './Home';
import { Setup } from './Setup';
import { Welcome } from './Auth';

export function Root() {
  const { journey, loading } = useActiveJourney();
  const { data: session, isPending } = useSession();
  const sync = useSyncState();
  // Placeholders hold the page's height, so the footer doesn't jump when the content arrives (layout shift).
  if (loading) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  if (journey?.isSample) return <Home key={journey.id} />; // examples work without an account
  if (isPending) return <div className="min-h-[100dvh] flex-1" aria-busy="true" />;
  if (!session) return <Welcome />;
  // Wait for the account to load before offering setup (a returning user on a new device has a treatment).
  if (sync !== 'ready' && sync !== 'offline' && !journey) return <div className="mx-auto w-full max-w-[640px] pt-10" data-testid="loading-account"><Thinking line="Loading your account…" /></div>;
  return journey ? <Home key={journey.id} /> : <Setup />;
}
