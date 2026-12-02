'use client';
// One photo, full size: when and how it was taken, how it compares with the starting photo, and what he can do with
// it — make it the starting photo of its spot, or delete it. A dialog: focus moves in, Escape closes.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Star, Trash2, X } from 'lucide-react';
import { getBlobUrl } from '@/lib/data/db';
import { viewSpec } from '@/lib/photos/views';
import { formatDate, toISODate } from '@/lib/utils/time';
import type { PhotoRef } from '@/lib/types';
import { compareLine } from '@/components/photos/TakePhoto';
import { cx } from '@/components/ui/base';

export function PhotoViewer({ photo, isStart, canMakeStart, onClose, onDelete, onMakeStart }: {
  photo: PhotoRef; isStart: boolean; canMakeStart: boolean; onClose: () => void; onDelete: () => Promise<void>; onMakeStart?: () => Promise<void>;
}) {
  const [url, setUrl] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let u: string | undefined;
    void getBlobUrl(photo.blobId).then((x) => { u = x; setUrl(x); });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [photo.blobId]);
  useEffect(() => {
    box.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const spec = viewSpec(photo.view);
  const c = photo.capture;
  const how = isStart
    ? 'Starting photo — later photos of this spot are compared with it.'
    : c.alignMethod && c.alignMethod !== 'none' && c.alignMethod !== 'reference'
      ? `${Math.round((c.alignmentScore ?? 0) * 100)}% lined up with the starting photo${(c.alignmentScore ?? 0) < 0.8 ? ' — a closer match makes the comparison fairer' : ''}.`
      : spec.tracking ? 'Not lined up with a starting photo.' : 'Taken for a question.';
  const line = compareLine(photo.view, photo.analysis, photo.capture);
  const act = async (f: () => Promise<void>) => { setBusy(true); try { await f(); } finally { setBusy(false); } };
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1c1a26]/80 p-0 md:p-8" role="dialog" aria-modal="true" aria-label={`${spec.label}, week ${photo.week}`} data-testid="photo-viewer" ref={box} tabIndex={-1} style={{ outline: 'none' }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex max-h-dvh w-full max-w-[1000px] flex-col overflow-auto bg-card md:flex-row md:rounded-[20px]">
        <div className="relative grid min-h-[50vh] flex-1 place-items-center bg-[#1c1a26] md:min-h-[70vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt={`${spec.label}, week ${photo.week}`} className="max-h-[80vh] w-full object-contain" />}
          <button type="button" onClick={onClose} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-card text-ink" aria-label="Close" data-testid="viewer-close"><X size={20} /></button>
        </div>
        <div className="flex w-full flex-col gap-3 p-5 md:w-[320px] md:p-6">
          <p className="eyebrow">{spec.label}</p>
          <p className="font-display text-[22px] font-extrabold leading-7">Week {photo.week}</p>
          <p className="text-[14px] text-ink-soft">{formatDate(toISODate(new Date(photo.takenAt)))}{c.source === 'file' ? ' · uploaded' : ''}</p>
          <p className={cx('rounded-[12px] px-3 py-2 text-[14px] font-semibold', isStart ? 'bg-marigold/25' : 'bg-wash')} data-testid="viewer-alignment">{how}</p>
          {line && <p className="rounded-[12px] bg-wash px-3 py-2 text-[14px]"><span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-ink-soft">Photo check · a hint, not a diagnosis</span>{line}</p>}
          <div className="mt-auto flex flex-col gap-2 pt-2">
            {canMakeStart && !isStart && onMakeStart && (
              <button type="button" disabled={busy} onClick={() => act(onMakeStart)} className="tp-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line-strong px-5 font-bold hover:border-ink" data-testid="make-start">
                <Star size={17} aria-hidden="true" /> Use as starting photo
              </button>
            )}
            {!confirm ? (
              <button type="button" onClick={() => setConfirm(true)} className="inline-flex min-h-11 items-center justify-center gap-2 font-semibold text-alert" data-testid="delete-photo">
                <Trash2 size={16} aria-hidden="true" /> Delete photo
              </button>
            ) : (
              <div className="rounded-[14px] border-2 border-alert p-3" role="alertdialog" aria-label="Delete this photo?">
                <p className="text-[14px] font-semibold">Delete this photo from your account and this device?{isStart ? ' Your next photo of this spot becomes the starting photo.' : ''}</p>
                <div className="mt-2 flex gap-3">
                  <button type="button" disabled={busy} onClick={() => act(onDelete)} className="tp-press min-h-11 rounded-full bg-alert px-5 font-bold text-white" data-testid="confirm-delete-photo">Delete</button>
                  <button type="button" onClick={() => setConfirm(false)} className="min-h-11 px-2 font-semibold">Keep it</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
