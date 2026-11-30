'use client';
// Browser → our own route handlers only. Keys never leave the server.
// Every call has a time budget and a local fallback; outages (5xx, network) mark AI degraded for the session.
import type { z } from 'zod';
import { llmUsable, loadAIStatus, markDegraded } from './status';

export type AISource = 'ai' | 'fallback';

// After one of our own timeouts, skip AI for a while so the next call in the same question doesn't wait
// out the full timeout again (QA-06). Outages (5xx, network) still switch AI off for the session.
const SLOW_PAUSE_MS = 120_000;
let slowUntil = 0;
const IMAGE_ENDPOINTS = new Set(['label', 'compare', 'shed', 'closeup']);

export async function callAI<T>(
  endpoint: 'label' | 'compare' | 'shed' | 'closeup' | 'baseline' | 'classify' | 'answer',
  body: unknown,
  schema: z.ZodType<T>,
  timeoutMs?: number,
): Promise<{ data: T; source: 'ai' } | { data: null; source: 'fallback' }> {
  await loadAIStatus();
  if (!llmUsable() || Date.now() < slowUntil) return { data: null, source: 'fallback' };
  const ctrl = new AbortController();
  // Server budgets: 10 s for photos, 8 s for text — plus a little for the network.
  const timer = setTimeout(() => ctrl.abort(), timeoutMs ?? (IMAGE_ENDPOINTS.has(endpoint) ? 11_000 : 9_000));
  try {
    const r = await fetch(`/api/ai/${endpoint}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!r.ok) {
      // 429 = provider busy (free-tier token limit): fall back for this call only, try AI again next time.
      if (r.status >= 500) markDegraded('llm');
      return { data: null, source: 'fallback' };
    }
    const parsed = schema.safeParse(await r.json());
    return parsed.success ? { data: parsed.data, source: 'ai' } : { data: null, source: 'fallback' };
  } catch {
    // Our own timeout: fall back for this call only. A network failure: stop waiting on AI this session.
    if (ctrl.signal.aborted) slowUntil = Date.now() + SLOW_PAUSE_MS;
    else markDegraded('llm');
    return { data: null, source: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}

/** Downscale to ≤ 1024 px longest side, JPEG q≈0.8, return base64 (no data: prefix). */
export async function imageToBase64(src: Blob | HTMLCanvasElement, max = 1024): Promise<string> {
  let canvas: HTMLCanvasElement;
  if (src instanceof HTMLCanvasElement) {
    canvas = src;
  } else {
    const bmp = await createImageBitmap(src);
    canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    canvas.getContext('2d')!.drawImage(bmp, 0, 0);
  }
  const scale = Math.min(1, max / Math.max(canvas.width, canvas.height));
  const out = document.createElement('canvas');
  out.width = Math.round(canvas.width * scale);
  out.height = Math.round(canvas.height * scale);
  out.getContext('2d')!.drawImage(canvas, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.8).split(',')[1];
}
