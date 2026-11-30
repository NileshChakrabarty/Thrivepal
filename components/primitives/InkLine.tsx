'use client';
// The Ink Line — DESIGN §6.2. A hairline that becomes a live ink trace of his voice. Not an orb.
import { useCallback, useEffect, useRef, useState } from 'react';
import { compressWaveform } from '@/lib/wave';
import { setSettings, useSettings } from '@/lib/settings';
import { sarvamUsable, loadAIStatus } from '@/lib/ai/status';
import { browserSpeechRecognition, startBrowserRecognition, transcribeWithSarvam } from '@/lib/voice/stt';
import { Waveform } from './media';
import { MonoLabel, cx } from './base';

const MAX_S = 30;

export interface VoiceResult {
  transcript: string;
  audio?: Blob;
  waveform: number[];
}

type Phase = 'idle' | 'consent' | 'recording' | 'transcribing' | 'done' | 'unsupported';

export function InkLine({
  onResult,
  onTranscriptChange,
  prompt,
  placeholder = 'Or type it here…',
  initialText = '',
  submitLabel,
  onSubmit,
  testId = 'ink-line',
  autoStart = false,
}: {
  autoStart?: boolean;
  onResult?: (r: VoiceResult) => void;
  onTranscriptChange?: (t: string) => void;
  prompt?: string;
  placeholder?: string;
  initialText?: string;
  submitLabel?: string;
  onSubmit?: (text: string, mode: 'voice' | 'text') => void;
  testId?: string;
}) {
  const settings = useSettings();
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [text, setText] = useState(initialText);
  const [ticks, setTicks] = useState<number[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [mode, setMode] = useState<'voice' | 'text'>('text');
  const canvas = useRef<HTMLCanvasElement>(null);
  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream; ctx: AudioContext; raf: number; levels: number[]; chunks: Blob[]; started: number; browser: ReturnType<typeof startBrowserRecognition> } | null>(null);
  const pressAt = useRef(0);
  const typedRef = useRef<HTMLTextAreaElement>(null);

  const micSupported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

  useEffect(() => { loadAIStatus(); }, []);
  useEffect(() => onTranscriptChange?.(text), [text, onTranscriptChange]);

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
    const ink = getComputedStyle(c).color;
    g.strokeStyle = ink;
    g.lineWidth = 1.25;
    g.lineJoin = 'round';
    g.beginPath();
    // newest sample at the right edge, history moving right → left
    const step = 2;
    const n = Math.floor(w / step);
    const lv = r.levels.slice(-n);
    for (let i = 0; i < lv.length; i++) {
      const x = w - (lv.length - i) * step;
      const a = Math.min(1, lv[i] * 3.2) * (h / 2 - 2);
      const y = h / 2 + (i % 2 ? a : -a);
      if (i === 0) g.moveTo(x, h / 2);
      g.lineTo(x, y);
    }
    g.stroke();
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
    setTicks(wave);
    setPhase('transcribing');
    let transcript = '';
    if (r.browser) {
      transcript = await r.browser.stop();
    } else {
      transcript = (await transcribeWithSarvam(audio, settings.language)) ?? '';
    }
    if (!transcript) setNote('I couldn’t catch that here. Type what you said — your recording is kept.');
    setText(transcript);
    setMode('voice');
    setPhase('done');
    onResult?.({ transcript, audio, waveform: wave });
  }, [onResult, settings.language]);

  const start = useCallback(async () => {
    if (!settings.consentMic) { setPhase('consent'); return; }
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
      const browser = !sarvamUsable() ? startBrowserRecognition(settings.language, (t) => setText(t)) : null;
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
      rec.current = { mr, stream, ctx, raf: requestAnimationFrame(loop), levels, chunks, started, browser };
      setText('');
      setTicks(null);
      setPhase('recording');
      try { navigator.vibrate?.(8); } catch {}
    } catch {
      setPhase('idle');
      setNote('The microphone isn’t available. Typing works just as well.');
      typedRef.current?.focus();
    }
  }, [draw, settings.consentMic, settings.language, stop]);

  const auto = useRef(false);
  useEffect(() => {
    if (autoStart && !auto.current && micSupported) { auto.current = true; start(); }
  }, [autoStart, micSupported, start]);

  useEffect(() => () => {
    const r = rec.current;
    if (r) { cancelAnimationFrame(r.raf); try { r.mr.stop(); } catch {} r.stream.getTracks().forEach((t) => t.stop()); }
  }, []);

  // tap = toggle; hold (> 450 ms) = hold-to-talk
  const stopOnUp = useRef(false);
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    pressAt.current = performance.now();
    if (phase === 'recording') stopOnUp.current = true;
    else { stopOnUp.current = false; start(); }
  };
  const onUp = () => {
    const held = performance.now() - pressAt.current > 450;
    if (stopOnUp.current || (held && rec.current)) { stopOnUp.current = false; stop(); }
  };

  const remaining = MAX_S - elapsed;
  const recording = phase === 'recording';
  const showMic = micSupported && phase !== 'unsupported';
  const canSubmit = text.trim().length > 1;

  return (
    <div data-testid={testId} className="flex flex-col gap-4">
      {prompt && <p className="font-serif text-[21px] leading-[28px] text-ink">{prompt}</p>}

      {phase === 'consent' ? (
        <div className="rounded-[14px] border border-rule bg-sheet p-4" role="dialog" aria-label="Microphone permission">
          <p className="text-[15px] leading-[22px]">Thrivepal uses your microphone only while you hold the seal. Your recording stays on this phone.</p>
          <div className="mt-3 flex gap-4">
            <button type="button" className="min-h-11 font-serif text-[19px] text-kohl underline underline-offset-4" onClick={() => { setSettings({ consentMic: true }); setPhase('idle'); setTimeout(start, 0); }} data-testid="mic-allow">
              Allow microphone
            </button>
            <button type="button" className="min-h-11 text-[15px] text-ink-soft" onClick={() => { setPhase('idle'); typedRef.current?.focus(); }}>
              Not now
            </button>
          </div>
        </div>
      ) : showMic ? (
        <div className="flex items-center gap-4">
          <button
            type="button"
            onPointerDown={onDown}
            onPointerUp={onUp}
            onPointerCancel={() => recording && stop()}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); recording ? stop() : start(); } }}
            aria-label={recording ? 'Stop recording' : 'Record a voice note — tap to start, or hold to talk'}
            aria-pressed={recording}
            data-testid="record-seal"
            className={cx(
              'relative grid size-16 shrink-0 touch-none place-items-center rounded-full border-[1.5px] border-kohl transition-colors duration-200',
              recording ? 'bg-kohl' : 'bg-transparent hover:bg-kohl/5',
            )}
          >
            <span className={cx('block rounded-full transition-all duration-200', recording ? 'size-3.5 rounded-[3px] bg-sheet' : 'size-3 bg-kohl')} />
          </button>
          <div className="relative h-12 min-w-0 flex-1">
            {recording ? (
              <canvas ref={canvas} className="absolute inset-0 h-full w-full text-ink" aria-hidden="true" />
            ) : ticks ? (
              <div className="absolute inset-0 flex items-center"><Waveform ticks={ticks} className="w-full" /></div>
            ) : (
              <span className="absolute inset-x-0 top-1/2 h-px bg-ink" aria-hidden="true" />
            )}
          </div>
          <span className={cx('data-mono w-[78px] shrink-0 text-right', recording && remaining <= 5 ? 'font-medium text-saffron-ink' : 'text-ink-soft')} aria-live="off">
            {recording ? `0:${String(Math.floor(elapsed)).padStart(2, '0')} / 0:30` : phase === 'transcribing' ? 'listening…' : 'hold · tap'}
          </span>
        </div>
      ) : (
        <p className="text-small text-ink-soft">Voice isn’t supported in this browser. Typing works just as well.</p>
      )}

      <div>
        <label htmlFor={`${testId}-text`} className="sr-only">
          {mode === 'voice' ? 'Your words (tap to edit)' : 'Type instead'}
        </label>
        <textarea
          id={`${testId}-text`}
          ref={typedRef}
          value={text}
          onChange={(e) => { setText(e.target.value); if (!recording) setMode(ticks ? 'voice' : 'text'); }}
          placeholder={recording ? 'Listening…' : placeholder}
          rows={2}
          aria-live="polite"
          data-testid="typed-input"
          className="w-full resize-none border-0 border-b border-rule bg-transparent pb-2 text-[17px] leading-[25px] text-ink placeholder:text-ink-soft/80 focus:border-kohl focus:outline-none focus-visible:outline-none"
        />
        <div className="mt-1 flex items-center justify-between gap-3">
          <MonoLabel className="text-[10px]">{mode === 'voice' && text ? 'tap the text to edit' : 'type instead — always fine'}</MonoLabel>
          {onSubmit && (
            <button
              type="button"
              disabled={!canSubmit || recording}
              onClick={() => onSubmit(text.trim(), mode)}
              className="min-h-11 font-serif text-[20px] text-kohl underline decoration-rule-strong underline-offset-[5px] disabled:no-underline disabled:opacity-35"
              data-testid="submit-text"
            >
              {submitLabel ?? 'Ask →'}
            </button>
          )}
        </div>
        {note && <p className="text-small mt-2 text-ink-soft" role="status">{note}</p>}
        {!browserSpeechRecognition() && !sarvamUsable() && micSupported && phase === 'idle' && !note && (
          <p className="sr-only">Voice notes are recorded but can’t be transcribed in this browser; please type.</p>
        )}
      </div>
    </div>
  );
}
