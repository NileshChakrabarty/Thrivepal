import { chromium, devices } from '@playwright/test';
const url = 'http://localhost:3311', out = process.argv[2];
const b = await chromium.launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }]]) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  await p.goto(url + '/'); await v('welcome').waitFor(); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/20-welcome-${name}.png`, fullPage: true });
  await v('welcome-example-kabir').click(); await v('submit-text').waitFor(); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/21-example-home-${name}.png`, fullPage: true });
  await v('submit-text').click(); await v('answer-card').waitFor(); await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/22-answer-${name}.png`, fullPage: true });
  await p.goto(url + '/progress'); await v('progress').waitFor(); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/23-progress-${name}.png`, fullPage: true });
  await p.goto(url + '/about'); await v('about').waitFor(); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/24-about-${name}.png`, fullPage: true });
  console.log(name, errs.length ? errs : 'no errors'); await ctx.close();
}
await b.close();
