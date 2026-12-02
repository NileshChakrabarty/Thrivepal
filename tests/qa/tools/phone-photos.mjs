// Photos on a phone: which camera each spot asks for, the crown's self-timer, the review screen and My photos
// at phone size, and nothing wider than the screen.   node tests/qa/tools/phone-photos.mjs [url] [outdir] [fakeCam.y4m]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3401', out = process.argv[3] ?? 'qa-results', cam = process.argv[4];
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(cam ? [`--use-file-for-fake-video-capture=${cam}`] : [])] });
const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
for (const [label, dev] of [['iPhone 13', devices['iPhone 13']], ['Pixel 7', devices['Pixel 7']]]) {
  const ctx = await b.newContext({ ...dev, permissions: ['camera'] });
  await ctx.addInitScript(() => {
    window.__facing = [];
    const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => { window.__facing.push(c?.video?.facingMode?.ideal ?? '?'); return orig(c); };
  });
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Phone', email: `e2e+phone${Date.now()}${label.length}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } });
  await p.goto(url + '/'); await v('pick-minoxidil-5').click(); await v('start-2-4').click(); await v('skip-bother').click();
  // Temples: selfie camera
  await v('view-left_temple').click(); await v('take-photo').click(); await v('guided-camera').waitFor(); await p.waitForTimeout(1500);
  const f1 = await p.evaluate(() => window.__facing.at(-1));
  ok(`${label}: temples opens the selfie camera`, f1 === 'user', f1);
  ok(`${label}: shutter works without passing every check`, await v('shutter').isEnabled());
  await p.screenshot({ path: `${out}/phone-${label.replace(' ', '')}-camera.png` });
  ok(`${label}: camera fits the screen`, (await wide()) <= 1, `${await wide()} px wider`);
  await v('shutter').click(); await v('review-photo').waitFor({ timeout: 15000 });
  await p.screenshot({ path: `${out}/phone-${label.replace(' ', '')}-review.png`, fullPage: false });
  ok(`${label}: review shows Use / Retake`, (await v('use-photo').isVisible()) && (await v('retake').isVisible()));
  await v('use-photo').scrollIntoViewIfNeeded(); await v('use-photo').click(); await v('home').waitFor({ timeout: 20000 });
  // Crown from My photos: back camera + 5 s timer
  await p.goto(url + '/photos'); await v('add-photo').click(); await v('view-crown').click(); await v('open-camera').click(); await v('guided-camera').waitFor(); await p.waitForTimeout(1500);
  const f2 = await p.evaluate(() => window.__facing.at(-1));
  ok(`${label}: crown opens the back camera`, f2 === 'environment', f2);
  ok(`${label}: crown starts with the 5 s timer`, /5\s?s/.test(await v('shutter').innerText()), await v('shutter').innerText());
  const t0 = Date.now(); await v('shutter').click(); await v('review-photo').waitFor({ timeout: 12000 });
  const waited = (Date.now() - t0) / 1000;
  ok(`${label}: timer counts down, then takes the photo`, waited >= 4.5 && waited < 9, `${waited.toFixed(1)} s`);
  await v('use-photo').scrollIntoViewIfNeeded(); await v('use-photo').click(); await v('photo-saved').waitFor({ timeout: 15000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/phone-${label.replace(' ', '')}-myphotos.png`, fullPage: true });
  ok(`${label}: My photos shows both spots`, (await v('spot-left_temple').isVisible()) && (await v('spot-crown').isVisible()));
  ok(`${label}: My photos fits the screen`, (await wide()) <= 1, `${await wide()} px wider`);
  ok(`${label}: no page errors`, errors.length === 0, errors.join(' | ').slice(0, 200));
  await ctx.close();
}
await b.close();
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
