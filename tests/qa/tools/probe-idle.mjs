// Signed in on /privacy: which requests keep happening, and when does a tap start to work?
import { chromium, devices } from '@playwright/test';
const url = 'http://localhost:3600';
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Pixel 7'] });
const p = await ctx.newPage();
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto(url + '/sign-up');
await vis('name').fill('Probe'); await vis('email').fill(`e2e+idle${Date.now()}@example.com`); await vis('password').fill('test-password-123'); await vis('agree').check();
await vis('sign-up-submit').click();
await vis('consent').waitFor({ timeout: 20000 }); await vis('consent-all').click(); await vis('consent-agree').click(); // the consent step: agree to everything
await vis('product-tiles').waitFor();
const reqs = [];
const t0 = Date.now();
p.on('request', (r) => reqs.push(`${Date.now() - t0}ms ${r.method()} ${r.url().replace(url, '').slice(0, 60)}`));
await p.goto(url + '/privacy', { waitUntil: 'commit' });
let worked = -1;
for (let i = 0; i < 60; i++) {
  await p.waitForTimeout(100);
  const el = p.locator('[data-testid="toggle-discreet"]').first();
  if (!(await el.count())) continue;
  await el.click({ timeout: 1000 }).catch(() => {});
  if ((await el.getAttribute('aria-checked')) === 'true') { worked = Date.now() - t0; break; }
}
await p.waitForTimeout(4000);
console.log('toggle first worked at', worked, 'ms');
console.log(reqs.join('\n'));
await b.close();
