// Regression tests for the bugs fixed after the QA pass (docs/qa/report.md §7). AI disabled, like the rest of e2e.
import { expect, test } from '@playwright/test';
import { exampleHome, openExample, setupTyped, signUp, v } from './helpers';
import { AxeBuilder as Axe } from '@axe-core/playwright';

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  permissions: ['camera', 'microphone'],
});

const trackState = (page: import('@playwright/test').Page) =>
  page.evaluate(() => ((document.querySelector('[data-testid="guided-camera"] video') as HTMLVideoElement | null)?.srcObject as MediaStream | null)?.getVideoTracks()[0]?.readyState ?? 'none');

test('QA-01 the camera stream stays live after it starts, and after a flip', async ({ page }) => {
  await setupTyped(page);
  await v(page, 'typed-input').fill('my bottle has turned yellow');
  await v(page, 'submit-text').click();
  await v(page, 'take-photo').click();
  await v(page, 'camera-allow').click();
  await expect.poll(() => trackState(page)).toBe('live');
  // the old bug ended the track right after "live"; give it time to happen
  await page.waitForFunction(() => document.querySelector('[data-testid="guided-camera"] video') && (document.querySelector('[data-testid="guided-camera"] video') as HTMLVideoElement).currentTime > 0.5);
  expect(await trackState(page)).toBe('live');
  await page.getByRole('button', { name: 'Flip camera' }).click();
  await expect.poll(() => trackState(page)).toBe('live');
  await page.waitForFunction(() => (document.querySelector('[data-testid="guided-camera"] video') as HTMLVideoElement).currentTime > 0.5);
  expect(await trackState(page)).toBe('live');
});

test('QA-02 a Hinglish self-harm phrase shows only the self-harm safety card', async ({ page }) => {
  await setupTyped(page);
  await v(page, 'typed-input').fill('mujhe jeene ka mann nahi karta');
  await v(page, 'submit-text').click();
  await expect(v(page, 'safety-card')).toContainText('14416');
  await expect(v(page, 'answer-card')).toHaveCount(0);
});

test('QA-04 a red flag typed during setup shows only the safety card', async ({ page }) => {
  await signUp(page);
  await page.goto('/');
  await v(page, 'pick-t-booster').click();
  await v(page, 'start-week').click();
  await v(page, 'typed-input').fill('I have chest pain since starting');
  await v(page, 'submit-text').click();
  await expect(v(page, 'safety-card')).toContainText('112');
  await expect(v(page, 'home')).toHaveCount(0);
  await expect(v(page, 'setup')).toHaveCount(0);
});

test('QA-05 one tap on "Allow microphone" starts recording', async ({ page }) => {
  await setupTyped(page);
  await v(page, 'record-seal').click();
  await v(page, 'mic-allow').click();
  await expect(v(page, 'record-stop')).toBeVisible();
  await expect(v(page, 'mic-allow')).toHaveCount(0);
});

test('QA-06 when the AI hangs, a question waits out one timeout at most', async ({ page }) => {
  test.setTimeout(60_000);
  await page.route('**/api/status', (r) => r.fulfill({ json: { llm: true, stt: false, tts: false } }));
  await page.route('**/api/ai/**', () => { /* never answers */ });
  await setupTyped(page);
  const t0 = Date.now();
  await v(page, 'typed-input').fill('Is it worth the money?');
  await v(page, 'submit-text').click();
  await v(page, 'worth-unsure').click({ timeout: 15_000 });
  await expect(v(page, 'answer-card')).toBeVisible({ timeout: 30_000 });
  expect(Date.now() - t0).toBeLessThan(13_000);
});

test('QA-07 a rumour we have no answer for asks "What did you read?"', async ({ page }) => {
  await setupTyped(page);
  await v(page, 'typed-input').fill('I read on reddit that minoxidil is a scam');
  await v(page, 'submit-text').click();
  await expect(page.getByRole('heading', { name: 'What did you read?' })).toBeVisible();
  await page.locator('[data-testid^="rumour-"]:visible').first().click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R11_/, { timeout: 15_000 });
});

