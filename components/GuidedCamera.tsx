'use client';
// Guided capture — PRD §10.2, DESIGN §6.6 / §6.7. Shutter enables only when light, steadiness and angle pass.
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { analyseFrame, alignmentScore, motionBetween } from '@/lib/cv/quality';
import { setSettings, useSettings } from '@/lib/settings';
import { getFaceLandmarker, poseFromLandmarks } from '@/lib/cv/mediapipe';
import { MonoLabel, cx } from './primitives/base';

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
  skipLabel = 'Skip — just answer from what I said',
  allowFile = false,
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

  // Start camera
  useEffect(() => {
    if (state !== 'starting') return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play().catch(() => {});
        }
        setState('live');
      } catch {
        setState('error');
      }
    })();
    if (faceMode && faceRef.current === undefined) {
      getFaceLandmarker().then((f) => (faceRef.current = f));
    }
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [state, facing, faceMode]);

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
              if (angle && align < 0.8) { angle = false; angleNote = 'Line up with your day one'; }
            }
          }
        } else if (fl === null) {
          angleNote = 'Angle guide unavailable — line up with the outline';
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

  return (
    <div className="flex flex-col gap-4" data-testid="guided-camera" data-kind={kind}>
      <div>
        <p className="font-serif text-[22px] leading-[28px] text-ink">{title}</p>
        {hint && <p className="text-small mt-1 text-ink-soft">{hint}</p>}
      </div>

      {state === 'consent' ? (
        <div className="rounded-[14px] border border-rule bg-sheet p-4" role="dialog" aria-label="Camera permission">
          <p className="text-[15px] leading-[22px]">Thrivepal uses your camera only on this screen. Photos stay on this phone.</p>
          <div className="mt-3 flex flex-wrap gap-x-5">
            <button type="button" className="min-h-11 font-serif text-[19px] text-kohl underline underline-offset-4" onClick={() => { setSettings({ consentCamera: true }); setState('starting'); }} data-testid="camera-allow">
              Allow camera
            </button>
            
          </div>
        </div>
      ) : state === 'error' ? (
        <div className="rounded-[14px] border border-rule bg-sheet p-4" role="status">
          <p className="text-[15px] leading-[22px]">No camera here, or permission was declined. That’s fine.</p>
        </div>
      ) : (
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[14px] border border-rule bg-ink">
          <video ref={video} playsInline muted className={cx('absolute inset-0 h-full w-full object-cover', facing === 'user' && '-scale-x-100')} aria-label="Camera preview" />
          {ghost?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ghost.url} alt="" aria-hidden="true" className={cx('pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35', facing === 'user' && '-scale-x-100')} data-testid="ghost-overlay" />
          )}
          <GuideFrame shape={shape} ready={ready} />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/55 to-transparent px-3 pb-3 pt-10">
            <div className="flex flex-col gap-1">
              <div className="flex gap-3 text-[#F4EFE6]">
                <Indicator label="Light" ok={checks.light} />
                <Indicator label="Steady" ok={checks.steady} />
                {faceMode ? <Indicator label="Angle" ok={checks.angle} /> : <Indicator label="Frame" ok={checks.light && checks.steady} />}
              </div>
              <span className="label-mono min-h-[14px] text-[10px] text-[#F4EFE6]/85" aria-live="polite">{state === 'live' ? checks.angleNote : 'starting camera…'}</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} className="grid size-11 place-items-center rounded-full text-[#F4EFE6]" aria-label="Flip camera">
                <RefreshCw size={18} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={doCapture}
                disabled={!ready}
                aria-label={ready ? 'Take photo' : 'Shutter — waiting for light, steadiness and angle'}
                data-testid="shutter"
                className="relative grid size-16 place-items-center rounded-full border-[1.5px] border-[#F4EFE6] disabled:opacity-60"
              >
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r="30" fill="none" stroke="var(--moss)" strokeWidth="2.5" strokeDasharray={`${progress * 188.5} 188.5`} />
                </svg>
                <span className={cx('size-10 rounded-full transition-colors duration-200', ready ? 'bg-[#F4EFE6]' : 'bg-transparent')} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col items-start gap-1">
        {(allowFile || state === 'error') && (
          <label className="inline-flex min-h-11 cursor-pointer items-center text-[15px] text-kohl underline decoration-rule-strong underline-offset-[5px]">
            Use a saved photo instead
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} data-testid="file-input" />
          </label>
        )}
        {onSkip && (
          <button type="button" onClick={onSkip} className="min-h-11 text-left text-[15px] text-ink-soft underline decoration-rule underline-offset-[5px] hover:text-kohl" data-testid={skipTestId}>
            {skipLabel}
          </button>
        )}
      </div>
    </div>
  );
}

function Indicator({ label, ok }: { label: string; ok: boolean }) {
  return (
    <span className="label-mono flex items-center gap-1.5 text-[10px]">
      {label}
      <span className={cx('size-2 rounded-full transition-colors duration-200', ok ? 'bg-[#8dbb98]' : 'bg-[#F4EFE6]/35')} aria-hidden="true" />
      <span className="sr-only">{ok ? 'ok' : 'not yet'}</span>
    </span>
  );
}

/** Drawn ink guides — head outline, crown circle, label frame with corner ticks, drain circle. */
export function GuideFrame({ shape, ready }: { shape: 'head' | 'crown' | 'beard' | 'label' | 'drain' | 'closeup'; ready: boolean }) {
  const sw = ready ? 2.6 : 1.5;
  const stroke = '#F4EFE6';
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

export function CaptureHintLabel({ children }: { children: string }) {
  return <MonoLabel>{children}</MonoLabel>;
}
