// How-to questions with AI on: what each product's guide-grounded answer says (or that it refuses to guess).
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const CASES = [
  ['minoxidil-5', 'hair', 'bro can i put it on after gym when my head is sweaty'],
  ['minoxidil-5', 'hair', 'is it fine if I skip it on weekends'],
  ['minoxidil-5', 'hair', 'can I use it if I have a tattoo on my head?'],
  ['beard-minoxidil', 'beard', 'can I use beard oil with this'],
  ['t-booster', 'energy', 'I take BP tablets, can I take these gummies too?'],
  ['biotin-gummies', 'hair', 'I have a thyroid blood test next week, anything I should know?'],
  ['keto-shampoo', 'dandruff', 'how many times a week should I wash with it'],
];
const b = await chromium.launch();
for (const [prod, concern, q] of CASES) {
  await new Promise((r) => setTimeout(r, 21000)); // sign-ups are rate-limited (3 a minute per address)
  const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const su = await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Ask', email: `e2e+ask${Date.now()}${prod}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
  if (!su.ok()) console.log(`  sign-up ${su.status()}: ${(await su.text()).slice(0, 120)}`);
  await p.goto(url + '/'); await v(`concern-${concern}`).click(); await v(`pick-${prod}`).click(); await v('start-2-4').click(); await v('skip-bother').click();
  if (await v('skip-photos').isVisible({ timeout: 1500 }).catch(() => false)) await v('skip-photos').click();
  await v('home').waitFor(); await v('typed-input').fill(q); await v('submit-text').click();
  const t0 = Date.now();
  await p.locator('[data-testid="info-text"]:visible, [data-testid="info-not-covered"]:visible, [data-testid="answer-card"]:visible, [data-testid="ask-step"]:visible').first().waitFor({ timeout: 25000 }).catch(() => {});
  const text = await p.locator('[data-testid="info-answer"]:visible, [data-testid="answer-card"]:visible, [data-testid="ask-step"]:visible').first().innerText().catch(() => 'NOTHING');
  console.log(`\n[${prod}] ${q}  (${Date.now() - t0} ms)\n  → ${text.replace(/\n+/g, ' | ').slice(0, 330)}`);
  await ctx.close();
}
await b.close();