test('QA-08 answer screens pass colour contrast (green and doctor answers)', async ({ page }) => {
  const AxeBuilder = (await import('@axe-core/playwright')).default;
  for (const id of ['sample-kabir-now', 'sample-dev-now', 'sample-rohan-now', 'sample-arjun-now']) {
    await page.goto(`/answer/${id}`);
    await v(page, 'next-step').waitFor();
    await page.waitForTimeout(600); // measuring at rest: entry animations fade colours in
    const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    expect(r.violations.flatMap((x) => x.nodes.map((n) => `${id}: ${n.target.join(' ')}`))).toEqual([]);
  }
});

test('QA-09 offline after loading: questions still open their answer, and you can ask again', async ({ page, context }) => {
  await setupTyped(page);
  await context.setOffline(true);
  await v(page, 'chip-no_change').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R6_/, { timeout: 15_000 });
  await expect(v(page, 'headline')).not.toBeEmpty();
  await v(page, 'ask-again').click();
  await expect(v(page, 'home-chips')).toBeVisible();
  await v(page, 'chip-worth_it').click();
  await v(page, 'worth-unsure').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R10_/, { timeout: 15_000 });
  await v(page, 'next-step').click();
  await expect(v(page, 'home-chips')).toBeVisible();
  await context.setOffline(false);
});

test('QA-09 offline example: See answer still shows the answer', async ({ page, context }) => {
  await page.goto('/');
  await exampleHome(page);
  await context.setOffline(true);
  await v(page, 'submit-text').click();
  await expect(v(page, 'headline')).toHaveText('This is normal for week 5.', { timeout: 15_000 });
  await context.setOffline(false);
});

test('QA-26 with AI on, a bottle that turned yellow still gets the bottle check', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ json: { llm: true, stt: false, tts: false } }));
  await page.route('**/api/ai/**', (r) =>
    r.request().url().endsWith('/classify')
      ? r.fulfill({ json: { doubtType: 'rumour', details: { symptomKeys: [], rumourKey: null, mentionsRedFlag: false, redFlagKind: 'none', sentiment: 'worried' }, needsCapture: 'none' } })
      : r.fulfill({ status: 429, json: { error: 'busy' } }),
  );
  await setupTyped(page);
  await v(page, 'typed-input').fill('my bottle has turned yellow');
  await v(page, 'submit-text').click();
  await expect(v(page, 'capture-intro')).toContainText('Take a photo of the bottle.');
  await v(page, 'skip-capture').click();
  await v(page, 'q-smell-yes').click();
  await v(page, 'q-texture-no').click();
  await v(page, 'questions-continue').click();
  await expect(v(page, 'headline')).toHaveText('Don’t use this bottle.');
});

test('security headers on every page: no framing, no sniffing, strict referrer, camera/mic only here', async ({ page }) => {
  const r = await page.request.get('/');
  const h = r.headers();
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['permissions-policy']).toContain('camera=(self)');
});

