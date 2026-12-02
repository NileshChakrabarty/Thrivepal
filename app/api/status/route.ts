import { connection } from 'next/server';
import { aiDisabled } from '@/lib/server/env';
import { llmKey } from '@/lib/server/llm';
import { groqSttKey } from '@/lib/server/whisper';
import { sarvamKey } from '@/lib/server/sarvam';
import { googleConfigured } from '@/lib/server/auth';

// Reports which features have a provider configured — booleans only, never keys or provider names.
export async function GET() {
  await connection();
  const off = aiDisabled();
  return Response.json(
    { llm: !off && !!llmKey(), stt: !off && !!(groqSttKey() || sarvamKey()), tts: !off && !!sarvamKey(), google: googleConfigured() },
    { headers: { 'cache-control': 'no-store' } },
  );
}
