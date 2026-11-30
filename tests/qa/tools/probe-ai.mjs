// Does a typed question on the AI server call /api/ai/*? Prints API traffic.
import { chromium } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3401';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
p.on('response', (r) => { if (r.url().includes('/api/')) console.log(r.status(), r.url().replace(url, '')); });
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto(url);
await vis('pick-minoxidil-5').click(); await vis('start-week').click();
await vis('typed-input').fill('hair fall worries me'); await vis('submit-text').click(); await vis('skip-photos').click();
await vis('typed-input').fill('my hair fall has increased'); await vis('submit-text').click();
await vis('answer-card').or(vis('capture-intro')).waitFor();
console.log('degraded:', await p.evaluate(() => sessionStorage.getItem('tp-degraded')));
await b.close();
