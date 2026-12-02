// Records the story narration and the examples' voices with NATURAL voices only (no device speech, no macOS `say`).
//   npx tsx scripts/story-audio.mjs --engine groq|gemini|sarvam [--only id,id] [--force]
// Engines (keys from .env.local):
//   groq   — Orpheus `canopylabs/orpheus-v1-english` (most expressive; the Groq org must accept the model's terms once)
//   gemini — `gemini-3.8-flash-tts` (free tier: 10 requests/day)
//   sarvam — Bulbul v3, Indian English (needs Sarvam credits)
// Writes public/story/audio/<story>-<step>.m4a + manifest.json, and public/audio/<persona>-day1.m4a,
// <persona>-answer.m4a + manifest.json. Lines already recorded with the same words and engine are skipped.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { STORYLINES } from '../content/story.ts';
import { PERSONAS, buildPersona } from '../content/personas/index.ts';
import { answerHeadline, twoSentences } from '@/lib/answers/copy';

for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
}
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const engine = arg('--engine', 'groq');
const only = (arg('--only', '') || '').split(',').filter(Boolean);
const force = process.argv.includes('--force');

// Who speaks: a calm narrator, and each man in his own voice.
const VOICES = {
  groq: { narrator: 'daniel', kabir: 'troy', arjun: 'austin', rohan: 'daniel', dev: 'troy' },
  gemini: { narrator: 'Charon', kabir: 'Puck', arjun: 'Fenrir', rohan: 'Orus', dev: 'Iapetus' },
  sarvam: { narrator: 'rahul', kabir: 'aditya', arjun: 'rahul', rohan: 'aditya', dev: 'rahul' },
}[engine];
if (!VOICES) throw new Error(`unknown engine ${engine}`);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function speak(text, voice) {
  for (let attempt = 0; attempt < 6; attempt++) {
    let r;
    if (engine === 'groq') {
      r = await fetch('https://api.groq.com/openai/v1/audio/speech', {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: 'canopylabs/orpheus-v1-english', voice, input: text, response_format: 'wav' }),
      });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
    } else if (engine === 'gemini') {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent', {
        method: 'POST',
        headers: { 'x-goog-api-key': process.env.GOOGLE_AI_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }),
      });
      if (r.ok) return Buffer.from((await r.json()).candidates[0].content.parts[0].inlineData.data, 'base64');
    } else {
      r = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ text, language_code: 'en-IN', model: 'bulbul:v3', speaker: voice, pace: 0.95, enable_preprocessing: true }),
      });
      if (r.ok) return Buffer.from((await r.json()).audios[0], 'base64');
    }
    const body = (await r.text()).slice(0, 240);
    if (r.status === 429 || r.status >= 500) { console.log(`  busy (${r.status}), retrying in ${20 * (attempt + 1)}s`); await wait(20000 * (attempt + 1)); continue; }
    throw new Error(`${engine} ${r.status}: ${body}`);
  }
  throw new Error(`${engine} kept failing`);
}

function job(dir, key, text, voice) {
  return { dir, key, text, voice };
}

const jobs = [
  ...STORYLINES.flatMap((l) => l.beats.map((b) => job('public/story/audio', `${l.id}-${b.id}`, b.narration, VOICES.narrator))),
  ...PERSONAS.flatMap((p) => {
    const b = buildPersona(p.id, new Date());
    const a = b.preparedAnswer;
    return [
      job('public/audio', `${p.id}-day1`, p.journey.baseline.transcript, VOICES[p.id] ?? VOICES.narrator),
      job('public/audio', `${p.id}-answer`, `${answerHeadline(a)} ${twoSentences(a.whatItMeans)}`, VOICES.narrator),
    ];
  }),
];

const manifests = {};
const load = (dir) => (manifests[dir] ??= existsSync(`${dir}/manifest.json`) ? JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) : {});
const save = (dir) => writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifests[dir], null, 2) + '\n');

for (const j of jobs) {
  if (only.length && !only.includes(j.key)) continue;
  mkdirSync(j.dir, { recursive: true });
  const m = load(j.dir);
  if (!force && m[j.key]?.text === j.text && m[j.key]?.engine === engine && existsSync(`${j.dir}/${j.key}.m4a`)) { console.log(`= ${j.key}`); continue; }
  const raw = await speak(j.text, j.voice);
  const tmp = `${j.dir}/${j.key}.src`;
  writeFileSync(tmp, raw);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', tmp, `${j.dir}/${j.key}.m4a`]);
  rmSync(tmp);
  const seconds = Number(/estimated duration: ([\d.]+)/.exec(execFileSync('afinfo', [`${j.dir}/${j.key}.m4a`]).toString())?.[1] ?? 0);
  m[j.key] = { text: j.text, engine, voice: j.voice, seconds: Math.round(seconds * 10) / 10 };
  save(j.dir);
  console.log(`✓ ${j.key} (${j.voice}, ${m[j.key].seconds}s)`);
}
