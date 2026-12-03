// Behaviours automation usually skips: the tour on a real first sign-up (not the second treatment),
// the idle warning and "Stay signed in", sign-up with an avatar through the real form.
import { chromium, devices } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:3500';
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Pixel 7'] });
await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); // behave like a person's browser
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 150)));
const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
const ok = (c, m) => console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`);
// 1. Sign up through the real form, with an avatar
await p.goto(url + '/sign-up');
await v('name').fill('Real Person'); await v('avatar-waves').click();
await v('email').fill(`e2e+real${Date.now()}@example.com`); await v('password').fill('test-password-123'); await v('agree').check();
await v('sign-up-submit').click();
await v('consent').waitFor({ timeout: 20000 }); await v('consent-all').click(); await v('consent-agree').click(); // the consent step: agree to everything
await v('product-tiles').waitFor({ timeout: 20000 });
ok(await p.locator('[data-avatar="waves"]').first().isVisible(), 'avatar chosen at sign-up shows in the top bar');
// 2. First setup → the tour starts by itself
await v('pick-minoxidil-5').click(); await v('start-2-4').click();
await v('typed-input').fill('My crown is thinning'); await v('submit-text').click();
await v('skip-photos').click(); await v('home').waitFor();
ok(await v('tour').waitFor({ timeout: 5000 }).then(() => true, () => false), 'tour starts on its own after the first setup');
ok((await p.locator('#tour-title').innerText().catch(() => '')).includes('Ask about any worry'), 'tour opens on "Ask about any worry here"');
await v('tour-skip').click();
ok(!(await v('tour').isVisible().catch(() => false)), 'Skip closes it');
await p.reload(); await v('home').waitFor(); await p.waitForTimeout(1500);
ok(!(await v('tour').isVisible().catch(() => false)), 'tour does not come back on reload');
ok((await v('starting-point').innerText()).includes('My crown is thinning'), 'starting point shown back on Home');
// 3. Second treatment → no tour
await p.goto(url + '/add'); await v('concern-energy').click(); await v('pick-t-booster').click(); await v('start-week').click(); await v('skip-bother').click(); await v('home').waitFor(); await p.waitForTimeout(1500);
ok(!(await v('tour').isVisible().catch(() => false)), 'adding a second treatment does not replay the tour');
// 4. Idle warning, then "Stay signed in"
await p.evaluate(() => localStorage.setItem('tp-last-active', String(Date.now() - (30 * 60_000 - 40_000))));
ok(await v('idle-warning').waitFor({ timeout: 10000 }).then(() => true, () => false), 'one-minute warning appears before the idle sign-out');
await v('stay-signed-in').click();
ok(!(await v('idle-warning').isVisible().catch(() => false)), '"Stay signed in" keeps him in');
ok(await v('home').isVisible(), 'still on Home, still signed in');
// 5. Bell, discreet, calendar
await v('bell').click(); ok(await v('notifications').isVisible(), 'bell opens');
await p.keyboard.press('Escape');
await v('menu-button').click(); await v('nav-discreet').click(); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
ok(!/shilajit|minoxidil/i.test(await p.locator('body').innerText()), 'discreet mode hides product names on Home');
await v('menu-button').click(); await v('nav-discreet').click(); await p.keyboard.press('Escape');
console.log(errs.length ? `page errors: ${errs.join(' | ')}` : 'page errors: none');
await b.close();
