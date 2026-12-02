import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3311';
const b = await chromium.launch();
for (const [n, o] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', devices['Pixel 7']]]) {
  const p = await (await b.newContext(o)).newPage(); const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Tour Person', email: `e2e+tour${Date.now()}${n}@example.com`, password: 'test-password-123', image: 'avatar:rocket' }, headers: { origin: url } });
  await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
  await p.goto(url + '/'); await v('pick-minoxidil-5').click(); await v('start-2-4').click(); await v('typed-input').fill('My temples are going back'); await v('submit-text').click(); await v('skip-photos').click(); await v('home').waitFor();
  await p.goto(url + '/?tour=1'); await v('tour').waitFor();
  for (let i = 1; i <= 8; i++) { await p.waitForTimeout(700); if ([1, 3, 5, 8].includes(i)) await p.screenshot({ path: `qa-results/tour-${n}-${i}.png` }); const nx = v('tour-next'); if ((await nx.innerText()) === 'Got it') break; await nx.click(); }
}
await b.close(); console.log('done');
