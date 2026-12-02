'use client';
// PlayStrip (his first voice note as ink ticks) + photo frames.
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { PhotoRef } from '@/lib/types';
import { getBlobUrl } from '@/lib/data/db';
import { IllustrationView } from '@/components/illustrations';
import { useSettings } from '@/lib/data/settings';
import { cx } from '@/components/ui/base';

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
            stroke={played ? 'var(--tomato)' : 'var(--ink)'}
            strokeOpacity={played ? 1 : 0.7}
            strokeWidth="2"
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
  label = 'Play your first voice note',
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
        <span className="tp-press grid size-11 shrink-0 place-items-center rounded-full border border-ink/10 bg-marigold text-on-color">
          {playing ? <Pause size={18} strokeWidth={2} fill="currentColor" /> : <Play size={18} strokeWidth={2} fill="currentColor" className="translate-x-px" />}
        </span>
        <Waveform ticks={ticks} progress={progress} className="min-w-0 flex-1" />
      </button>
      {sample && <p className="mt-1 text-[12px] font-semibold opacity-75">Example voice</p>}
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
  const dim = size === 'lg' ? 'w-full' : size === 'sm' ? 'w-[80px]' : 'w-[128px]';
  return (
    <figure className={cx(dim, className)} data-testid="photo-frame">
      <div className="relative aspect-square overflow-hidden rounded-[18px] border border-ink/10 bg-white text-[#1c1a26]">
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
            className="absolute inset-0 grid place-items-center bg-cream text-ink-soft"
            aria-label="Photo hidden. Tap to view."
            data-testid="discreet-cover"
          >
            <span className="text-[12px] font-semibold">Tap to view</span>
          </button>
        )}
      </div>
      {caption && <figcaption className="mt-1.5 whitespace-nowrap text-[12px] font-semibold capitalize opacity-80">{caption}</figcaption>}
    </figure>
  );
}

export const photoCaption = (p?: PhotoRef) => (p ? `${p.view.replace('_', ' ')} · week ${p.week}` : '');

/** Before/now comparison with a vertical wipe slider (drag to reveal). */
export function WipeCompare({ then, now }: { then: PhotoRef; now: PhotoRef }) {
  const [pos, setPos] = useState(50);
  const { discreet } = useSettings();
  const [revealed, setRevealed] = useState(false);
  const covered = discreet && !revealed;
  return (
    <figure>
      <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-ink/10 bg-white text-[#1c1a26]">
        <div className="absolute inset-0">
          <Frame photo={now} size="lg" className="[&_div]:rounded-none [&_div]:border-0" />
        </div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <div className="h-full w-full bg-sky">
            <Frame photo={then} size="lg" className="[&_div]:rounded-none [&_div]:border-0 [&_div]:bg-sky" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-marigold" style={{ left: `${pos}%` }} />
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          aria-label="Drag to compare before and now"
        />
        {covered && (
          <button type="button" onClick={() => setRevealed(true)} className="absolute inset-0 grid place-items-center bg-cream text-ink-soft" aria-label="Photos hidden. Tap to view.">
            <span className="font-semibold">Tap to view</span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 flex justify-between">
        <span className="text-[13px] font-semibold capitalize text-ink-soft">Before · {photoCaption(then)}</span>
        <span className="text-[13px] font-semibold capitalize text-ink">Now · {photoCaption(now)}</span>
      </figcaption>
    </figure>
  );
}
