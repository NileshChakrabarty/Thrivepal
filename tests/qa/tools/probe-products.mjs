// Every product × every worry chip: set up a treatment, tap the chip, answer any follow-up, record the answer.
//   node tests/qa/tools/probe-products.mjs [url] [start-testid]
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const start = process.argv[3] ?? 'start-1-3m';
const PRODUCTS = (process.env.ONLY ?? 'minoxidil-5,oral-minoxidil,hair-serum,biotin-gummies,dht-shampoo,beard-minoxidil,keto-shampoo,t-booster').split(',');
const CONCERN = { 'minoxidil-5': 'hair', 'oral-minoxidil': 'hair', 'hair-serum': 'hair', 'biotin-gummies': 'hair', 'dht-shampoo': 'hair', 'beard-minoxidil': 'beard', 'keto-shampoo': 'dandruff', 't-booster': 'energy' };
const b = await chromium.launch();
const rows = [];
for (const prod of PRODUCTS) {
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const seen = async (id, ms = 400) => v(id).isVisible({ timeout: ms }).catch(() => false);
  await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Probe', email: `e2e+probe${Date.now()}${prod}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
  await p.goto(url + '/'); await v(`concern-${CONCERN[prod]}`).click(); await v(`pick-${prod}`).click(); await v(start).click(); await v('skip-bother').click();
  if (await seen('skip-photos', 2000)) await v('skip-photos').click();
  await v('home').waitFor();
  const chips = await p.locator('[data-testid="home-chips"] [data-testid^="chip-"]:visible').evaluateAll((els) => els.map((e) => [e.getAttribute('data-testid'), e.textContent]));
  for (const [id, label] of chips) {
    if (id === 'chip-something_else') continue;
    await p.goto(url + '/'); await v('home').waitFor();
    await v(id).click();
    const steps = [];
    for (let i = 0; i < 8; i++) {
      if (await seen('answer-card', 600)) break;
      if (await seen('safety-card', 100)) { steps.push('SAFETY'); break; }
      const step = await p.locator('[data-testid="ask-step"]:visible h2, [data-testid="capture-intro"]:visible h2').first().textContent({ timeout: 300 }).catch(() => null);
      if (step) steps.push(step);
      if (await seen('worth-unsure', 100)) await v('worth-unsure').click();
      else if (await seen('skip-capture', 100)) await v('skip-capture').click();
      else if (await seen('q-smell-no', 100)) { await v('q-smell-no').click(); await v('q-texture-no').click(); await v('questions-continue').click(); }
      else if (await seen('triggers-continue', 100)) await v('triggers-continue').click();
      else { const opt = p.locator('[data-testid^="effect-"]:visible, [data-testid^="rumour-"]:visible').first(); if (await opt.isVisible().catch(() => false)) await opt.click(); }
    }
    const ok = await seen('answer-card', 15000);
    const headline = ok ? await v('headline').textContent() : 'NO ANSWER';
    const rule = ok ? await v('answer-card').getAttribute('data-rule') : '';
    const why = ok ? (await v('what-it-means').textContent())?.slice(0, 140) : '';
    console.log(`${prod.padEnd(16)} ${label.padEnd(30)} ${(rule || '').padEnd(24)} ${headline}\n${' '.repeat(17)}asked: ${steps.join(' → ') || '-'}\n${' '.repeat(17)}why: ${why}`);
  }
  if (errs.length) console.log(`${prod} ERRORS: ${errs.join(' | ')}`);
  await ctx.close();
}
await b.close();
console.log(rows.join('\n'));
