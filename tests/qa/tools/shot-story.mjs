// Screenshots the story picker and every step of one story at desktop and mobile size.
//   node tests/qa/tools/shot-story.mjs [url] [outdir] [story]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3700';
const out = process.argv[3] ?? 'qa-results/story';
const story = process.argv[4] ?? 'kabir';
const b = await chromium.launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }]]) {
  const p = await (await b.newContext(opts)).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(url + '/');
  await p.locator('[data-testid="see-example"]:visible').first().click();
  await p.locator('[data-testid="story-picker"]').waitFor();
  await p.waitForTimeout(500); // measuring: let entry animations settle before the screenshot
  await p.screenshot({ path: `${out}/story-${story}-00-picker-${name}.png` });
  await p.locator(`[data-testid="story-pick-${story}"]`).click();
  const total = Number(await p.locator('[data-testid="story-progress"]').getAttribute('aria-valuemax'));
  for (let i = 1; i <= total; i++) {
    await p.waitForFunction((n) => (document.querySelector('[data-testid="story"]')?.getAttribute('data-chapter') ?? '').length > 0 && location.hash.endsWith(`/${n}`), i);
    await p.waitForTimeout(800); // measuring: entry animation + scroll-into-view settle
    const id = (await p.locator('[data-testid="story"]').getAttribute('data-chapter')).split(':')[1];
    await p.screenshot({ path: `${out}/story-${story}-${String(i).padStart(2, '0')}-${id}-${name}.png` });
    if (i === total) break;
    const tapTarget = await p.evaluate(() => document.querySelector('[data-testid="spotlight"]') ? null : 'next');
    const label = await p.locator('[data-testid="story-next"]:visible').first().innerText().catch(() => '');
    if (label.includes('Skip this step')) {
      const target = id === 'tap' ? 'submit-text' : 'next-step'; // the real app's button
      await p.locator(`[data-testid="${target}"]:visible`).first().click();
    } else await p.locator('[data-testid="story-next"]:visible').first().click();
    void tapTarget;
  }
  console.log(name, 'errors:', errs.length ? errs : 'none');
}
await b.close();
