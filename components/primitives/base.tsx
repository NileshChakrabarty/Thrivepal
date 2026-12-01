'use client';
// Base primitives — DESIGN.md §5: big rounded shapes, flat solid colour, ink "sticker" shadow on key cards only.
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { romanize } from '@/lib/voice/romanize';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** White card. `sticker` lifts it with a soft shadow (the one card on a page he acts on). */
export function Sheet({
  children,
  sticker,
  className,
  as: As = 'div',
  ...rest
}: { children: ReactNode; sticker?: boolean; className?: string; as?: 'div' | 'section' | 'article' } & Omit<ComponentProps<'div'>, 'ref'>) {
  return (
    <As className={cx('rounded-[18px] bg-card', sticker ? 'sticker' : 'border border-line', className)} {...rest}>
      {children}
    </As>
  );
}

export { MonoLabel } from './note';

export function SerifQuote({ children, className, size = 'md' }: { children: ReactNode; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const s = size === 'lg' ? 'text-[22px] leading-[30px]' : size === 'sm' ? 'text-[16px] leading-[24px]' : 'text-[18px] leading-[27px]';
  return (
    <blockquote className={cx('font-medium text-ink', s, className)}>
      <span aria-hidden="true" className="font-display font-extrabold text-marigold">“</span>
      {typeof children === 'string' ? romanize(children) : children}
      <span aria-hidden="true" className="font-display font-extrabold text-marigold">”</span>
    </blockquote>
  );
}

export type Tone = 'marigold' | 'normal' | 'early' | 'doctor' | 'alert';
const TONE_BTN: Record<Tone, string> = {
  // The default action is ink: the one dark thing on the page is the thing to tap.
  marigold: 'bg-ink text-cream hover:bg-ink/90',
  normal: 'bg-normal text-on-color hover:brightness-95', // dark text: white on this green is 3.2:1 (QA-08)
  early: 'bg-early text-on-color hover:brightness-95',
  doctor: 'bg-doctor text-white hover:brightness-110',
  alert: 'bg-alert text-white hover:brightness-110',
};

type InkButtonProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'outline' | 'quiet';
  tone?: Tone;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
  testId?: string;
};

/** Pill button. Primary = solid colour block (marigold by default, or an answer colour). */
export function InkButton({ children, href, onClick, variant = 'primary', tone = 'marigold', className, disabled, type = 'button', ariaLabel, testId }: InkButtonProps) {
  const base =
    variant === 'quiet'
      ? 'inline-flex min-h-11 items-center gap-1.5 font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px] hover:decoration-teal'
      : cx(
          'tp-press flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-7 text-center text-[17px] font-bold leading-6',
          variant === 'primary' ? cx('border border-transparent shadow-[var(--shadow-card)]', TONE_BTN[tone]) : 'border border-line-strong bg-card text-ink hover:border-ink',
          disabled && 'pointer-events-none opacity-40',
        );
  if (href)
    return (
      <Link href={href} className={cx(base, className)} aria-label={ariaLabel} data-testid={testId}>
        {children}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cx(base, className)} aria-label={ariaLabel} data-testid={testId}>
      {children}
    </button>
  );
}
export const PrimaryButton = InkButton;

/** Pill chip, 52px tall (DESIGN §6.2). `sm` is a small tag. */
export function TextChip({
  children,
  selected,
  onClick,
  className,
  size = 'md',
  testId,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md';
  testId?: string;
}) {
  const cls = cx(
    'tp-press inline-flex items-center gap-1.5 rounded-full border font-semibold',
    size === 'sm' ? 'px-2.5 py-0.5 text-[12px]' : 'min-h-[46px] px-4 text-[15px]',
    selected ? 'border-ink bg-ink text-cream' : 'border-line bg-card text-ink',
    onClick && !selected && 'hover:border-ink/40 hover:bg-wash',
    className,
  );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls} aria-pressed={selected} data-testid={testId}>
        {children}
      </button>
    );
  return <span className={cls} data-testid={testId}>{children}</span>;
}

