import { chromium, devices } from '@playwright/test';
const b = await chromium.launch();
const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto('http://localhost:3400/');
await vis('pick-minoxidil-5').click(); await vis('start-week').click(); await vis('skip-bother').click(); await vis('take-photo').click();
await vis('guided-camera').waitFor(); await p.waitForTimeout(400);
await p.screenshot({ path: 'qa-results/screens/05-camera-modal-viewport-mobile.png' });
await b.close();
