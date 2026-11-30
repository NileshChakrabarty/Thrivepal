import { connection } from 'next/server';
import { aiDisabled } from '@/lib/server/env';

// Reports which providers are configured — booleans only, never keys.
export async function GET() {
  await connection();
  const off = aiDisabled();
  return Response.json(
    { gemini: !off && !!process.env.GEMINI_API_KEY, sarvam: !off && !!process.env.SARVAM_API_KEY },
    { headers: { 'cache-control': 'no-store' } },
  );
}
