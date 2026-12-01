'use client';
// Guided camera. The shutter enables only when light, steadiness and angle pass.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw } from 'lucide-react';
import { analyseFrame, alignmentScore, motionBetween } from '@/lib/cv/quality';
import { setSettings, useSettings } from '@/lib/settings';
import { getFaceLandmarker, poseFromLandmarks } from '@/lib/cv/mediapipe';
import { cx } from './primitives/base';

export type CaptureKind = 'pack' | 'scalp' | 'beard' | 'drain' | 'closeup' | 'bottle';

export interface CaptureResult {
  blob: Blob;
  brightness: number;
  sharpness: number;
  alignmentScore: number;
  landmarks?: number[];
  source: 'camera' | 'file';
}

const FACE_VIEWS = new Set(['hairline', 'left_temple', 'beard_left', 'beard_right', 'chin']);
const AUTO_MS = 1200;

export function GuidedCamera({
  kind,
  view,
  title,
  hint,
  ghost,
  onCapture,
  onSkip,
  skipLabel = 'Skip',
  skipTestId = 'skip-capture',
}: {
  skipTestId?: string;
  kind: CaptureKind;
  view?: string;
  title: string;
  hint?: string;
  ghost?: { url: string; landmarks?: number[] };
  onCapture: (r: CaptureResult) => void;
  onSkip?: () => void;
  skipLabel?: string;
  /** Kept for callers; "Upload a photo instead" is now always shown (DESIGN §6.5). */
  allowFile?: boolean;
}) {
  const settings = useSettings();
  const video = useRef<HTMLVideoElement>(null);
  const thumb = useRef<HTMLCanvasElement | null>(null);
  const prev = useRef<Uint8ClampedArray | null>(null);
  const greenSince = useRef<number | null>(null);
  const last = useRef<{ brightness: number; sharpness: number; align: number; points?: number[] }>({ brightness: 0, sharpness: 0, align: 0 });
  const captured = useRef(false);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [state, setState] = useState<'consent' | 'starting' | 'live' | 'error'>(settings.consentCamera ? 'starting' : 'consent');
  const [checks, setChecks] = useState({ light: false, steady: false, angle: false, angleNote: '' });
  const [progress, setProgress] = useState(0);
  const faceMode = kind === 'scalp' || kind === 'beard' ? FACE_VIEWS.has(view ?? '') : false;
  const needsAlign = !!ghost?.landmarks?.length && faceMode;
  const faceRef = useRef<import('@mediapipe/tasks-vision').FaceLandmarker | null | undefined>(undefined);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dialogTitleRef = useRef<HTMLHeadingElement>(null);
  const onSkipRef = useRef(onSkip);
  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogTitleRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSkipRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const focusable = dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]');
      if (!dialog || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogTitleRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  // Start camera. The stream lives in a ref: moving from "starting" to "live" must not stop it (QA-01).
  // It is stopped only when the camera restarts (flip) or the modal closes.
  const streamRef = useRef<MediaStream | null>(null);
  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };
  useEffect(() => {
    if (state !== 'starting') return;
    let cancelled = false;
    (async () => {
      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play().catch(() => {});
        }
        setState('live');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    if (faceMode && faceRef.current === undefined) {
      getFaceLandmarker().then((f) => (faceRef.current = f));
    }
    return () => { cancelled = true; };
  }, [state, facing, faceMode]);
  useEffect(() => () => stopStream(), []);

  const doCapture = useCallback(async () => {
    const v = video.current;
    if (!v || captured.current) return;
    captured.current = true;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    try { navigator.vibrate?.(8); } catch {}
    const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.85));
    (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    onCapture({ blob, brightness: last.current.brightness, sharpness: last.current.sharpness, alignmentScore: needsAlign ? last.current.align : faceMode ? 0.85 : 1, landmarks: last.current.points, source: 'camera' });
  }, [faceMode, needsAlign, onCapture]);

  // Quality loop (~8 fps)
  useEffect(() => {
    if (state !== 'live') return;
    let raf = 0;
    let lastT = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - lastT < 120) return;
      lastT = t;
      const v = video.current;
      if (!v || v.readyState < 2) return;
      if (!thumb.current) thumb.current = document.createElement('canvas');
      const W = 96, H = Math.round((96 * v.videoHeight) / Math.max(1, v.videoWidth)) || 96;
      thumb.current.width = W;
      thumb.current.height = H;
      const g = thumb.current.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(v, 0, 0, W, H);
      const img = g.getImageData(0, 0, W, H);
      const q = analyseFrame(img.data, W, H);
      const motion = prev.current ? motionBetween(prev.current, img.data) : 1;
      prev.current = new Uint8ClampedArray(img.data);
      const steady = q.sharpOk && motion < 0.06;

      let angle = true;
      let angleNote = '';
      let align = 1;
      let points: number[] | undefined;
      if (faceMode) {
        const fl = faceRef.current;
        if (fl) {
          const r = fl.detectForVideo(v, performance.now());
          const lm = r.faceLandmarks?.[0];
          if (!lm) { angle = false; angleNote = 'Face the outline'; }
          else {
            const p = poseFromLandmarks(lm);
            points = p.points;
            if (Math.abs(p.yaw) >= 10) { angle = false; angleNote = p.yaw > 0 ? 'Turn a little left' : 'Turn a little right'; }
            else if (Math.abs(p.pitch) >= 10) { angle = false; angleNote = p.pitch > 0 ? 'Chin up a touch' : 'Chin down a touch'; }
            else if (p.faceHeight < 0.45) { angle = false; angleNote = 'Come a little closer'; }
            else if (p.faceHeight > 0.6) { angle = false; angleNote = 'Move back a little'; }
            if (needsAlign) {
              align = alignmentScore(p.points, ghost?.landmarks);
              if (angle && align < 0.8) { angle = false; angleNote = 'Line up with your first photo'; }
            }
          }
        } else if (fl === null) {
          angleNote = 'Line up with the outline';
        } else {
          angle = false;
          angleNote = 'Loading angle guide…';
        }
      }
      last.current = { brightness: q.brightness, sharpness: q.sharpness, align, points };
      setChecks({ light: q.lightOk, steady, angle, angleNote: angleNote || (!q.lightOk ? (q.brightness < 0.35 ? 'Find more light' : 'Too bright — avoid direct light') : !steady ? 'Hold still' : '') });
      const ready = q.lightOk && steady && angle;
      if (ready) {
        greenSince.current ??= t;
        const p = Math.min(1, (t - greenSince.current) / AUTO_MS);
        setProgress(p);
        if (p >= 1) doCapture();
      } else {
        greenSince.current = null;
        setProgress(0);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, faceMode, needsAlign, ghost?.landmarks, doCapture]);

  const ready = checks.light && checks.steady && checks.angle;
  const shape = kind === 'pack' || kind === 'bottle' ? 'label' : kind === 'drain' ? 'drain' : kind === 'closeup' ? 'closeup' : view === 'crown' ? 'crown' : kind === 'beard' ? 'beard' : 'head';

  const onFile = async (f?: File | null) => {
    if (!f) return;
    onCapture({ blob: f, brightness: 0.5, sharpness: 0.5, alignmentScore: 0, source: 'file' });
  };

  // DESIGN §6.5: a large modal (webcam on laptops), coloured outline guide, three checks that turn green,
  // a big "Take photo", and always "Upload a photo instead" and "Skip".
  // Portal to <body> so animated (transformed) parents can't trap the fixed overlay.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c1a26]/60 p-0 md:items-center md:p-8" role="dialog" aria-modal="true" aria-labelledby="camera-title" data-testid="guided-camera" data-kind={kind}>
      <div ref={dialogRef} className="tp-pop flex max-h-dvh w-full max-w-[920px] flex-col overflow-auto rounded-t-[28px] border-2 border-ink bg-card shadow-[var(--shadow-sticker)] md:flex-row md:rounded-[28px]">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#1c1a26] md:w-[58%]">
          {state === 'consent' ? (
            <div className="absolute inset-0 grid place-items-center bg-sky p-6 text-on-color">
              <div className="max-w-[320px] text-center">
                <p className="font-display text-[22px] font-extrabold leading-7">Allow your camera?</p>
                <p className="mt-2 text-[15px]">It’s used only here. Photos are saved privately to your account.</p>
                <button type="button" className="tp-press mt-4 min-h-12 rounded-full border-2 border-ink bg-marigold px-6 font-bold" onClick={() => { setSettings({ consentCamera: true }); setState('starting'); }} data-testid="camera-allow">
                  Allow camera
                </button>
              </div>
            </div>
          ) : state === 'error' ? (
            <div className="absolute inset-0 grid place-items-center bg-blush p-6 text-center text-on-color" role="status">
              <p className="max-w-[300px] text-[16px] font-semibold">No camera found. Upload a photo instead, or skip.</p>
            </div>
          ) : (
            <>
              <video ref={video} playsInline muted className={cx('absolute inset-0 h-full w-full object-cover', facing === 'user' && '-scale-x-100')} aria-label="Camera preview" />
              {ghost?.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ghost.url} alt="" aria-hidden="true" className={cx('pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35', facing === 'user' && '-scale-x-100')} data-testid="ghost-overlay" />
              )}
              <GuideFrame shape={shape} ready={ready} />
              <button type="button" onClick={() => { setFacing((f) => (f === 'user' ? 'environment' : 'user')); setState('starting'); }} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full border-2 border-ink bg-card text-ink" aria-label="Flip camera">
                <RefreshCw size={20} strokeWidth={2} />
              </button>
            </>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-4 p-5 md:p-7">
          <div>
            <h2 id="camera-title" ref={dialogTitleRef} tabIndex={-1} className="font-display text-[24px] font-extrabold leading-[30px] text-ink">{title}</h2>
            {hint && <p className="mt-1 text-[15px] text-ink-soft">{hint}</p>}
          </div>
          <ul className="flex flex-col gap-2" aria-live="polite">
            <Indicator label="Good light" ok={checks.light} />
            <Indicator label="Hold steady" ok={checks.steady} />
            <Indicator label="Right angle" ok={faceMode ? checks.angle : checks.light && checks.steady} />
          </ul>
          <p className="min-h-[20px] text-[14px] font-semibold text-tomato-ink">{state === 'live' ? checks.angleNote : state === 'starting' ? 'Starting camera…' : ''}</p>
          <button
            type="button"
            onClick={doCapture}
            disabled={!ready}
            aria-label={ready ? 'Take photo' : 'Take photo — waiting for good light, a steady hand and the right angle'}
            data-testid="shutter"
            className="tp-press relative flex min-h-[60px] w-full items-center justify-center overflow-hidden rounded-full border-2 border-ink bg-marigold text-[18px] font-bold text-on-color disabled:bg-line disabled:text-ink-soft"
          >
            <span className="absolute inset-y-0 left-0 bg-normal/40" style={{ width: `${progress * 100}%` }} aria-hidden="true" />
            <span className="relative">Take photo</span>
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-ink underline decoration-2 decoration-teal/40 underline-offset-[6px]">
              Upload a photo instead
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} data-testid="file-input" />
            </label>
            {onSkip && (
              <button type="button" onClick={onSkip} className="min-h-11 px-2 font-semibold text-ink-soft underline underline-offset-[6px] hover:text-ink" data-testid={skipTestId}>
                {skipLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Indicator({ label, ok }: { label: string; ok: boolean }) {
  return (
    <li className="flex items-center gap-2.5 text-[16px] font-semibold">
      <span className={cx('grid size-6 place-items-center rounded-full border-2 border-ink text-[13px] transition-colors duration-200', ok ? 'bg-normal text-ink' : 'bg-card text-transparent')} aria-hidden="true">✓</span>
      {label}
      <span className="sr-only">{ok ? 'ok' : 'not yet'}</span>
    </li>
  );
}

/** Drawn ink guides — head outline, crown circle, label frame with corner ticks, drain circle. */
export function GuideFrame({ shape, ready }: { shape: 'head' | 'crown' | 'beard' | 'label' | 'drain' | 'closeup'; ready: boolean }) {
  const sw = ready ? 5 : 3.5;
  const stroke = ready ? '#1fa463' : '#ffb020';
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <g fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'stroke-width 200ms' }} opacity={0.9}>
        {shape === 'head' && (
          <>
            <path d="M150 70c-52 0-84 38-84 92 0 34 6 66 22 92 16 26 38 44 62 44s46-18 62-44c16-26 22-58 22-92 0-54-32-92-84-92z" />
            <path d="M92 132c18-30 98-36 116 0" strokeDasharray="3 6" />
          </>
        )}
        {shape === 'crown' && (
          <>
            <circle cx="150" cy="190" r="100" />
            <path d="M150 180v20M140 190h20" strokeWidth={1} />
          </>
        )}
        {shape === 'beard' && <path d="M84 170c0 70 30 128 66 128s66-58 66-128" />}
        {shape === 'label' && (
          <>
            <rect x="40" y="130" width="220" height="140" rx="6" strokeDasharray="0" opacity={0.5} />
            <path d="M40 150v-20h20M240 130h20v20M260 250v20h-20M60 270H40v-20" strokeWidth={sw + 0.6} />
          </>
        )}
        {shape === 'drain' && (
          <>
            <rect x="30" y="70" width="240" height="260" rx="10" opacity={0.5} />
            <circle cx="150" cy="200" r="22" />
          </>
        )}
        {shape === 'closeup' && <circle cx="150" cy="200" r="78" />}
      </g>
    </svg>
  );
}

