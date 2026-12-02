// Fails if any banned concept word appears in a user-facing string.
// Scans string literals and JSX text in app/, components/, lib/ (client copy) and content/ (shown text fields).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BANNED = [/quiet companion/i, /day[ -]?one/i, /\bday 1\b/i, /waits until you need it/i, /90 seconds/i, /\bjourneys?\b/i, /\bmoments?\b/i, /\bdoubts?\b/i, /\bbaselines?\b/i, /\bsignals?\b/i, /\bnudges?\b/i, /\binsights?\b/i, /\bverdicts?\b/i, /\bpersonas?\b/i, /sample journey/i, /\balmanac\b/i, /then\s*(&|&amp;|and)\s*now/i, /\bhinglish\b/i, /\bbhai\b/i, /\byaar\b/i, /\bmujhe\b/i, /\bnahi\b/i, /\bkya\b/i, /[\u0900-\u097F]/];
const ROOTS = ['app', 'components', 'lib', 'content'];
// Content JSON keys that are never shown to users.
const HIDDEN_KEYS = new Set(['id', 'productId', 'personaId', 'doubtType', 'key', 'kind', 'view', 'dimension', 'sourceStatus', 'audioSrc', 'url']);

const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.(tsx?|json)$/.test(f) && files.push(p); });
ROOTS.forEach(walk);

const hits = [];
for (const f of files) {
  if (f.startsWith('app/api/') || f.startsWith('lib/server/') || f.includes('/insights-seed') || f.endsWith('schemas.ts')) continue; // server prompts, data, schemas
  const src = readFileSync(f, 'utf8');
  if (f.endsWith('.json')) {
    const visit = (v, k) => {
      if (typeof v === 'string') { if (!HIDDEN_KEYS.has(k)) BANNED.forEach((b) => b.test(v) && hits.push(`${f}: "${v}"`)); }
      else if (Array.isArray(v)) v.forEach((x) => visit(x, k));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, x]) => (kk === 'nudges' ? null : visit(x, kk)));
    };
    visit(JSON.parse(src), '');
    continue;
  }
  // Strip comments, then look at string literals and JSX text only (not identifiers, imports or test ids).
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const jsx = f.endsWith('.tsx') ? '|>([^<>{}]+)<' : '';
  const re = new RegExp(`'([^'\\\\\\n]*(?:\\\\.[^'\\\\\\n]*)*)'|"([^"\\\\\\n]*(?:\\\\.[^"\\\\\\n]*)*)"|\`([^\`]*)\`${jsx}`, 'g');
  const isClassList = (t) => { const w = t.trim().split(/\s+/); return w.filter((x) => /[-:[\]/]/.test(x)).length >= w.length / 2; };
  const strings = [...code.matchAll(re)]
    .map((m) => (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').replace(/\$\{[^}]*\}/g, ' '))
    // keep prose: has a space, no code punctuation, not a Tailwind class list
    .filter((s) => /\s/.test(s.trim()) && !/=>|===|;|\?\?|&&|\|\||\bconst\b|\breturn\b|^Unknown /.test(s) && !isClassList(s));
  for (const s of strings) BANNED.forEach((b) => b.test(s) && hits.push(`${f}: "${s.trim().slice(0, 90)}"`));
}
if (hits.length) { console.log([...new Set(hits)].join('\n')); console.log(`\n${new Set(hits).size} banned-word hit(s)`); process.exit(1); }
console.log(`No banned words in user-facing strings (${files.length} files scanned).`);
