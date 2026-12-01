'use client';
// Speech-to-text: our server (Groq Whisper, then Sarvam) → browser Web Speech API fallback → typing.
import { loadAIStatus, markDegraded, sttUsable } from '@/lib/ai/status';
import type { Language } from '@/lib/settings';
import { toWav16k } from './wav';
import { tidyHinglish } from './romanize';

type SR = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null; start(): void; stop(): void; abort(): void;
};

export function browserSpeechRecognition(): (new () => SR) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export async function transcribeOnServer(blob: Blob, language: Language): Promise<string | null> {
  await loadAIStatus();
  if (!sttUsable()) return null;
  try {
    const wav = await toWav16k(blob);
    const fd = new FormData();
    fd.append('file', wav, 'note.wav');
    fd.append('language', language);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15_000);
    const r = await fetch('/api/voice/stt', { method: 'POST', body: fd, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { transcript?: string };
    return tidyHinglish((j.transcript ?? '').trim()) || null;
  } catch {
    markDegraded('stt');
    return null;
  }
}

/** Live browser recognition (used only when server speech-to-text isn't usable). Returns a stop() that resolves the final text. */
export function startBrowserRecognition(language: Language, onPartial: (t: string) => void): { stop: () => Promise<string> } | null {
  const Ctor = browserSpeechRecognition();
  if (!Ctor) return null;
  const rec = new Ctor();
  // Indian English: English words stay English and everything comes back in English letters
  // (hi-IN writes "hair fall" as "हेयर फॉल", which he can't read).
  rec.lang = 'en-IN';
  rec.continuous = true;
  rec.interimResults = true;
  let finalText = '';
  let interim = '';
  rec.onresult = (e) => {
    interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript + ' ';
      else interim += r[0].transcript;
    }
    onPartial(tidyHinglish((finalText + interim).trim()));
  };
  let ended: () => void = () => {};
  const done = new Promise<void>((res) => (ended = res));
  rec.onend = () => ended();
  rec.onerror = () => ended();
  try { rec.start(); } catch { return null; }
  return {
    stop: async () => {
      try { rec.stop(); } catch {}
      await Promise.race([done, new Promise((r) => setTimeout(r, 1500))]);
      return tidyHinglish((finalText + interim).trim());
    },
  };
}
