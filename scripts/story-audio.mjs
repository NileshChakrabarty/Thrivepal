// Regenerates the story narration from content/story.ts (so words and audio never drift).
//   npx tsx scripts/story-audio.mjs [--voice Charon] [--only id,id]
// Uses Gemini TTS (GOOGLE_AI_API_KEY in .env.local) → WAV → AAC .m4a via macOS `afconvert`.
// Writes public/story/audio/<id>.m4a and manifest.json (the exact words each file says).
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { CHAPTERS } from '../content/story.ts';

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
}
const key = process.env.GOOGLE_AI_API_KEY;
if (!key) throw new Error('GOOGLE_AI_API_KEY missing');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const voice = arg('--voice', 'Charon');
const only = arg('--only', '')?.split(',').filter(Boolean);
const OUT = 'public/story/audio';
mkdirSync(OUT, { recursive: true });
const manifestPath = `${OUT}/manifest.json`;
let manifest = {};
try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch {}

async function tts(text) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      }),
    });
    if (r.status === 429 || r.status >= 500) { console.log(`  rate-limited, retrying in ${15 * (attempt + 1)}s`); await new Promise((res) => setTimeout(res, 15000 * (attempt + 1))); continue; }
    if (!r.ok) throw new Error(`tts ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    return Buffer.from(j.candidates[0].content.parts[0].inlineData.data, 'base64');
  }
  throw new Error('tts kept failing');
}

for (const c of CHAPTERS) {
  if (only?.length && !only.includes(c.id)) continue;
  if (!only?.length && manifest[c.id]?.text === c.narration && manifest[c.id]?.voice === voice) { console.log(`= ${c.id} (unchanged)`); continue; }
  const wav = await tts(c.narration);
  const tmp = `${OUT}/${c.id}.wav`;
  writeFileSync(tmp, wav);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', tmp, `${OUT}/${c.id}.m4a`]);
  rmSync(tmp);
  const dur = Number(/estimated duration: ([\d.]+)/.exec(execFileSync('afinfo', [`${OUT}/${c.id}.m4a`]).toString())?.[1] ?? 0);
  manifest[c.id] = { text: c.narration, voice, model: 'gemini-3.8-flash-tts', seconds: Math.round(dur * 10) / 10 };
  console.log(`✓ ${c.id} ${manifest[c.id].seconds}s`);
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n'); // after each file, so a failure keeps progress
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
