// Which API keys work? Makes a throwaway Clerk account, asks the site's key check, prints the result, and deletes
// the account. Never prints a key.   node scripts/check-keys.mjs [url]   (default: https://thrivepal.vercel.app)
import { bearer, createTestUser, deleteTestUser } from '../tests/clerk-users.mjs';

const url = (process.argv[2] ?? 'https://thrivepal.vercel.app').replace(/\/$/, '');
const user = await createTestUser({ name: 'Key check', tag: 'keys' });
try {
  const r = await fetch(`${url}/api/status/keys?fresh=1`, { headers: await bearer(user) });
  const j = await r.json();
  const icon = { working: '✅', rate_limited: '⏳', out_of_credit: '💸', invalid: '❌', unreachable: '⚠️' };
  console.log(`Key check · ${url} · ${j.checkedAt}`);
  for (const [svc, keys] of Object.entries(j.services ?? {})) {
    if (!keys.length) { console.log(`  ${svc.padEnd(11)} — no key set`); continue; }
    for (const k of keys) console.log(`  ${svc.padEnd(11)} key ${k.key}: ${icon[k.state] ?? '⚠️'} ${k.state}${k.detail ? ` · ${k.detail}` : ''}`);
  }
} finally {
  await deleteTestUser(user);
}
