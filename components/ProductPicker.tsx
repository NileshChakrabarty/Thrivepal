'use client';
// Pick your Man Matters product: the real catalogue with photos, by concern, with search.
// The first product shown for each guidance card also answers to `pick-<guide>` (tests and older links).
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { CATALOG, CONCERNS, type Concern, type Sku } from '@/content/catalog';
import { cx } from '@/components/primitives/base';

const PREVIEW = 6;

/** Order inside a concern: one of each kind first (the most common picks), then the rest. */
function ordered(items: Sku[]) {
  const seen = new Set<string>();
  const first: Sku[] = [], rest: Sku[] = [];
  for (const s of items) (seen.has(s.guide) ? rest : (seen.add(s.guide), first)).push(s);
  return [...first, ...rest];
}

export function ProductPicker({ onPick, owned = [] }: { onPick: (s: Sku) => void; owned?: string[] }) {
  const [q, setQ] = useState('');
  const [concern, setConcern] = useState<Concern | 'all'>('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const query = q.trim().toLowerCase();
  const groups = useMemo(() => CONCERNS
    .filter((c) => concern === 'all' || c.id === concern)
    .map((c) => ({ ...c, items: ordered(CATALOG.filter((s) => s.concern === c.id && (!query || s.name.toLowerCase().includes(query)))) }))
    .filter((g) => g.items.length), [concern, query]);
  const firstForGuide = new Set<string>();
  const testId = (s: Sku) => {
    if (firstForGuide.has(s.guide)) return `pick-sku-${s.id}`;
    firstForGuide.add(s.guide);
    return `pick-${s.guide}`;
  };

  return (
    <div className="flex flex-col gap-5" data-testid="product-tiles">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex min-h-12 flex-1 items-center gap-2.5 rounded-full border-2 border-line-strong bg-card px-4 focus-within:border-ink">
          <Search size={18} strokeWidth={2.25} aria-hidden="true" className="shrink-0 text-ink-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Man Matters products" aria-label="Search products" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" data-testid="product-search" />
        </label>
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Concern">
        {[{ id: 'all' as const, label: 'All' }, ...CONCERNS].map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={concern === c.id} onClick={() => setConcern(c.id)} className={cx('tp-press min-h-10 shrink-0 rounded-full border-2 px-4 text-[14px] font-bold', concern === c.id ? 'border-ink bg-ink text-cream' : 'border-line-strong bg-card text-ink')} data-testid={`concern-${c.id}`}>
            {c.label}
          </button>
        ))}
      </div>
      {groups.length === 0 && <p className="text-ink-soft" role="status">No product matches “{q}”. Try another word.</p>}
      {groups.map((g) => {
        const all = open[g.id] || !!query || concern !== 'all';
        const shown = all ? g.items : g.items.slice(0, PREVIEW);
        return (
          <section key={g.id} aria-label={g.label}>
            <h2 className="mb-3 flex items-baseline justify-between font-display text-[19px] font-extrabold">
              {g.label} <span className="text-[13px] font-semibold text-ink-soft">{g.items.length} products</span>
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shown.map((s) => {
                const mine = owned.includes(s.id);
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => onPick(s)} disabled={mine} data-testid={testId(s)} data-sku={s.id} className="tp-press group flex h-full w-full flex-col overflow-hidden rounded-[20px] border-2 border-ink bg-card text-left transition-transform enabled:hover:-translate-y-0.5 enabled:hover:shadow-[var(--shadow-sticker)] disabled:opacity-60">
                      <span className="relative block aspect-[4/3] w-full border-b-2 border-ink bg-[#eef3fb]">
                        <Image src={s.img} alt="" fill sizes="(min-width: 768px) 240px, 45vw" className="object-cover" />
                        {mine && <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2 py-0.5 text-[12px] font-bold text-on-color"><Check size={13} strokeWidth={3} aria-hidden="true" /> Added</span>}
                      </span>
                      <span className="flex flex-1 flex-col justify-between gap-1.5 p-3">
                        <span className="line-clamp-2 text-[14px] font-bold leading-[18px] text-ink md:text-[15px] md:leading-5">{s.name}</span>
                        <span className="text-[13px] font-semibold text-ink-soft">₹{s.price.toLocaleString('en-IN')}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!all && g.items.length > PREVIEW && (
              <button type="button" onClick={() => setOpen((o) => ({ ...o, [g.id]: true }))} className="mt-3 min-h-11 font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]" data-testid={`more-${g.id}`}>
                Show all {g.items.length}
              </button>
            )}
          </section>
        );
      })}
      <p className="text-[13px] text-ink-soft">Product photos and prices from manmatters.com. Skin and fitness products aren’t covered yet.</p>
    </div>
  );
}
