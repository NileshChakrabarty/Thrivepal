'use client';
// Base primitives — DESIGN.md §5: big rounded shapes, flat solid colour, ink "sticker" shadow on key cards only.
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** White card, 28px corners. `sticker` adds the 2px ink outline + 4px offset shadow (question & answer cards only). */
export function Sheet({
  children,
  sticker,
  className,
  as: As = 'div',
  ...rest
}: { children: ReactNode; sticker?: boolean; className?: string; as?: 'div' | 'section' | 'article' } & Omit<ComponentProps<'div'>, 'ref'>) {
  return (
    <As className={cx('rounded-[28px] bg-card', sticker ? 'sticker' : 'border border-line', className)} {...rest}>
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
      {children}
      <span aria-hidden="true" className="font-display font-extrabold text-marigold">”</span>
    </blockquote>
  );
}

export type Tone = 'marigold' | 'normal' | 'early' | 'doctor' | 'alert';
const TONE_BTN: Record<Tone, string> = {
  marigold: 'bg-marigold text-on-color hover:shadow-[var(--shadow-sticker)]',
  normal: 'bg-normal text-on-color hover:shadow-[var(--shadow-sticker)]', // dark text: white on this green is 3.2:1 (QA-08)
  early: 'bg-early text-on-color hover:shadow-[var(--shadow-sticker)]',
  doctor: 'bg-doctor text-white hover:shadow-[var(--shadow-sticker)]',
  alert: 'bg-alert text-white hover:shadow-[var(--shadow-sticker)]',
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
          'tp-press flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-7 text-center text-[18px] font-bold leading-6',
          variant === 'primary' ? cx('border-2 border-ink', TONE_BTN[tone]) : 'border-2 border-ink bg-card text-ink hover:bg-cream',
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
    'tp-press inline-flex items-center gap-1.5 rounded-full border-2 font-semibold',
    size === 'sm' ? 'px-2.5 py-0.5 text-[12px]' : 'min-h-[52px] px-5 text-[16px]',
    selected ? 'border-ink bg-ink text-cream' : 'border-line-strong bg-card text-ink',
    onClick && !selected && 'hover:border-ink',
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
      <span className={`absolute inset-x-0 h-[30px] rounded-full border-2 border-ink transition-colors ${checked ? 'bg-teal' : 'bg-card'}`} />
      <span className={`relative size-5 rounded-full border-2 border-ink transition-transform duration-200 ${checked ? 'translate-x-[30px] bg-white' : 'translate-x-[5px] bg-line-strong'}`} />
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
        'tp-press mb-2.5 flex min-h-[56px] w-full items-center justify-between gap-4 rounded-full border-2 px-6 py-3 text-left text-[17px] font-semibold transition-colors',
        selected ? 'border-ink bg-ink text-cream' : 'border-line-strong bg-card text-ink hover:border-ink',
      )}
    >
      <span>{children}</span>
      {hint ? <span className="text-small shrink-0 text-ink-soft">{hint}</span> : <span aria-hidden="true" className="text-ink-soft">→</span>}
    </button>
  );
}

export { cx };