export { Wordmark } from './mark';

export function Toggle({ checked, onChange, label, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} data-testid={testId} className="relative inline-flex h-11 w-[56px] shrink-0 items-center">
      <span className={`absolute inset-x-0 h-[30px] rounded-full border border-ink/10 transition-colors ${checked ? 'bg-teal' : 'bg-card'}`} />
      <span className={`relative size-5 rounded-full border border-ink/10 transition-transform duration-200 ${checked ? 'translate-x-[30px] bg-white' : 'translate-x-[5px] bg-line-strong'}`} />
    </button>
  );
}

/** A big rounded option row (one tap = one choice). */
export function RuledOption({ children, onClick, selected, testId, hint }: { children: ReactNode; onClick: () => void; selected?: boolean; testId?: string; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-pressed={selected}
      className={cx(
        'tp-press mb-2.5 flex min-h-[56px] w-full items-center justify-between gap-4 rounded-[16px] border px-5 py-3 text-left text-[17px] font-semibold transition-colors',
        selected ? 'border-ink bg-ink text-cream' : 'border-line bg-card text-ink hover:border-ink/40 hover:bg-wash',
      )}
    >
      <span>{children}</span>
      {hint ? <span className="text-small shrink-0 text-ink-soft">{hint}</span> : <span aria-hidden="true" className="text-ink-soft">→</span>}
    </button>
  );
}

/** Every page opens the same way: a small label, one plain sentence, one line under it, and at most one action. */
export function PageHeader({ eyebrow, title, sub, action, art, className, testId }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; action?: ReactNode; art?: ReactNode; className?: string; testId?: string }) {
  return (
    <header className={cx('flex flex-col gap-4 pb-6 pt-2 md:flex-row md:items-end md:justify-between md:pb-8 md:pt-4', className)} data-testid={testId}>
      <div className="min-w-0 max-w-[720px]">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-h1 text-balance">{title}</h1>
        {sub && <p className="mt-2 text-[16px] leading-6 text-ink-soft md:text-[17px] md:leading-7">{sub}</p>}
      </div>
      {(action || art) && (
        <div className="flex shrink-0 items-end gap-5">
          {action}
          {art && <div className="tp-pop hidden md:block" style={{ ['--d' as string]: '120ms' }}>{art}</div>}
        </div>
      )}
    </header>
  );
}

/** One card anatomy everywhere: icon, label, title, a line, one action. */
export function Panel({ icon, tone = 'bg-wash', eyebrow, title, children, action, className, testId, as: As = 'section' }: { icon?: ReactNode; tone?: string; eyebrow?: string; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string; testId?: string; as?: 'section' | 'div' | 'li' }) {
  return (
    <As className={cx('flex flex-col gap-2 rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] md:p-6', className)} aria-label={eyebrow} data-testid={testId}>
      {(icon || eyebrow) && (
        <div className="flex items-center gap-3">
          {icon && <span className={cx('grid size-10 shrink-0 place-items-center rounded-[12px] text-on-color', tone)} aria-hidden="true">{icon}</span>}
          {eyebrow && <h2 className="eyebrow">{eyebrow}</h2>}
        </div>
      )}
      {title && <p className="mt-1 font-display text-[20px] font-bold leading-[26px]">{title}</p>}
      {children && <div className="text-[15px] leading-6 text-ink-soft">{children}</div>}
      {action && <div className="mt-auto pt-2">{action}</div>}
    </As>
  );
}

/** A text link with an arrow — the quiet second action. */
export function ArrowLink({ href, children, testId, onClick }: { href: string; children: ReactNode; testId?: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="group inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-ink" data-testid={testId}>
      <span className="underline decoration-marigold decoration-2 underline-offset-[6px]">{children}</span>
      <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
  );
}

export { cx };
