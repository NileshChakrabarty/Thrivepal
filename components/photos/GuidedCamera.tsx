'use client';
// The camera. It guides, it never blocks: light, steadiness and angle are live hints with plain advice, the shutter
// always works, and every photo — taken or uploaded — is checked on a review screen before it's kept.
// The right camera opens for the spot (selfie for face views, back for the crown and close-ups), with a self-timer
// for spots he can't see while shooting. A faint copy of his starting photo helps him line up the same framing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, Eye, EyeOff, RefreshCw, Timer, Upload } from 'lucide-react';
import { alignmentScore, analyseFrame, motionBetween } from '@/lib/cv/quality';
import { getFaceLandmarker, getFaceLandmarkerForImages, poseFromLandmarks, type Pose } from '@/lib/cv/mediapipe';
import { frameSimilarity, judge, measure, photoErrorText, processPhoto, type Processed, type Quality } from '@/lib/photos/process';
import { viewSpec, type ViewSpec } from '@/lib/photos/views';
import { cx } from '@/components/ui/base';

export type CaptureKind = 'pack' | 'scalp' | 'beard' | 'drain' | 'closeup' | 'bottle';

export interface CaptureResult {
  blob: Blob;
  brightness: number;
  sharpness: number;
  /** 0..1. For a starting photo: how well it's framed. For a later one: how closely it matches the starting photo. */
  alignmentScore: number;
  alignMethod: 'reference' | 'landmarks' | 'frame' | 'none';
  landmarks?: number[];
  print?: number[];
  source: 'camera' | 'file';
}
export interface Ghost { url: string; landmarks?: number[]; print?: number[] }

/** What to tell him about his head position for this spot ('' when it's right). */
function poseAdvice(spec: ViewSpec, p: Pose): string {
  const turn = Math.abs(p.yaw);
  if (spec.yaw) {
    const [lo, hi] = spec.yaw;
    if (turn < lo) return lo > 0 ? 'Turn your head a little more' : '';
    if (turn > hi) return lo > 0 ? 'Turn back a little' : p.yaw > 0 ? 'Turn a little left' : 'Turn a little right';
  }
  if (spec.yaw && spec.yaw[0] === 0 && Math.abs(p.pitch) > 15) return p.pitch > 0 ? 'Chin up a touch' : 'Chin down a touch';
  if (p.faceHeight < 0.28) return 'Come a little closer';
  if (p.faceHeight > 0.72) return 'Move back a little';
  return '';
}

