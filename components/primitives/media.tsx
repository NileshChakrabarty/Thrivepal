'use client';
// PlayStrip (his day-one voice as ink ticks) + ContactSheet frames — DESIGN §6.1, §6.5.
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { PhotoRef } from '@/lib/types';
import { getBlobUrl } from '@/lib/db';
import { IllustrationView } from '@/components/illustrations';
import { useSettings } from '@/lib/settings';
import { cx } from './base';

export function Waveform({ ticks, progress = 0, className, height = 28 }: { ticks: number[]; progress?: number; className?: string; height?: number }) {
  const w = ticks.length * 4;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className={cx('block', className)} style={{ height }} preserveAspectRatio="none" aria-hidden="true">
      {ticks.map((t, i) => {
        const h = Math.max(2, t * (height - 4));
        const played = i / ticks.length < progress;
        return (
          <line
            key={i}
            x1={i * 4 + 2}
            x2={i * 4 + 2}
            y1={(height - h) / 2}
            y2={(height + h) / 2}
            stroke={played ? 'var(--kohl)' : 'var(--ink)'}
            strokeOpacity={played ? 1 : 0.55}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

/** ▶ + waveform. Plays a static src or a locally stored blob. */
export function PlayStrip({
  ticks,
  src,
  blobId,
  label = 'Play your day one',
  sample,
  testId,
}: {
  ticks: number[];
  src?: string;
  blobId?: string;
  label?: string;
  sample?: boolean;
  testId?: string;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [url, setUrl] = useState<string | undefined>(src);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let revoke: string | undefined;
    if (!src && blobId) getBlobUrl(blobId).then((u) => { revoke = u; setUrl(u); });
    return () => { if (revoke) URL.revokeObjectURL(revoke); audio.current?.pause(); };
  }, [src, blobId]);

  if (!url) return null;

  const toggle = () => {
    if (!audio.current) {
      const a = new Audio(url);
      a.ontimeupdate = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
      a.onended = () => { setPlaying(false); setProgress(0); };
      audio.current = a;
    }
    if (playing) { audio.current.pause(); setPlaying(false); }
    else { audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  };

  return (
    <div>
      <button type="button" onClick={toggle} data-testid={testId} className="group flex min-h-11 w-full items-center gap-2.5 text-left" aria-label={playing ? 'Pause' : label}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/60 text-ink transition-colors group-hover:border-kohl group-hover:text-kohl">
          {playing ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} className="translate-x-px" />}
        </span>
        <Waveform ticks={ticks} progress={progress} className="min-w-0 flex-1" />
      </button>
      {sample && <p className="label-mono mt-1 text-[10px] text-ink-soft">sample voice</p>}
    </div>
  );
}

/** One frame on the contact sheet, with a mono caption. Discreet mode covers it with paper until tapped. */
export function Frame({
  photo,
  caption,
  className,
  batch,
  size = 'md',
}: {
  photo?: PhotoRef;
  caption?: string;
  className?: string;
  batch?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { discreet } = useSettings();
  const [revealed, setRevealed] = useState(false);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    if (photo?.blobId) getBlobUrl(photo.blobId).then((x) => { u = x; setUrl(x); });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [photo?.blobId]);
  if (!photo) return null;
  const covered = discreet && !revealed;
  const dim = size === 'lg' ? 'w-full' : size === 'sm' ? 'w-[72px]' : 'w-[104px]';
  return (
    <figure className={cx(dim, className)} data-testid="photo-frame">
      <div className="relative aspect-square overflow-hidden rounded-[6px] border border-rule bg-sheet text-ink">
        {photo.illustration ? (
          <IllustrationView ill={photo.illustration} className="h-full w-full p-1.5" batch={batch} />
        ) : url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`Your photo, ${photo.view.replace('_', ' ')}, week ${photo.week}`} className="h-full w-full object-cover" />
        ) : null}
        {covered && (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="absolute inset-0 grid place-items-center bg-sheet-aged bg-[url('/textures/grain.png')] bg-[length:96px_96px] text-ink-soft"
            aria-label="Photo hidden in discreet mode. Tap to view."
            data-testid="discreet-cover"
          >
            <span className="label-mono text-[10px]">tap to view</span>
          </button>
        )}
      </div>
      {caption && <figcaption className="label-mono mt-1.5 whitespace-nowrap text-[10px] text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}

export const photoCaption = (p?: PhotoRef) => (p ? `${p.view.replace('_', ' ')} · wk ${p.week}` : '');

/** Then/now comparison with a vertical wipe slider (drag to reveal). */
export function WipeCompare({ then, now }: { then: PhotoRef; now: PhotoRef }) {
  const [pos, setPos] = useState(50);
  const { discreet } = useSettings();
  const [revealed, setRevealed] = useState(false);
  const covered = discreet && !revealed;
  return (
    <figure>
      <div className="relative aspect-square w-full overflow-hidden rounded-[8px] border border-rule bg-sheet text-ink">
        <div className="absolute inset-0">
          <Frame photo={now} size="lg" className="[&_div]:rounded-none [&_div]:border-0" />
        </div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <div className="h-full w-full bg-sheet-aged">
            <Frame photo={then} size="lg" className="[&_div]:rounded-none [&_div]:border-0 [&_div]:bg-sheet-aged" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-px bg-kohl" style={{ left: `${pos}%` }} />
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          aria-label="Drag to compare day one with today"
        />
        {covered && (
          <button type="button" onClick={() => setRevealed(true)} className="absolute inset-0 grid place-items-center bg-sheet-aged text-ink-soft" aria-label="Photos hidden in discreet mode. Tap to view.">
            <span className="label-mono">tap to view</span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 flex justify-between">
        <span className="label-mono text-[10px] text-ink-soft">{photoCaption(then)}</span>
        <span className="label-mono text-[10px] text-ink">{photoCaption(now)}</span>
      </figcaption>
    </figure>
  );
}
