// Which API keys work? Signs up a throwaway account, asks the site's key check, prints the result, and deletes
// the account. Never prints a key.   node scripts/check-keys.mjs [url]   (default: https://thrivepal.vercel.app)
const url = (process.argv[2] ?? 'https://thrivepal.vercel.app').replace(/\/$/, '');
const email = `e2e+keys${Date.now().toString(36)}@example.com`, password = 'test-password-123';
const h = { 'content-type': 'application/json', origin: url };
const su = await fetch(`${url}/api/auth/sign-up/email`, { method: 'POST', headers: h, body: JSON.stringify({ name: 'Key check', email, password }) });
if (!su.ok) { console.error(`sign-up failed (${su.status}) — try again in a minute`); process.exit(1); }
const cookie = su.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const r = await fetch(`${url}/api/status/keys?fresh=1`, { headers: { cookie } });
const j = await r.json();
const icon = { working: '✅', rate_limited: '⏳', out_of_credit: '💸', invalid: '❌', unreachable: '⚠️' };
console.log(`Key check · ${url} · ${j.checkedAt}`);
for (const [svc, keys] of Object.entries(j.services ?? {})) {
  if (!keys.length) { console.log(`  ${svc.padEnd(11)} — no key set`); continue; }
  for (const k of keys) console.log(`  ${svc.padEnd(11)} key ${k.key}: ${icon[k.state] ?? '⚠️'} ${k.state}${k.detail ? ` · ${k.detail}` : ''}`);
}
await fetch(`${url}/api/auth/delete-user`, { method: 'POST', headers: { ...h, cookie }, body: JSON.stringify({ password }) });
