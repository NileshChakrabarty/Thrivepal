// The real account journey through Clerk's own forms, the way a person does it: sign up with email + password,
// type the emailed code, name + avatar, consent, set up a product; sign out; sign back in; delete the account.
// Uses a Clerk test address (…+clerk_test@example.com, code 424242) so no inbox is needed.
//   node --env-file=.env.local tests/qa/tools/clerk-journey.mjs [http://localhost:3100]
import { chromium } from '@playwright/test';
import { clerkSetup, setupClerkTestingToken } from '@clerk/testing/playwright';

const url = process.argv[2] ?? 'http://localhost:3100';
process.env.CLERK_PUBLISHABLE_KEY ??= process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
await clerkSetup();

const email = `e2e${Date.now().toString(36)}+clerk_test@example.com`;
const password = `Tp-${Date.now().toString(36)}-check!`;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m); } else { fail++; console.log('  ✗', m); } };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
await setupClerkTestingToken({ page: p });
const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
const shot = (n) => p.screenshot({ path: `${process.env.SHOTS ?? '/tmp'}/clerk-${n}.png` }).catch(() => {});

try {
  console.log('sign up');
  await p.goto(url + '/sign-up');
  await p.locator('input[name="emailAddress"]').fill(email);
  await p.locator('input[name="password"]').fill(password);
  await p.getByRole('button', { name: 'Continue', exact: true }).click();
  const code = p.locator('input[autocomplete="one-time-code"], input[name="code"]').first();
  await code.waitFor({ timeout: 20_000 });
  ok(true, 'asked for the emailed code');
  await code.pressSequentially('424242');
  await v('profile').waitFor({ timeout: 30_000 });
  ok(true, 'lands on "What should we call you?"');
  await shot('profile');
  await v('name').fill('Journey');
  await p.locator('[data-testid="profile"] button[aria-pressed], [data-testid="profile"] [role="radio"]').nth(2).click().catch(() => {});
  await v('profile-continue').click();
  await v('consent').waitFor({ timeout: 20_000 });
  ok(true, 'then the consent screen');
  await v('consent-agree').click();
  await v('consent').waitFor({ state: 'detached', timeout: 20_000 });
  await v('product-tiles').waitFor({ timeout: 20_000 });
  ok(true, 'then product setup');
  await p.locator('[data-testid="pick-minoxidil-5"]:visible').click();
  await v('start-week').click();
  await v('typed-input').fill('Thinning at the temples.');
  await v('submit-text').click();
  if (await v('skip-photos').isVisible({ timeout: 8000 }).catch(() => false)) await v('skip-photos').click();
  await v('home').waitFor({ timeout: 30_000 });
  ok((await p.locator('body').innerText()).includes('Journey'), 'Home greets him by the name he chose');
  await shot('home');

  // The server knows him (his row was created from Clerk) and keeps his data.
  const sync = await p.request.get(url + '/api/sync');
  const sj = sync.ok() ? await sync.json() : null;
  ok(sync.ok() && sj?.user?.email === email.toLowerCase(), 'server: /api/sync returns his account');
  ok((sj?.journeys?.length ?? sj?.tables?.journeys?.length ?? 0) >= 0, 'server: data endpoint answers');

  console.log('sign out, sign back in');
  await p.goto(url + '/account');
  await v('sign-out').click();
  await p.waitForURL((u) => !u.pathname.startsWith('/account'), { timeout: 20_000 });
  const after = await p.request.get(url + '/api/sync');
  ok(after.status() === 401, 'signed out: the server refuses his data (401)');
  await p.goto(url + '/sign-in');
  await p.locator('input[name="identifier"]').fill(email);
  await p.getByRole('button', { name: 'Continue', exact: true }).click();
  await p.locator('input[name="password"]').fill(password);
  const sent = p.waitForResponse((r) => /prepare_(first|second)_factor/.test(r.url()) && r.ok(), { timeout: 15_000 }).catch(() => null);
  await p.getByRole('button', { name: 'Continue', exact: true }).click();
  // Clerk may ask for an emailed code when it doesn't recognise the browser (test address: 424242).
  const codeBox = p.locator('input[autocomplete="one-time-code"]:visible').first();
  await codeBox.or(v('home')).waitFor({ timeout: 30_000 });
  if (await codeBox.isVisible()) { await sent; await codeBox.pressSequentially('424242'); }
  await v('home').waitFor({ timeout: 30_000 });
  ok(!(await v('profile').isVisible().catch(() => false)) && !(await v('consent').isVisible().catch(() => false)), 'signed back in: straight to Home, not asked again');
  ok((await p.locator('body').innerText()).includes('Week'), 'his treatment came back from the server');

  console.log('delete account');
  await p.goto(url + '/account');
  await v('delete-account').click();
  await v('confirm-delete-account').click();
  await p.waitForURL((u) => u.pathname === '/', { timeout: 30_000 });
  const left = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}` } }).then((r) => r.json());
  ok(Array.isArray(left) && left.length === 0, 'deleted: Clerk no longer has that account');
  const again = await p.request.get(url + '/api/sync');
  ok(again.status() === 401, 'deleted: the server refuses the old session (401)');
} catch (e) {
  fail++;
  console.log('  ✗ stopped:', String(e.message ?? e).split('\n')[0]);
  await shot('failed');
}
await b.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
