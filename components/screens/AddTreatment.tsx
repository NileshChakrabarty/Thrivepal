'use client';
// "/add": the same setup, for a second (third…) Man Matters product. Needs an account.
import { useSession } from '@/lib/auth-client';
import { InkButton } from '@/components/primitives/base';
import { Setup } from './Setup';

export function AddTreatment() {
  const { data: session, isPending } = useSession();
  if (isPending) return <div className="flex-1" aria-busy="true" />;
  if (!session) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 pt-8" data-testid="add-signed-out">
        <h1 className="text-h1">Sign in to add a treatment.</h1>
        <InkButton href="/sign-in?next=/add">Sign in</InkButton>
      </div>
    );
  }
  return <Setup adding />;
}
