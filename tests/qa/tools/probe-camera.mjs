// Opens the app's guided camera (bottle) with a bright fake camera and reports the stream state.
import { chromium } from '@playwright/test';
const F = process.cwd() + '/tests/qa/fixtures';
const url = process.argv[2] ?? 'http://localhost:3400';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${F}/camera.y4m`] });
const p = await (await b.newContext({ permissions: ['camera'] })).newPage();
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto(url);
await vis('pick-minoxidil-5').click(); await vis('start-week').click(); await vis('skip-bother').click(); await vis('skip-photos').click();
await vis('typed-input').fill('my bottle has turned yellow'); await vis('submit-text').click();
await vis('take-photo').click();
if (await vis('camera-allow').isVisible().catch(() => false)) await vis('camera-allow').click();
await p.waitForTimeout(2500); // measuring: let the camera settle
const r = await p.evaluate(() => { const v = document.querySelector('video'); const t = v?.srcObject?.getTracks?.()[0]; return { track: t?.readyState ?? 'none', readyState: v?.readyState, w: v?.videoWidth }; });
console.log(JSON.stringify({ ...r, shutterEnabled: await vis('shutter').isEnabled() }));
await b.close();
