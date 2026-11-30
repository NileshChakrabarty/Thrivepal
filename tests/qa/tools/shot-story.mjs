// Screenshots every story chapter at desktop and mobile size: node tests/qa/tools/shot-story.mjs [url] [outdir]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3700';
const out = process.argv[3] ?? 'qa-results/story';
const b = await chromium.launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }]]) {
  const p = await (await b.newContext(opts)).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(url + '/');
  await p.locator('[data-testid="see-example"]:visible').first().click();
  await p.locator('[data-testid="story"]').waitFor();
  for (let i = 0; i < 10; i++) {
    await p.waitForTimeout(700); // measuring: let entry animations and images settle before the screenshot
    const id = await p.locator('[data-testid="story"]').getAttribute('data-chapter');
    await p.screenshot({ path: `${out}/story-${String(i).padStart(2, '0')}-${id}-${name}.png` });
    if (i === 4) { await p.locator('[data-testid="submit-text"]:visible').first().click(); await p.locator('[data-testid="story"][data-chapter="answer"]').waitFor(); continue; }
    if (i < 9) await p.locator('[data-testid="story-next"]:visible').first().click();
  }
  console.log(name, 'errors:', errs.length ? errs : 'none');
}
await b.close();
