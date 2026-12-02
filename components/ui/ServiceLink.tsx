'use client';
// A Man Matters service, offered only where it is the natural next step for what he just heard — never an upsell.
// Opens manmatters.com in a new tab, tagged so Man Matters knows Thrivepal sent him (no personal data).
import { ExternalLink, FlaskConical, HelpCircle, MessageCircle, Microscope, BookOpen, ShieldCheck, Stethoscope } from 'lucide-react';
import { MM_SERVICES, serviceUrl, type MmService } from '@/content/catalog';
import { cx } from '@/components/ui/base';

const ICON: Record<MmService, typeof FlaskConical> = {
  doctors: Stethoscope,
  bloodTest: FlaskConical,
  hairTest: Microscope,
  contact: MessageCircle,
  help: HelpCircle,
  evidence: ShieldCheck,
  blog: BookOpen,
};

/** A card: why this helps him now (`why`), then what the service is, in Man Matters' own terms. */
export function ServiceLink({ service, from, why, cta, className }: { service: MmService; from: string; why: string; cta?: string; className?: string }) {
  const s = MM_SERVICES[service];
  const Icon = ICON[service];
  return (
    <a href={serviceUrl(service, from)} target="_blank" rel="noopener noreferrer" data-testid={`service-${service}`}
      className={cx('tp-press group flex items-start gap-4 rounded-[20px] border border-line bg-card p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-ink md:p-5', className)}>
      <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-sky text-on-color" aria-hidden="true"><Icon size={20} strokeWidth={2.25} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold leading-6">{why}</span>
        <span className="mt-0.5 block text-[14px] leading-5 text-ink-soft">{s.what}</span>
        <span className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-bold underline decoration-marigold decoration-2 underline-offset-4">
          {cta ?? `Open ${s.name}`} <ExternalLink size={14} strokeWidth={2.25} aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}

/** Small inline version for footers of a flow ("Order or refund question? …"). */
export function ServiceInline({ service, from, children, className }: { service: MmService; from: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={serviceUrl(service, from)} target="_blank" rel="noopener noreferrer" data-testid={`service-${service}`}
      className={cx('inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-ink-soft underline underline-offset-4 hover:text-ink', className)}>
      {children} <ExternalLink size={13} strokeWidth={2.25} aria-hidden="true" />
    </a>
  );
}
