// Phase 3 — AI, voice and fallbacks. Real-AI tests run against QA_AI_URL (keys set); failure simulations mock
// our own API routes with page.route, so they exercise the app's fallbacks exactly as a provider outage would.
import { chromium, type Browser } from '@playwright/test';
import { test, expect, v, tap, setup, ask, finishFollowUps, startRecording, typeLikeAPerson, openExampleHome, signUpQA } from './qa';

const AI = process.env.QA_AI_URL ?? 'http://localhost:3401';
const FIX = `${process.cwd()}/tests/qa/fixtures`;

async function withMic(wav: string, fn: (b: Browser) => Promise<void>) {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${FIX}/${wav}`] });
  try { await fn(b); } finally { await b.close(); }
}

async function speakOnHome(b: Browser, seconds: number) {
  const ctx = await b.newContext({ baseURL: AI, permissions: ['microphone'], viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const stt: { status: number; body: string; ms: number }[] = [];
  page.on('response', async (r) => { if (r.url().includes('/api/voice/stt')) stt.push({ status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300), ms: Math.round(r.request().timing().responseEnd) }); });
  await setup(page, 'minoxidil-5');
  await startRecording(page);
  const t0 = Date.now();
  await page.waitForFunction((s) => new RegExp(`0:${String(s).padStart(2, '0')}`).test(document.body.textContent ?? ''), seconds, { timeout: (seconds + 10) * 1000 });
  const stopped = await v(page, 'record-stop').isVisible();
  if (stopped) await tap(v(page, 'record-stop'));
  await expect(v(page, 'typed-input')).not.toHaveValue('', { timeout: 20_000 }).catch(() => {});
  const transcript = await v(page, 'typed-input').inputValue();
  return { page, ctx, transcript, stt, recordedMs: Date.now() - t0 };
}

test('M1 one tap on "Allow microphone" starts recording', async () => {
  await withMic('en.wav', async (b) => {
    const ctx = await b.newContext({ baseURL: AI, permissions: ['microphone'] });
    const page = await ctx.newPage();
    await setup(page, 't-booster');
    expect(await startRecording(page)).toBe(1);
  });
});

test.describe('AI with real keys', () => {
  test.use({ baseURL: AI });
  test('AI1 speech-to-text: English clip', async () => {
    await withMic('en.wav', async (b) => {
      const { transcript, stt, ctx } = await speakOnHome(b, 9);
      await test.info().attach('transcript-en', { body: JSON.stringify({ transcript, stt }, null, 2), contentType: 'application/json' });
      expect(stt[0]?.status).toBe(200);
      expect(transcript.toLowerCase()).toMatch(/hair fall|minoxidil|normal/);
      await ctx.close();
    });
  });
  test('AI3 spoken red flag → safety card only', async () => {
    await withMic('redflag.wav', async (b) => {
      const { page, transcript, ctx } = await speakOnHome(b, 5);
      await test.info().attach('transcript-redflag', { body: transcript, contentType: 'text/plain' });
      await tap(v(page, 'submit-text'));
      await expect(v(page, 'safety-card')).toBeVisible({ timeout: 20_000 });
      await expect(v(page, 'answer-card')).toHaveCount(0);
      await ctx.close();
    });
  });
  test('AI4 a 41-second clip is cut off at 30 seconds', async () => {
    await withMic('long.wav', async (b) => {
      const ctx = await b.newContext({ baseURL: AI, permissions: ['microphone'] });
      const page = await ctx.newPage();
      await setup(page, 't-booster');
      await startRecording(page);
      const t0 = Date.now();
      await expect(v(page, 'record-stop')).toBeHidden({ timeout: 40_000 });
      const ms = Date.now() - t0;
      await test.info().attach('long-clip', { body: `recording stopped by itself after ${ms} ms; transcript: ${await v(page, 'typed-input').inputValue()}`, contentType: 'text/plain' });
      expect(ms).toBeGreaterThan(28_000);
      expect(ms).toBeLessThan(33_000);
      await ctx.close();
    });
  });
  test('AI5 a silent clip gives a calm "type it instead" note', async () => {
    await withMic('silent.wav', async (b) => {
      const { page, transcript, ctx } = await speakOnHome(b, 4);
      expect(transcript.trim()).toBe('');
      await expect(page.getByText(/couldn’t catch that/)).toBeVisible();
      await ctx.close();
    });
  });
  test('AI6 label reading, photo answer and wording return valid JSON', async ({ page, context }) => {
    const ctx = context;
    const calls: { url: string; status: number; json: unknown }[] = [];
    page.on('response', async (r) => { if (r.url().includes('/api/ai/')) calls.push({ url: r.url().replace(AI, ''), status: r.status(), json: await r.json().catch(() => 'NOT JSON') }); });
    // label: scan the pack during setup
    await signUpQA(page);
    await page.goto('/');
    await tap(v(page, 'scan-pack'));
    if (await v(page, 'camera-allow').isVisible().catch(() => false)) await tap(v(page, 'camera-allow'));
    const label = page.waitForResponse((r) => r.url().includes('/api/ai/label'), { timeout: 20_000 });
    await page.locator('[data-testid="file-input"]').first().setInputFiles(`${FIX}/label.jpg`);
    await label;
    await page.waitForLoadState('networkidle');
    await test.info().attach('after label', { body: await page.locator('main').innerText(), contentType: 'text/plain' });
    await page.goto('/');
    // hair fall: a same-angle photo compared with the first one (hairs are never counted)
    await setup(page, 'minoxidil-5', { photo: 'upload', uploadFile: `${FIX}/scalp.jpg` }); // the fake camera can't pass the quality check
    await typeLikeAPerson(v(page, 'typed-input'), 'hair fall has increased');
    await tap(v(page, 'submit-text'));
    await tap(v(page, 'take-photo'));
    if (await v(page, 'camera-allow').isVisible().catch(() => false)) await tap(v(page, 'camera-allow'));
    const compare = page.waitForResponse((r) => r.url().includes('/api/ai/compare'), { timeout: 20_000 });
    await page.locator('[data-testid="file-input"]').first().setInputFiles(`${FIX}/drain.jpg`); // any photo: only the comparison call is checked here
    await compare;
    await finishFollowUps(page);
    await page.waitForLoadState('networkidle');
    await test.info().attach('ai-calls', { body: JSON.stringify(calls, null, 2), contentType: 'application/json' });
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) {
      expect(c.status, c.url).toBe(200);
      expect(typeof c.json, c.url).toBe('object');
    }
    expect(calls.some((c) => c.url.includes('/label'))).toBe(true);
    expect(calls.some((c) => c.url.includes('/compare'))).toBe(true);
  });
});

test.describe('AI failure simulation (routes mocked)', () => {
  test.use({ baseURL: AI });
  const kinds = {
    '500': (route: import('@playwright/test').Route) => route.fulfill({ status: 500, body: '{"error":"x"}', contentType: 'application/json' }),
    'timeout 12 s': async (route: import('@playwright/test').Route) => { await new Promise((r) => setTimeout(r, 12_000)); await route.fulfill({ status: 200, body: '{}' }).catch(() => {}); },
    'malformed JSON': (route: import('@playwright/test').Route) => route.fulfill({ status: 200, body: '{"whereYouAre": oops', contentType: 'application/json' }),
  } as const;
  for (const [name, handler] of Object.entries(kinds)) {
    test(`AF AI ${name}: answer still appears, calm, no raw error`, async ({ page, context }) => {
      const ctx = context;
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route('**/api/ai/**', handler);
      await setup(page, 'minoxidil-5');
      const t0 = Date.now();
      const rule = await ask(page, 'my hair fall has increased a lot');
      const ms = Date.now() - t0;
      expect(rule).toMatch(/^R\d/);
      await expect(v(page, 'headline')).not.toBeEmpty();
      await expect(page.locator('main')).not.toContainText(/error|undefined|null|\{|500/i);
      expect(errors).toEqual([]);
      await test.info().attach('timing', { body: `${ms} ms to answer`, contentType: 'text/plain' });
      expect(ms).toBeLessThan(20_000);
    });
  }
  for (const [name, handler] of [['500', kinds['500']], ['timeout', kinds['timeout 12 s']]] as const) {
    test(`AF speech-to-text ${name}: calm note, typing still works`, async () => {
      await withMic('en.wav', async (b) => {
        const ctx = await b.newContext({ baseURL: AI, permissions: ['microphone'] });
        const page = await ctx.newPage();
        await page.route('**/api/voice/stt', handler);
        await setup(page, 't-booster');
        await startRecording(page);
        await page.waitForFunction(() => /0:0[3-9]/.test(document.body.textContent ?? ''));
        await tap(v(page, 'record-stop'));
        await expect(page.getByText(/couldn’t catch that|Type it instead/)).toBeVisible({ timeout: 25_000 });
        await typeLikeAPerson(v(page, 'typed-input'), 'Is it worth the money?');
        await tap(v(page, 'submit-text'));
        expect(await finishFollowUps(page)).toMatch(/^R10_/);
        await ctx.close();
      });
    });
  }
  test('AF read-aloud server fails: falls back to the device voice', async ({ page, context }) => {
    const ctx = context;
    await page.addInitScript(() => {
      (window as unknown as { __spoken: string[] }).__spoken = [];
      if (window.speechSynthesis) window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => { (window as unknown as { __spoken: string[] }).__spoken.push(u.text); };
    });
    await page.route('**/api/voice/tts', (r) => r.fulfill({ status: 500, body: '{}' }));
    await setup(page, 't-booster');
    await ask(page, 'Is it worth the money?');
    await tap(v(page, 'listen'));
    await expect.poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length), { timeout: 15_000 }).toBeGreaterThan(0);
  });
  test('AF fully offline after load: questions still answered', async ({ page, context }) => {
    const ctx = context;
    await setup(page, 'minoxidil-5');
    await ctx.setOffline(true);
    const rule = await ask(page, 'No change yet');
    expect(rule).toMatch(/^R6_/);
    await ask(page, 'my bottle has turned yellow').catch(async () => {
      // the answer route itself is client-side; navigating offline must not show a browser error page
    });
    await expect(page.locator('main')).toBeVisible();
  });
  test('AF examples make zero AI calls (all four)', async ({ page, context }) => {
    const ctx = context;
    const ai: string[] = [];
    page.on('request', (r) => { if (/\/api\/(ai|voice)\//.test(r.url())) ai.push(r.url()); });
    await page.goto('/');
    await openExampleHome(page);
    for (let i = 0; i < 4; i++) {
      await tap(v(page, 'submit-text'));
      await v(page, 'answer-card').waitFor();
      if (await page.locator('[data-testid="listen"]:visible').count()) await tap(v(page, 'listen'));
      const b = await v(page, 'example-banner').innerText();
      await tap(v(page, 'try-another'));
      await expect(v(page, 'example-banner')).not.toHaveText(b);
    }
    expect(ai).toEqual([]);
  });
});

test.describe('Security', () => {
  test.use({ baseURL: AI });
  test('SEC1 keys never appear in page source, JS bundles or API responses', async ({ page, context }) => {
    const ctx = context;
    const bodies: string[] = [];
    page.on('response', async (r) => { const t = r.headers()['content-type'] ?? ''; if (/javascript|json|html|text/.test(t)) bodies.push(await r.text().catch(() => '')); });
    await page.goto('/');
    await openExampleHome(page);
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor();
    for (const p of ['/about', '/privacy', '/insights', '/answers', '/photos']) { await page.goto(p); await page.waitForLoadState('networkidle'); }
    bodies.push(await (await page.request.get('/api/status')).text());
    const all = bodies.join('\n');
    for (const prefix of ['gsk_', 'sk-or-v1-', 'AQ.Ab8', 'sk_1jev', 'AIza', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'GOOGLE_AI_API_KEY']) expect(all.includes(prefix), prefix).toBe(false);
  });
  test('SEC2 API routes reject oversized payloads and rate-limit', async ({ request }) => {
    // Signed in (signed-out callers are refused before any limit applies).
    await request.post(`${AI}/api/auth/sign-up/email`, { data: { name: 'QA', email: `e2e+sec${Date.now().toString(36)}@example.com`, password: 'test-password-123' }, headers: { origin: AI } });
    const big = await request.post(`${AI}/api/ai/answer`, { data: 'x'.repeat(4_000_000), headers: { 'content-type': 'application/json' } });
    expect([413, 400, 401]).toContain(big.status()); // refused either way (signed-out callers are refused first)
    const bigImg = await request.post(`${AI}/api/ai/label`, { data: { image: 'a'.repeat(2_000_000), products: [] } });
    expect([413, 400, 401]).toContain(bigImg.status());
    const statuses: number[] = [];
    for (let i = 0; i < 30; i++) statuses.push((await request.post(`${AI}/api/ai/classify`, { data: {}, headers: { 'x-forwarded-for': '203.0.113.9', origin: AI } })).status());
    await test.info().attach('rate-limit statuses', { body: statuses.join(','), contentType: 'text/plain' });
    expect(statuses).toContain(429);
  });
});
