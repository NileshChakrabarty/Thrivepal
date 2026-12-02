// Layout shift (CLS) per page: content that jumps after load makes taps land on the wrong thing.
//   node tests/qa/tools/cls.mjs [url]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Pixel 7'] });
await ctx.addInitScript(() => { window.__cls = 0; window.__shifts = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: +e.value.toFixed(3), who: (e.sources || []).map((s) => s.node?.dataset?.testid || s.node?.nodeName).join(',') }); } }).observe({ type: 'layout-shift', buffered: true }); });
const p = await ctx.newPage();
const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
const measure = async (name, path) => { await p.goto(url + path); await p.waitForTimeout(3000); const r = await p.evaluate(() => ({ cls: +window.__cls.toFixed(3), shifts: window.__shifts.filter((s) => s.v >= 0.01).slice(0, 4) })); console.log(name.padEnd(16), r.cls, JSON.stringify(r.shifts)); };
await measure('welcome', '/');
await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Cls', email: `e2e+cls${Date.now()}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
await p.goto(url + '/'); await v('concern-energy').click(); await v('pick-t-booster').click(); await v('start-week').click(); await v('skip-bother').click(); await v('home').waitFor();
for (const [n, path] of [['home', '/'], ['progress', '/progress'], ['photos', '/photos'], ['answers', '/answers'], ['refill', '/decide?mode=refill'], ['account', '/account'], ['privacy', '/privacy']]) await measure(n, path);
await b.close();
