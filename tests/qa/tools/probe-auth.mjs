// Sign up through the form and report what the app shows.
import { chromium } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3600';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();
p.on('console', (m) => { if (m.type() !== 'log') console.log('console', m.type(), m.text().slice(0, 240)); });
p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
p.on('response', (r) => { if (r.url().includes('/api/')) console.log('api', r.status(), r.request().method(), r.url().replace(url, '')); });
const vis = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
await p.goto(url + '/sign-up');
await vis('name').fill('Probe'); await vis('email').fill(`e2e+probe${Date.now()}@example.com`); await vis('password').fill('test-password-123'); await vis('agree').check();
await vis('sign-up-submit').click();
await vis('consent').waitFor({ timeout: 20000 }); await vis('consent-all').click(); await vis('consent-agree').click(); // the consent step: agree to everything
await p.waitForTimeout(5000);
console.log('url', p.url());
console.log('cookies', (await ctx.cookies()).map((c) => `${c.name} secure=${c.secure}`).join(', '));
console.log('storage', await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k).slice(0, 80)])))));
console.log('testids', await p.evaluate(() => [...document.querySelectorAll('[data-testid]')].filter((e) => e.offsetParent).map((e) => e.dataset.testid).join(',')));
await b.close();
