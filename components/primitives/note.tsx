import type { ReactNode } from 'react';

/** Small bold label above a section ("Why", "When you started"). */
export function MonoLabel({ children, className, as: As = 'span', id }: { children: ReactNode; className?: string; as?: 'span' | 'p' | 'h2' | 'h3' | 'dt' | 'div'; id?: string }) {
  return (
    <As className={['label-mono text-ink-soft', className].filter(Boolean).join(' ')} id={id}>
      {children}
    </As>
  );
}
