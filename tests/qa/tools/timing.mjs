// Measures what an evaluator feels: how soon taps work after load, and how long each screen takes to respond.
//   node tests/qa/tools/timing.mjs [url]
import { chromium } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
const p = await ctx.newPage();
const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
const t = async (label, fn) => { const s = Date.now(); await fn(); console.log(label.padEnd(44), `${Date.now() - s} ms`); };
const email = `e2e+timing${Date.now()}@example.com`;
const r = await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Timing Test', email, password: 'test-password-123' }, headers: { origin: url } });
await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
if (!r.ok()) throw new Error('sign-up ' + r.status());
await t('load / until product picker is tappable', async () => { await p.goto(url + '/'); await v('pick-minoxidil-5').click({ trial: true }); });
await t('tap product → next step', async () => { await v('pick-minoxidil-5').click(); await v('start-week').waitFor(); });
await v('start-week').click(); await v('skip-bother').click(); await v('skip-photos').click();
await t('setup done → home', async () => { await v('home').waitFor(); });
await t('menu → "I want to stop" screen', async () => { await v('menu-button').click(); await v('menu-stop').click(); await v('stop-flow').waitFor(); });
await t('tap a reason → reply', async () => { await v('reason-too_early').click(); await v('stop-path-too_early').waitFor(); });
await t('menu → refill screen', async () => { await v('menu-button').click(); await v('menu-refill').click(); await v('refill-flow').waitFor(); });
await p.goto(url + '/'); await v('typed-input').waitFor();
await t('typed question → follow-up (AI classify)', async () => { await v('typed-input').fill('my scalp itches after applying it'); await v('submit-text').click(); await v('triggers-continue').waitFor({ timeout: 30000 }); });
await t('follow-up → answer (AI wording)', async () => { await v('triggers-continue').click(); await v('answer-card').waitFor({ timeout: 30000 }); });
await t('full reload of /decide?mode=stop', async () => { await p.goto(url + '/decide?mode=stop'); await v('stop-flow').waitFor(); });
await b.close();
