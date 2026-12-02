// Screenshots of the signed-in app with two treatments: picker, home, menu, refill, account, privacy, splash.
//   node tests/qa/tools/shot-app.mjs [url] [outdir]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const out = process.argv[3] ?? 'qa-results/app';
const b = await chromium.launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }]]) {
  const ctx = await b.newContext(opts);
  await ctx.route('https://manmatters.com/**', (r) => r.fulfill({ body: 'Man Matters' }));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${n}-${name}.png` }); };
  await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Rahul Mehta', email: `e2e+shots${Date.now()}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
  await p.goto(url + '/'); await v('product-tiles').waitFor(); await shot('01-picker');
  await v('pick-minoxidil-5').click(); await v('start-2-4').click(); await v('skip-bother').click(); await v('skip-photos').click();
  await v('home-top').waitFor(); await shot('02-home-one');
  await v('add-another').click(); await v('product-tiles').waitFor(); await v('concern-energy').click(); await shot('03-add');
  await v('pick-t-booster').click(); await v('start-1-3m').click(); await v('skip-bother').click();
  await v('home-top').waitFor(); await shot('04-home-two');
  await v('menu-button').click(); await v('menu').waitFor();
  await shot("05-menu");
  await p.keyboard.press('Escape'); await v('bell').click(); await shot('05b-bell'); await p.keyboard.press('Escape');
  await p.goto(url + '/decide?mode=refill'); await v('refill-flow').waitFor(); await shot('06-refill');
  await p.goto(url + '/decide?mode=stop'); await v('stop-flow').waitFor(); await shot('07-stop');
  await p.goto(url + '/account'); await v('member-card').waitFor(); await p.waitForTimeout(800); await shot('08-account');
  await p.goto(url + '/privacy'); await v('privacy').waitFor(); await shot('09-privacy');
  await p.goto(url + '/progress'); await v('progress').waitFor().catch(() => {}); await shot('11-progress');
  await p.goto(url + '/answers'); await shot('12-answers');
  const p2 = await ctx.newPage(); await p2.goto(url + '/?splash'); await p2.waitForTimeout(650); await p2.screenshot({ path: `${out}/10-splash-${name}.png` }); await p2.close();
  console.log(name, 'errors:', errs.length ? errs : 'none');
  await ctx.close();
}
await b.close();
