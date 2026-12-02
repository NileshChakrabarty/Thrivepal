// Console errors and page errors on every page (production build).
//   node tests/qa/tools/console.mjs [url]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3500';
const b = await chromium.launch(); const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
const errs = []; let at = '';
p.on('pageerror', (e) => errs.push(`${at} pageerror: ${String(e).slice(0, 160)}`));
p.on('console', (m) => { if (m.type() === 'error') errs.push(`${at} console: ${m.text().slice(0, 160)}`); });
const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
for (const path of ['/', '/sign-up', '/sign-in', '/story', '/about', '/nope']) { at = path; await p.goto(url + path); await p.waitForTimeout(1500); }
at = 'example'; await p.goto(url + '/'); await v('welcome-example-kabir').click(); await v('submit-text').click(); await v('answer-card').waitFor(); await p.waitForTimeout(800);
for (const path of ['/progress', '/photos', '/answers', '/decide?mode=refill', '/decide?mode=stop', '/insights', '/privacy']) { at = path; await p.goto(url + path); await p.waitForTimeout(1200); }
await b.close();
console.log(errs.length ? errs.join('\n') : 'no console errors');