test('dark mode stays readable: no contrast or a11y violations on Home, Progress and the menu', async ({ page }) => {
  await page.addInitScript(() => { const s = JSON.parse(localStorage.getItem('tp-settings') || '{}'); s.theme = 'night'; localStorage.setItem('tp-settings', JSON.stringify(s)); });
  await openExample(page, 'kabir');
  const scan = async () => (await new Axe({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((x) => `${x.id}: ${x.nodes[0]?.target.join(' ')}`);
  await page.waitForTimeout(1300);
  expect(await scan()).toEqual([]);
  await page.goto('/progress');
  await v(page, 'progress').waitFor();
  await page.waitForTimeout(1300);
  expect(await scan()).toEqual([]);
  await v(page, 'menu-button').click();
  await v(page, 'menu').waitFor();
  await page.waitForTimeout(500);
  expect(await scan()).toEqual([]);
});

test('standard session safety: cross-site writes refused, account pages need sign-in, sign-in says why', async ({ page, browser }) => {
  await setupTyped(page, 't-booster');
  // A write from another website, carrying his cookie, is refused (CSRF)
  const evil = await page.request.post('/api/sync', { data: { changes: [] }, headers: { origin: 'https://evil.example.com' } });
  expect(evil.status()).toBe(401);
  const ok = await page.request.post('/api/sync', { data: { changes: [] }, headers: { origin: new URL(page.url()).origin } });
  expect(ok.status()).toBe(200);
  // Signed out → account-only pages go to sign in
  const anon = await (await browser.newContext()).newPage();
  await anon.goto('/add');
  await expect(anon).toHaveURL(/\/sign-in\?next=/);
  // Sign-in explains an inactivity sign-out
  await anon.goto('/sign-in?reason=idle');
  await expect(v(anon, 'signed-out-reason')).toContainText('30 minutes');
});

test('inactivity: coming back after 30+ idle minutes signs him out, clears the device, and lands on sign-in', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await expect(v(page, 'home')).toBeVisible();
  // Pretend his last activity was 31 minutes ago (closed laptop), then come back
  await page.evaluate(() => localStorage.setItem('tp-last-active', String(Date.now() - 31 * 60_000)));
  await page.goto('/progress');
  await expect(page).toHaveURL(/\/sign-in\?reason=idle/, { timeout: 15_000 });
  await expect(v(page, 'signed-out-reason')).toContainText('30 minutes');
  const left = await page.evaluate(() => new Promise<number>((res) => {
    const rq = indexedDB.open('thrivepal');
    rq.onsuccess = () => { const db = rq.result; if (!db.objectStoreNames.contains('journeys')) return res(0); const c = db.transaction('journeys').objectStore('journeys').count(); c.onsuccess = () => res(c.result); };
    rq.onerror = () => res(0);
  }));
  expect(left).toBe(0); // nothing personal left on the device
  const s = await page.request.get('/api/auth/get-session');
  expect(await s.json()).toBeNull(); // and the server session is gone
});

test('sign out from the menu signs out every open tab', async ({ page }) => {
  await setupTyped(page, 't-booster');
  const other = await page.context().newPage();
  await other.goto('/');
  await expect(v(other, 'home')).toBeVisible({ timeout: 15_000 });
  await v(page, 'menu-button').click();
  await v(page, 'menu-sign-out').click();
  await expect(v(page, 'welcome')).toBeVisible({ timeout: 15_000 });
  await expect(other).toHaveURL(/\/sign-in\?reason=other-tab/, { timeout: 15_000 });
});

test('every action leads somewhere real: doctor → Man Matters doctors, products → their page, check-in → calendar', async ({ page }) => {
  await setupTyped(page, 't-booster');
  // Check-in row on Home offers a reminder: Google Calendar, pre-filled (no permission asked), or a calendar file
  await page.context().route('https://calendar.google.com/**', (r) => r.fulfill({ body: 'calendar' })); // no real Google in tests
  const [gc] = await Promise.all([page.waitForEvent('popup'), v(page, 'checkin-remind').click()]);
  const gu = new URL(gc.url());
  expect(gu.host).toBe('calendar.google.com');
  expect(gu.searchParams.get('action')).toBe('TEMPLATE');
  expect(gu.searchParams.get('text')).not.toMatch(/shilajit|energy|stamina/i);
  expect(gu.searchParams.get('dates')).toMatch(/^\d{8}\/\d{8}$/);
  await gc.close();
  const [dl] = await Promise.all([page.waitForEvent('download'), v(page, 'checkin-remind-file').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.ics$/);
  // Product photo on Progress opens that exact product on manmatters.com, tagged
  await page.goto('/progress');
  await expect(v(page, 'view-on-mm')).toHaveAttribute('href', /^https:\/\/manmatters\.com\/dp\/.*utm_medium=product/);
  // Doctor notes lead to Man Matters' verified doctors
  const j = await page.evaluate(() => new Promise<string>((res) => { const rq = indexedDB.open('thrivepal'); rq.onsuccess = () => { const r = rq.result.transaction('journeys').objectStore('journeys').getAll(); r.onsuccess = () => res(r.result[0].id); }; }));
  await page.goto(`/doctor-summary/${j}`);
  await expect(v(page, 'book-consult')).toHaveAttribute('href', /experts-landing\?utm_source=thrivepal/);
  await expect(page.locator('main')).not.toContainText(/free (doctor )?call/i); // nothing we can't verify
  expect((await (await page.request.get('/api/status')).json()).google).toBe(false);
});
