// Home for each category (hair, beard, dandruff, energy), light and dark, phone: category colours must read well.
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const b = await chromium.launch();
const CAT = { 'beard-minoxidil': 'beard', 'keto-shampoo': 'dandruff', 't-booster': 'energy' };
for (const [prod, concern] of Object.entries(CAT)) for (const theme of ['day', 'night']) {
  const ctx = await b.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce' });
  await ctx.addInitScript((t) => { const s = JSON.parse(localStorage.getItem('tp-settings') || '{}'); s.theme = t; localStorage.setItem('tp-settings', JSON.stringify(s)); }, theme);
  const p = await ctx.newPage(); const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Cat', email: `e2e+cat${Date.now()}${prod}${theme}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
  await p.goto(url + '/'); await v(`concern-${concern}`).click(); await v(`pick-${prod}`).click(); await v('start-1-3m').click(); await v('skip-bother').click();
  if (await v('skip-photos').isVisible({ timeout: 1500 }).catch(() => false)) await v('skip-photos').click();
  await v('home').waitFor(); await p.waitForTimeout(800);
  await v('where-you-are').screenshot({ path: `qa-results/cat-${concern}-${theme}.png` });
  await ctx.close();
}
await b.close();
console.log('done');
