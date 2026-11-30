'use client';
// Spoken replies: precomputed sample audio → Sarvam TTS (cached in IndexedDB) → browser speechSynthesis.
import { db } from '@/lib/db';
import { markDegraded, sarvamUsable, loadAIStatus } from '@/lib/ai/status';
import type { Language } from '@/lib/settings';

let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  current?.pause();
  current = null;
  try { window.speechSynthesis?.cancel(); } catch {}
}

export async function speak(opts: { text: string; cacheKey: string; staticSrc?: string; language: Language; onEnd?: () => void }): Promise<'static' | 'sarvam' | 'browser' | 'none'> {
  stopSpeaking();
  const play = async (src: string) => {
    const a = new Audio(src);
    a.onended = () => opts.onEnd?.();
    current = a;
    await a.play();
  };
  if (opts.staticSrc) {
    try { await play(opts.staticSrc); return 'static'; } catch {}
  }
  await loadAIStatus();
  const lang = opts.language === 'hi' ? 'hi-IN' : 'en-IN';
  if (sarvamUsable()) {
    try {
      const key = `tts:${opts.cacheKey}:${lang}`;
      let row = await db().blobs.get(key);
      if (!row) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 10_000);
        const r = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: opts.text.slice(0, 1200), language_code: lang }),
          signal: ctrl.signal,
        });
        clearTimeout(t);
        if (!r.ok) throw new Error(`tts ${r.status}`);
        const blob = await r.blob();
        await db().blobs.put({ id: key, blob, type: blob.type, createdAt: new Date().toISOString() });
        row = { id: key, blob, type: blob.type, createdAt: '' };
      }
      await play(URL.createObjectURL(row.blob));
      return 'sarvam';
    } catch {
      markDegraded('sarvam');
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(opts.text);
    u.lang = lang;
    u.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === lang) ?? voices.find((x) => x.lang.startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    u.onend = () => opts.onEnd?.();
    window.speechSynthesis.speak(u);
    return 'browser';
  }
  return 'none';
}
