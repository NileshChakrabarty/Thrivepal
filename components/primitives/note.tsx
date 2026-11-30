import type { ReactNode } from 'react';

export function MonoLabel({ children, className, as: As = 'span', id }: { children: ReactNode; className?: string; as?: 'span' | 'p' | 'h2' | 'h3' | 'dt' | 'div'; id?: string }) {
  return (
    <As className={['label-mono text-ink-soft', className].filter(Boolean).join(' ')} id={id}>
      {children}
    </As>
  );
}

/** Designer's annotation in the desktop margin column. */
export function MarginNote({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-l border-rule pl-4">
      <MonoLabel as="p" className="mb-2">{label}</MonoLabel>
      <p className="font-serif text-[18px] italic leading-[25px] text-ink-soft">{children}</p>
    </div>
  );
}
