'use client';
// Base primitives — DESIGN.md §11. Paper, ink, and nothing that shouts.
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Sheet({
  children,
  aged,
  className,
  as: As = 'div',
  ...rest
}: { children: ReactNode; aged?: boolean; className?: string; as?: 'div' | 'section' | 'article' } & Omit<ComponentProps<'div'>, 'ref'>) {
  return (
    <As
      className={cx(
        'rounded-[14px] border border-rule',
        aged ? 'bg-sheet-aged' : 'bg-sheet',
        'shadow-[0_1px_0_rgba(27,26,23,0.04)]',
        className,
      )}
      {...rest}
    >
      {children}
    </As>
  );
}

export function MonoLabel({ children, className, as: As = 'span', id }: { children: ReactNode; className?: string; as?: 'span' | 'p' | 'h2' | 'h3' | 'dt' | 'div'; id?: string }) {
  return (
    <As className={cx('label-mono text-ink-soft', className)} id={id}>
      {children}
    </As>
  );
}

export function SerifQuote({ children, className, size = 'md' }: { children: ReactNode; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const s = size === 'lg' ? 'text-[24px] leading-[30px]' : size === 'sm' ? 'text-[16px] leading-[21px]' : 'text-[19px] leading-[24px]';
  return (
    <blockquote className={cx('font-serif italic text-ink', s, className)}>
      <span aria-hidden="true">“</span>
      {children}
      <span aria-hidden="true">”</span>
    </blockquote>
  );
}

type InkButtonProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'outline' | 'quiet';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  ariaLabel?: string;
  testId?: string;
};

/** Full-width ink-outlined button with a serif label (primary actions). */
export function InkButton({ children, href, onClick, variant = 'primary', className, disabled, type = 'button', ariaLabel, testId }: InkButtonProps) {
  const base =
    variant === 'quiet'
      ? 'inline-flex min-h-11 items-center gap-1 text-[15px] text-kohl underline decoration-rule-strong decoration-1 underline-offset-[5px] hover:decoration-kohl'
      : cx(
          'flex min-h-[52px] w-full items-center justify-center rounded-full px-6 text-center font-serif text-[20px] leading-6 transition-colors duration-200',
          variant === 'primary'
            ? 'border-[1.5px] border-kohl bg-kohl text-sheet hover:bg-transparent hover:text-kohl'
            : 'border border-ink/70 text-ink hover:border-kohl hover:text-kohl',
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

/** Handwritten-style tag: mono text in a thin outlined pill. */
export function TextChip({
  children,
  selected,
  onClick,
  onRemove,
  className,
  size = 'md',
  testId,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
  size?: 'sm' | 'md';
  testId?: string;
}) {
  const cls = cx(
    'inline-flex items-center gap-1.5 rounded-full border transition-colors duration-200',
    size === 'sm' ? 'px-2.5 py-[3px] font-mono text-[11px] leading-[14px] tracking-[0.02em]' : 'min-h-11 px-4 text-[15px]',
    selected ? 'border-kohl bg-kohl text-sheet' : 'border-rule-strong text-ink',
    onClick && !selected && 'hover:border-kohl hover:text-kohl',
    className,
  );
  const inner = (
    <>
      <span>{children}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${typeof children === 'string' ? children : 'tag'}`}
          className="-mr-1 grid size-6 place-items-center rounded-full text-ink-soft hover:text-kohl"
        >
          ×
        </button>
      )}
    </>
  );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls} aria-pressed={selected} data-testid={testId}>
        {inner}
      </button>
    );
  return (
    <span className={cls} data-testid={testId}>
      {inner}
    </span>
  );
}

/** then → now: left outlined (then), right filled in kohl (now), joined by a line. */
export function ThenNowMark({ size = 28, drawing = false, className, title }: { size?: number; drawing?: boolean; className?: string; title?: string }) {
  const reduce = useReducedMotion();
  const w = size * 2;
  return (
    <svg width={w} height={size} viewBox="0 0 56 28" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle cx="8" cy="14" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {drawing && !reduce ? (
        <motion.line
          x1="14"
          y1="14"
          x2="42"
          y2="14"
          stroke="currentColor"
          strokeWidth="1.2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: [0, 1, 1, 0] }}
          transition={{ duration: 2.6, times: [0, 0.6, 0.85, 1], repeat: Infinity, ease: [0.2, 0.7, 0.2, 1] }}
        />
      ) : (
        <line x1="14" y1="14" x2="42" y2="14" stroke="currentColor" strokeWidth="1.2" />
      )}
      <circle cx="48" cy="14" r="5.5" fill="var(--kohl)" stroke="var(--kohl)" strokeWidth="1.5" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-ink', className)}>
      <ThenNowMark size={11} />
      <span className="font-serif text-[22px] leading-none tracking-[-0.01em]">thrivepal</span>
    </span>
  );
}

/** Designer's annotation in the desktop margin column. */
export function MarginNote({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-l border-rule pl-4">
      <MonoLabel as="p" className="mb-2">
        {label}
      </MonoLabel>
      <p className="font-serif text-[18px] italic leading-[25px] text-ink-soft">{children}</p>
    </div>
  );
}

/** A thin rule that draws left → right on first view. */
export function InkRule({ className, delay = 0 }: { className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg className={cx('block h-px w-full overflow-visible', className)} preserveAspectRatio="none" viewBox="0 0 100 1" aria-hidden="true">
      <motion.line
        x1="0"
        y1="0.5"
        x2="100"
        y2="0.5"
        stroke="var(--rule)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.32, delay, ease: [0.2, 0.7, 0.2, 1] }}
      />
    </svg>
  );
}

export function StepTicks({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-3" aria-label={`Step ${current} of ${total}`}>
      <span className="label-mono text-ink">
        {String(current).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
      <span className="flex items-end gap-[6px]" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cx('w-px transition-all duration-300', i < current ? 'h-4 bg-ink' : 'h-2.5 bg-rule-strong', i === current - 1 && 'w-[2px] bg-kohl')}
          />
        ))}
      </span>
    </div>
  );
}

/** Ruled rows — options set like a form on paper (stop flow, rumour list). */
export function RuledOption({ children, onClick, selected, testId, hint }: { children: ReactNode; onClick: () => void; selected?: boolean; testId?: string; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-pressed={selected}
      className={cx(
        'group flex min-h-[56px] w-full items-baseline justify-between gap-4 border-b border-rule py-3.5 text-left transition-colors',
        selected ? 'text-kohl' : 'text-ink hover:text-kohl',
      )}
    >
      <span className="font-serif text-[21px] leading-[26px]">{children}</span>
      {hint ? <span className="label-mono shrink-0 text-ink-soft">{hint}</span> : <span aria-hidden="true" className="text-ink-soft transition-transform group-hover:translate-x-0.5">→</span>}
    </button>
  );
}

export function Disclosure({ summary, children, testId }: { summary: string; children: ReactNode; testId?: string }) {
  return (
    <details className="group" data-testid={testId}>
      <summary className="label-mono flex min-h-11 cursor-pointer list-none items-center gap-2 text-ink-soft hover:text-kohl [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">
          ›
        </span>
        {summary}
      </summary>
      <div className="pb-2 pl-4 text-small text-ink-soft">{children}</div>
    </details>
  );
}

export { cx };
