import { describe, expect, it } from 'vitest';
import { encodeWav } from '@/lib/voice/wav';
import { compressWaveform } from '@/lib/utils/wave';

describe('voice helpers', () => {
  it('encodes a 16 kHz mono PCM16 WAV header', async () => {
    const wav = encodeWav(new Float32Array(16000), 16000);
    const v = new DataView(await wav.arrayBuffer());
    const tag = (o: number) => String.fromCharCode(...new Uint8Array(v.buffer, o, 4));
    expect(tag(0)).toBe('RIFF');
    expect(tag(8)).toBe('WAVE');
    expect(v.getUint16(22, true)).toBe(1); // mono
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint16(34, true)).toBe(16);
    expect(wav.size).toBe(44 + 32000);
  });
  it('compresses levels into n ticks in 0..1', () => {
    const t = compressWaveform(Array.from({ length: 500 }, (_, i) => Math.abs(Math.sin(i / 10))), 44);
    expect(t).toHaveLength(44);
    expect(Math.max(...t)).toBeLessThanOrEqual(1);
  });
});