export function GuidedCamera({
  kind,
  view,
  title,
  hint,
  ghost,
  onCapture,
  onSkip,
  onClose,
  skipLabel = 'Skip',
  skipTestId = 'skip-capture',
}: {
  skipTestId?: string;
  kind: CaptureKind;
  view?: string;
  title?: string;
  hint?: string;
  ghost?: Ghost;
  onCapture: (r: CaptureResult) => void;
  onSkip?: () => void;
  /** Escape: close the camera and go back a step. Defaults to onSkip. */
  onClose?: () => void;
  skipLabel?: string;
  /** Kept for callers; "Upload a photo" is always offered. */
  allowFile?: boolean;
}) {
  const spec = viewSpec(view ?? (kind === 'scalp' || kind === 'beard' ? undefined : kind));
  const tracking = spec.tracking;
  const reference = tracking && !ghost; // the first photo of this spot: later ones are compared with it
  const video = useRef<HTMLVideoElement>(null);
  const prev = useRef<Uint8ClampedArray | null>(null);
  const livePose = useRef<{ pose?: Pose; advice: string }>({ advice: '' });

  // A dialog: focus moves into it when it opens, and Escape closes it.
  const dialog = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose ?? onSkip);
  useEffect(() => { closeRef.current = onClose ?? onSkip; }, [onClose, onSkip]);
  useEffect(() => {
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && closeRef.current) { e.preventDefault(); closeRef.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const [facing, setFacing] = useState<'environment' | 'user'>(spec.facing);
  const [state, setState] = useState<'starting' | 'live' | 'nocamera' | 'processing' | 'review'>('starting');
  const [hints, setHints] = useState({ light: '', steady: '', angle: '', lightOk: false, steadyOk: false, angleOk: true, match: null as number | null });
  const [timer, setTimer] = useState<0 | 3 | 5>(spec.timer);
  const [count, setCount] = useState<number | null>(null);
  const [showGhost, setShowGhost] = useState(true);
  const [review, setReview] = useState<{ url: string; quality: Quality; result: CaptureResult; from: 'camera' | 'file' } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const faceRef = useRef<import('@mediapipe/tasks-vision').FaceLandmarker | null | undefined>(undefined);

  // Camera stream: lives in a ref so moving between states never stops it; stopped on flip and on close.
  const streamRef = useRef<MediaStream | null>(null);
  const [hasStream, setHasStream] = useState(false);
  const stopStream = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setHasStream(false); };
  useEffect(() => {
    if (state !== 'starting') return;
    let cancelled = false;
    (async () => {
      try {
        stopStream();
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera api');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        setHasStream(true);
        if (video.current) { video.current.srcObject = stream; await video.current.play().catch(() => {}); }
        setState((s) => (s === 'starting' ? 'live' : s)); // an upload may already be under review: don't pull him back
      } catch {
        if (!cancelled) setState((s) => (s === 'starting' ? 'nocamera' : s));
      }
    })();
    if (spec.face && faceRef.current === undefined) getFaceLandmarker().then((f) => (faceRef.current = f));
    return () => { cancelled = true; };
  }, [state, facing, spec.face]);
  useEffect(() => () => { stopStream(); if (review?.url) URL.revokeObjectURL(review.url); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Live hints (~8 a second). They advise; they never lock the shutter.
  useEffect(() => {
    if (state !== 'live') return;
    let raf = 0, lastT = 0;
    const thumb = document.createElement('canvas');
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - lastT < 120) return;
      lastT = t;
      const v = video.current;
      if (!v || v.readyState < 2 || !v.videoWidth) return;
      const W = 96, H = Math.round((96 * v.videoHeight) / v.videoWidth) || 72;
      thumb.width = W; thumb.height = H;
      const g = thumb.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(v, 0, 0, W, H);
      const data = g.getImageData(0, 0, W, H).data;
      const q = analyseFrame(data, W, H);
      const motion = prev.current ? motionBetween(prev.current, data) : 1;
      prev.current = new Uint8ClampedArray(data);
      const steadyOk = q.sharpOk && motion < 0.06;
      let angle = '', angleOk = true, match: number | null = null;
      if (spec.face) {
        const fl = faceRef.current;
        // Still loading (undefined): the angle is unknown, so the shutter mustn't look "all good" yet.
        // Failed to load (null): no angle advice at all; the photo is still allowed.
        if (fl === undefined) { angle = 'Finding your face…'; angleOk = false; }
        else if (fl) {
          const lm = fl.detectForVideo(v, performance.now()).faceLandmarks?.[0];
          if (!lm) { angle = 'Fit your face inside the outline'; angleOk = false; livePose.current = { advice: angle }; }
          else {
            const p = poseFromLandmarks(lm);
            angle = poseAdvice(spec, p); angleOk = !angle;
            livePose.current = { pose: p, advice: angle };
            if (ghost?.landmarks?.length) match = alignmentScore(p.points, ghost.landmarks);
          }
        }
      } else if (ghost?.print) {
        match = frameSimilarity(measure(v, v.videoWidth, v.videoHeight).print, ghost.print);
      }
      setHints({
        lightOk: q.lightOk, light: q.lightOk ? 'Good light' : q.brightness < 0.35 ? 'Find more light' : 'Too bright — avoid direct light',
        steadyOk, steady: steadyOk ? 'Steady' : 'Hold still',
        angleOk, angle: angle || (spec.face ? 'Good angle' : ''),
        match,
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, spec, ghost?.landmarks, ghost?.print]);

  /** Measure, line up and show the review screen — the same for a camera frame and an uploaded file. */
  const toReview = useCallback(async (p: Processed, from: 'camera' | 'file', points?: number[], advice?: string) => {
    let score: number | null = null, method: CaptureResult['alignMethod'] = 'none';
    if (reference) { method = 'reference'; score = spec.face ? (points ? (advice ? 0.65 : 1) : 0.6) : 1; }
    else if (tracking && ghost) {
      if (spec.face && points && ghost.landmarks?.length) { score = alignmentScore(points, ghost.landmarks); method = 'landmarks'; }
      else { score = frameSimilarity(p.print, ghost.print); method = score == null ? 'none' : 'frame'; }
    }
    const quality = judge(p, { score: tracking ? score : null, reference }, spec.face && advice ? `${advice} for a fairer comparison.` : undefined);
    const result: CaptureResult = { blob: p.blob, brightness: p.brightness, sharpness: p.sharpness, alignmentScore: score ?? 0, alignMethod: method, landmarks: points, print: p.print, source: from };
    setReview((old) => { if (old?.url) URL.revokeObjectURL(old.url); return { url: URL.createObjectURL(p.blob), quality, result, from }; });
    setState('review');
  }, [reference, tracking, ghost, spec.face]);

  const shoot = useCallback(async () => {
    const v = video.current;
    if (!v || state !== 'live') return;
    try { navigator.vibrate?.(8); } catch {}
    const { pose, advice } = livePose.current;
    setState('processing');
    try { await toReview(await processPhoto(v), 'camera', pose?.points, spec.face ? advice : undefined); }
    catch { setState('live'); }
  }, [state, toReview, spec.face]);

  // Self-timer: 3 or 5 seconds, cancelled by tapping again.
  useEffect(() => {
    if (count === null) return;
    const t = setTimeout(() => {
      try { navigator.vibrate?.(4); } catch {}
      if (count <= 1) { setCount(null); void shoot(); } else setCount(count - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [count, shoot]);
  const onShutter = () => { if (count !== null) { setCount(null); return; } if (timer) setCount(timer); else void shoot(); };

  const onFile = async (f?: File | null) => {
    if (!f) return;
    setFileError(null);
    const back = state;
    setState('processing');
    try {
      const p = await processPhoto(f);
      let points: number[] | undefined, advice: string | undefined;
      if (spec.face) {
        const fl = await getFaceLandmarkerForImages();
        const lm = fl?.detect(p.canvas).faceLandmarks?.[0];
        if (lm) { const pose = poseFromLandmarks(lm); points = pose.points; advice = poseAdvice(spec, pose) || undefined; }
      }
      await toReview(p, 'file', points, advice);
    } catch (e) {
      setFileError(photoErrorText(e));
      setState(back === 'processing' || back === 'review' ? (streamRef.current ? 'live' : 'nocamera') : back);
    }
  };

  const retake = () => { setReview(null); setState(streamRef.current ? 'live' : 'starting'); };
  const use = () => { if (review) { stopStream(); onCapture(review.result); } };

  const shape = kind === 'pack' || kind === 'bottle' ? 'label' : kind === 'drain' ? 'drain' : kind === 'closeup' || view === 'scalp_closeup' ? 'closeup' : view === 'crown' ? 'crown' : spec.face && spec.yaw?.[0] ? 'side' : kind === 'beard' || view === 'chin' ? 'beard' : 'head';
  const allGood = hints.lightOk && hints.steadyOk && hints.angleOk && (hints.match == null || hints.match >= 0.8);
  const heading = review ? 'Check your photo' : title ?? spec.guide;
  const sub = review ? (review.quality.level === 'poor' ? 'This one may not compare fairly later. A retake usually takes a few seconds.' : 'Keep it if it looks right to you.') : hint ?? (reference && tracking ? 'This becomes your starting photo: every later photo of this spot is compared with it.' : ghost ? 'Line up with the faint copy of your starting photo.' : undefined);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c1a26]/60 p-0 md:items-center md:p-8" role="dialog" aria-modal="true" aria-label={heading} data-testid="guided-camera" data-kind={kind} data-view={view} ref={dialog} tabIndex={-1} style={{ outline: 'none' }}>
      <div className="tp-pop flex max-h-dvh w-full max-w-[980px] flex-col overflow-auto rounded-t-[28px] border border-ink/10 bg-card shadow-[var(--shadow-sticker)] md:flex-row md:rounded-[20px]">
        {/* picture area */}
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#1c1a26] md:w-[60%]">
          <video ref={video} playsInline muted className={cx('absolute inset-0 h-full w-full object-cover', facing === 'user' && '-scale-x-100', (state === 'review' || state === 'nocamera') && 'invisible')} aria-label="Camera preview" />
          {state === 'starting' && <p className="absolute inset-0 grid place-items-center text-[15px] font-semibold text-white/80" role="status">Starting camera…</p>}
          {state === 'nocamera' && (
            <div className="absolute inset-0 grid place-items-center bg-wash p-6 text-center text-ink" role="status" data-testid="no-camera">
              <div className="max-w-[320px]">
                <p className="font-display text-[20px] font-extrabold">No camera here</p>
                <p className="mt-1 text-[15px] text-ink-soft">The browser didn’t give access to a camera. Upload a photo instead — it gets the same checks.</p>
              </div>
            </div>
          )}
          {(state === 'live' || state === 'processing') && (
            <>
              {ghost?.url && showGhost && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ghost.url} alt="" aria-hidden="true" className={cx('pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30', facing === 'user' && '-scale-x-100')} data-testid="ghost-overlay" />
              )}
              <GuideFrame shape={shape as GuideShape} ready={allGood} />
              <div className="absolute right-3 top-3 flex gap-2">
                {ghost?.url && (
                  <button type="button" onClick={() => setShowGhost((s) => !s)} className="grid size-11 place-items-center rounded-full border border-ink/10 bg-card text-ink" aria-label={showGhost ? 'Hide the starting photo' : 'Show the starting photo'} aria-pressed={showGhost}>
                    {showGhost ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                )}
                <button type="button" onClick={() => { setFacing((f) => (f === 'user' ? 'environment' : 'user')); setState('starting'); }} className="grid size-11 place-items-center rounded-full border border-ink/10 bg-card text-ink" aria-label="Flip camera">
                  <RefreshCw size={19} />
                </button>
              </div>
              {hints.match != null && (
                <div className="absolute left-3 top-3 rounded-full bg-[#1c1a26]/75 px-3 py-1.5 text-[13px] font-bold text-white" data-testid="match-meter">
                  Lined up {Math.round(hints.match * 100)}%
                </div>
              )}
              {count !== null && <div className="absolute inset-0 grid place-items-center text-[120px] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.5)]" aria-live="assertive">{count}</div>}
              {state === 'processing' && <p className="absolute inset-x-0 bottom-4 text-center text-[15px] font-semibold text-white" role="status">Checking the photo…</p>}
            </>
          )}
          {state === 'processing' && !hasStream && <p className="absolute inset-0 grid place-items-center text-[15px] font-semibold text-white" role="status">Checking the photo…</p>}
          {state === 'review' && review && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={review.url} alt="The photo you just took" className="absolute inset-0 h-full w-full object-contain" data-testid="review-photo" />
          )}
        </div>

        {/* side panel */}
        <div className="flex flex-1 flex-col gap-4 p-5 md:p-7">
          <div>
            {tracking && !review && <p className="eyebrow mb-1">{spec.label}</p>}
            <p className="font-display text-[22px] font-extrabold leading-[28px] text-ink">{heading}</p>
            {sub && <p className="mt-1 text-[15px] text-ink-soft">{sub}</p>}
          </div>

          {state === 'review' && review ? (
            <>
              <ul className="flex flex-col gap-2" data-testid="review-notes">
                {review.quality.notes.map((n) => (
                  <li key={n.text} className="flex items-start gap-2.5 text-[15px] font-semibold leading-5">
                    <span className={cx('mt-px grid size-5 shrink-0 place-items-center rounded-full', n.ok ? 'bg-normal text-white' : 'bg-marigold text-on-color')} aria-hidden="true">{n.ok ? <Check size={13} strokeWidth={3} /> : <AlertCircle size={13} strokeWidth={3} />}</span>
                    <span>{n.text}<span className="sr-only">{n.ok ? ' (fine)' : ' (could be better)'}</span></span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-col gap-2 pt-2">
                {review.quality.level === 'poor' ? (
                  <>
                    <button type="button" onClick={retake} className="tp-press min-h-[56px] rounded-full bg-ink px-6 text-[17px] font-bold text-cream" data-testid="retake">{review.from === 'file' ? 'Choose another' : 'Retake'}</button>
                    <button type="button" onClick={use} className="min-h-11 font-semibold text-ink underline underline-offset-[6px]" data-testid="use-photo">Use it anyway</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={use} className="tp-press min-h-[56px] rounded-full bg-ink px-6 text-[17px] font-bold text-cream" data-testid="use-photo">Use this photo</button>
                    <button type="button" onClick={retake} className="min-h-11 font-semibold text-ink underline underline-offset-[6px]" data-testid="retake">{review.from === 'file' ? 'Choose another' : 'Retake'}</button>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {state === 'live' && (
                <ul className="flex flex-col gap-1.5" aria-live="polite" data-testid="camera-hints">
                  <Hint ok={hints.lightOk} text={hints.light} />
                  <Hint ok={hints.steadyOk} text={hints.steady} />
                  {spec.face && hints.angle && <Hint ok={hints.angleOk} text={hints.angle} />}
                </ul>
              )}
              {fileError && <p className="rounded-[12px] bg-alert-soft px-3 py-2 text-[14px] font-semibold text-on-color" role="alert" data-testid="file-error">{fileError}</p>}
              <div className="mt-auto flex flex-col gap-3 pt-2">
                {state !== 'nocamera' && (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={onShutter} disabled={state !== 'live'} data-testid="shutter"
                      className={cx('tp-press flex min-h-[60px] flex-1 items-center justify-center rounded-full text-[18px] font-bold disabled:opacity-50', allGood ? 'bg-normal text-on-color' : 'bg-ink text-cream')}>
                      {count !== null ? 'Cancel timer' : timer ? `Take photo in ${timer} s` : 'Take photo'}
                    </button>
                    <button type="button" onClick={() => setTimer((t) => (t === 0 ? 3 : t === 3 ? 5 : 0))} className="flex min-h-[60px] min-w-[64px] flex-col items-center justify-center rounded-full border border-line-strong text-[12px] font-bold" aria-label={`Self-timer: ${timer ? `${timer} seconds` : 'off'}`} data-testid="timer">
                      <Timer size={18} aria-hidden="true" />{timer ? `${timer}s` : 'Off'}
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className={cx('inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold', state === 'nocamera' ? 'tp-press min-h-[56px] w-full justify-center rounded-full bg-ink px-6 text-[17px] font-bold text-cream' : 'text-ink underline decoration-marigold decoration-2 underline-offset-[6px]')}>
                    {state === 'nocamera' && <Upload size={18} aria-hidden="true" />}Upload a photo{state === 'nocamera' ? '' : ' instead'}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} data-testid="file-input" />
                  </label>
                  {onSkip && (
                    <button type="button" onClick={() => { stopStream(); onSkip(); }} className="min-h-11 px-2 font-semibold text-ink-soft underline underline-offset-[6px] hover:text-ink" data-testid={skipTestId}>
                      {skipLabel}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Hint({ ok, text }: { ok: boolean; text: string }) {
  if (!text) return null;
  return (
    <li className="flex items-center gap-2.5 text-[15px] font-semibold">
      <span className={cx('grid size-5 place-items-center rounded-full transition-colors duration-200', ok ? 'bg-normal text-white' : 'bg-marigold/90 text-on-color')} aria-hidden="true">{ok ? <Check size={12} strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}</span>
      <span className={ok ? 'text-ink' : 'text-ink'}>{text}</span>
    </li>
  );
}

type GuideShape = 'head' | 'side' | 'crown' | 'beard' | 'label' | 'drain' | 'closeup';
/** Drawn guides — head outline, turned head, crown circle, label frame, drain, close-up circle. */
export function GuideFrame({ shape, ready }: { shape: GuideShape; ready: boolean }) {
  const sw = ready ? 5 : 3.5;
  const stroke = ready ? '#1fa463' : '#ffb020';
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <g fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'stroke 200ms, stroke-width 200ms' }} opacity={0.9}>
        {shape === 'head' && (
          <>
            <path d="M150 70c-52 0-84 38-84 92 0 34 6 66 22 92 16 26 38 44 62 44s46-18 62-44c16-26 22-58 22-92 0-54-32-92-84-92z" />
            <path d="M92 132c18-30 98-36 116 0" strokeDasharray="3 6" />
          </>
        )}
        {shape === 'side' && (
          <>
            <path d="M160 70c-50 0-86 36-86 92 0 40 10 72 30 98 18 22 40 38 62 38 20 0 34-14 40-34l14-40c4-12-2-20-12-22l4-40c4-56-22-92-52-92z" />
            <path d="M96 120c14-24 56-34 84-20" strokeDasharray="3 6" />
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
            <rect x="40" y="130" width="220" height="140" rx="6" opacity={0.5} />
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
