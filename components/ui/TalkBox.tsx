'use client';
// Voice or text input — DESIGN §6.3. One primary action at a time: the big round marigold "Tap to talk"
// while empty, then the caller's action ("See answer") once there are words. Recording turns it tomato
// with a pulsing ring and live sound bars in brand colours.
import { setConsent, useAllowed } from '@/lib/data/consent';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Mic, Square } from 'lucide-react';
import { compressWaveform } from '@/lib/utils/wave';
import { setSettings, useSettings } from '@/lib/data/settings';
import { sttUsable, loadAIStatus } from '@/lib/ai/status';
import { startBrowserRecognition, transcribeOnServer } from '@/lib/voice/stt';
import { InkButton } from '@/components/ui/base';

const MAX_S = 30;

export interface VoiceResult {
  transcript: string;
  audio?: Blob;
  waveform: number[];
}

type Phase = 'idle' | 'consent' | 'recording' | 'transcribing';

export function TalkBox({
  text,
  onText,
  onVoice,
  submitLabel,
  onSubmit,
  placeholder = 'Or type here',
  inputRef,
  children,
  testId = 'talk-box',
}: {
  text: string;
  onText: (t: string) => void;
  onVoice?: (r: VoiceResult) => void;
  submitLabel: string;
  onSubmit: (text: string, mode: 'voice' | 'text') => void;
  placeholder?: string;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  children?: ReactNode;
  testId?: string;
}) {
  const settings = useSettings();
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [mode, setMode] = useState<'voice' | 'text'>('text');
  const [micWorks, setMicSupported] = useState(true);
  const voiceOk = useAllowed('voice');
  const micSupported = micWorks && voiceOk; // voice off: he chose typing only
  const canvas = useRef<HTMLCanvasElement>(null);
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const area = inputRef ?? ownRef;
  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream; ctx: AudioContext; raf: number; levels: number[]; chunks: Blob[]; browser: ReturnType<typeof startBrowserRecognition> } | null>(null);

  useEffect(() => {
    loadAIStatus();
    setMicSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');
  }, []);

  const draw = useCallback(() => {
    const r = rec.current;
    const c = canvas.current;
    if (!r || !c) return;
    const g = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(c);
    const colours = ['--marigold', '--tomato', '--teal', '--cobalt'].map((v) => css.getPropertyValue(v).trim() || '#ffb020');
    const bar = 6, gap = 4;
    const n = Math.floor(w / (bar + gap));
    const lv = r.levels.slice(-n);
    lv.forEach((l, i) => {
      const bh = Math.max(4, Math.min(1, l * 4) * (h - 4));
      g.fillStyle = colours[i % colours.length];
      const x = w - (lv.length - i) * (bar + gap);
      g.beginPath();
      g.roundRect(x, (h - bh) / 2, bar, bh, 3);
      g.fill();
    });
  }, []);

  const stop = useCallback(async () => {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    cancelAnimationFrame(r.raf);
    const stopped = new Promise<void>((res) => (r.mr.onstop = () => res()));
    try { r.mr.stop(); } catch {}
    await stopped;
    r.stream.getTracks().forEach((t) => t.stop());
    r.ctx.close().catch(() => {});
    try { navigator.vibrate?.(8); } catch {}
    const audio = new Blob(r.chunks, { type: r.mr.mimeType || 'audio/webm' });
    const wave = compressWaveform(r.levels, 44);
    setPhase('transcribing');
    const transcript = r.browser ? await r.browser.stop() : (await transcribeOnServer(audio, settings.language)) ?? '';
    if (!transcript) setNote('I couldn’t catch that. Type it instead.');
    onText(transcript);
    setMode('voice');
    setPhase('idle');
    onVoice?.({ transcript, audio, waveform: wave });
  }, [onText, onVoice, settings.language]);

  // `consented` is passed by the Allow button: its own render still holds the old settings (QA-05).
  const start = useCallback(async (consented = false) => {
    if (!settings.consentMic && !consented) { setPhase('consent'); return; }
    setNote(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported?.(m));
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.start(250);
      await loadAIStatus();
      const browser = !sttUsable() ? startBrowserRecognition(settings.language, (t) => onText(t)) : null;
      const data = new Uint8Array(an.fftSize);
      const levels: number[] = [];
      const started = performance.now();
      const loop = () => {
        an.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        levels.push(Math.sqrt(sum / data.length));
        const s = (performance.now() - started) / 1000;
        setElapsed(s);
        draw();
        if (s >= MAX_S) { stop(); return; }
        if (rec.current) rec.current.raf = requestAnimationFrame(loop);
      };
      rec.current = { mr, stream, ctx, raf: requestAnimationFrame(loop), levels, chunks, browser };
      onText('');
      setPhase('recording');
      try { navigator.vibrate?.(8); } catch {}
    } catch {
      setPhase('idle');
      setNote('Your microphone isn’t available. Type it instead.');
      area.current?.focus();
    }
  }, [area, draw, onText, settings.consentMic, settings.language, stop]);

  useEffect(() => () => {
    const r = rec.current;
    if (r) { cancelAnimationFrame(r.raf); try { r.mr.stop(); } catch {} r.stream.getTracks().forEach((t) => t.stop()); }
  }, []);

  const recording = phase === 'recording';
  const hasText = text.trim().length > 1;

  return (
    <div className="flex flex-col gap-5" data-testid={testId}>
      {phase === 'consent' ? (
        <div className="rounded-[18px] border border-ink/10 bg-sky p-5 text-on-color" role="dialog" aria-label="Microphone permission">
          <p className="text-[16px] font-medium">Your voice is recorded only while you talk, and saved privately to your account.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="tp-press min-h-12 rounded-full border border-ink/10 bg-marigold px-6 font-bold" onClick={() => { setSettings({ consentMic: true }); setConsent('voice', true); setPhase('idle'); start(true); }} data-testid="mic-allow">
              Allow microphone
            </button>
            <button type="button" className="min-h-12 px-3 font-semibold underline underline-offset-4" onClick={() => { setPhase('idle'); area.current?.focus(); }}>
              Not now
            </button>
          </div>
        </div>
      ) : recording ? (
        <div className="flex items-center gap-5">
          <button type="button" onClick={stop} className="tp-press tp-pulse grid size-24 shrink-0 place-items-center rounded-full border border-ink/10 bg-tomato text-white" data-testid="record-stop" aria-label="Stop recording">
            <Square size={26} strokeWidth={2} fill="currentColor" />
          </button>
          <div className="min-w-0 flex-1">
            <canvas ref={canvas} className="h-14 w-full" aria-hidden="true" />
            <p className="mt-1 text-[14px] font-semibold text-ink-soft">
              Listening · <span className={MAX_S - elapsed <= 5 ? 'text-tomato' : ''}>0:{String(Math.floor(elapsed)).padStart(2, '0')} / 0:30</span> · tap to stop
            </p>
          </div>
        </div>
      ) : phase === 'transcribing' ? (
        <div className="flex items-center gap-5" role="status">
          <div className="grid size-24 shrink-0 place-items-center rounded-full border border-ink/10 bg-card"><Mic size={30} strokeWidth={2} /></div>
          <div className="flex-1">
            <p className="font-display text-[22px] font-bold">Checking…</p>
            <div className="tp-progress mt-2 h-2.5 w-full max-w-[240px] rounded-full border border-ink/10 bg-card" aria-hidden="true" />
          </div>
        </div>
      ) : hasText || !micSupported ? (
        <InkButton onClick={() => onSubmit(text.trim(), mode)} disabled={!hasText} testId="submit-text" className="min-h-[64px] text-[20px]">
          {submitLabel} <span aria-hidden="true">→</span>
        </InkButton>
      ) : (
        <button type="button" onClick={() => start()} className="tp-press group flex items-center gap-5 self-start rounded-full text-left" data-testid="record-seal" aria-label="Tap to talk">
          <span className="grid size-24 shrink-0 place-items-center rounded-full border border-ink/10 bg-marigold text-on-color transition-shadow group-hover:shadow-[var(--shadow-sticker)]">
            <Mic size={34} strokeWidth={2} />
          </span>
          <span className="font-display text-[26px] font-extrabold leading-7 text-ink">Tap to talk</span>
        </button>
      )}

      <div>
        <label htmlFor={`${testId}-text`} className="sr-only">Type instead</label>
        <textarea
          id={`${testId}-text`}
          ref={area}
          value={text}
          onChange={(e) => { onText(e.target.value); if (!recording) setMode('text'); }}
          placeholder={recording ? 'Listening…' : placeholder}
          rows={2}
          data-testid="typed-input"
          className="w-full resize-none rounded-[20px] border border-line-strong bg-card px-5 py-3.5 text-[17px] leading-[26px] text-ink placeholder:text-ink-soft focus:border-ink focus:outline-none"
        />
        {hasText && micSupported && !recording && phase === 'idle' && (
          <button type="button" onClick={() => start()} className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-[6px]" data-testid="talk-again">
            <Mic size={18} strokeWidth={2} /> Say it instead
          </button>
        )}
        {note && <p className="text-small mt-2 font-medium text-tomato" role="status">{note}</p>}
      </div>

      {children}
    </div>
  );
}
