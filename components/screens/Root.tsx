'use client';
// "/" opens straight into setup (first visit) or Home (returning, or viewing an example).
import { useActiveJourney } from '@/lib/journey';
import { Home } from './Home';
import { Setup } from './Setup';

export function Root() {
  const { journey, loading } = useActiveJourney();
  if (loading) return <div className="flex-1" aria-busy="true" />;
  return journey ? <Home key={journey.id} /> : <Setup />;
}
