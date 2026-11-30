// Repro: AI routes return 500; does a typed question reach an answer? Prints the screen state over time.
import { chromium } from '@playwright/test';
const url = process.argv[2] ?? 'https://thrivepal.vercel.app';
const mode = process.argv[3] ?? '500';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
p.on('console', (m) => console.log('console', m.type(), m.text().slice(0, 200)));
p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
p.on('framenavigated', (f) => { if (f === p.mainFrame()) console.log('nav', f.url()); });
if (mode === '500') await p.route('**/api/ai/**', (r) => r.fulfill({ status: 500, body: '{}' }));
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto(url);
await vis('pick-minoxidil-5').click(); await vis('start-week').click();
await vis('typed-input').fill('Hair fall worries me'); await vis('submit-text').click(); await vis('skip-photos').click();
await vis('home').waitFor();
await vis('typed-input').fill('my hair fall has increased a lot'); await vis('submit-text').click();
await vis('skip-capture').click(); console.log('skipped capture');
for (let i = 0; i < 8; i++) {
  await p.waitForTimeout(2000);
  const s = await p.evaluate(() => ({ url: location.pathname, testids: [...document.querySelectorAll('[data-testid]')].filter((e) => e.offsetParent).map((e) => e.dataset.testid).slice(0, 14).join(','), main: document.querySelector('main')?.innerText.slice(0, 120).replace(/\n/g, ' | ') }));
  console.log(i * 2 + 2, 's', JSON.stringify(s));
}
await p.screenshot({ path: 'qa-results/hang.png' });
await b.close();
