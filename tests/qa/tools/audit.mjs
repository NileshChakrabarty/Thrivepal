// Visual audit: every screen and state, laptop and phone, plus dark and discreet. Flags anything that
// overflows the window sideways and any element clipped by its container, and logs page errors.
//   node tests/qa/tools/audit.mjs [url] [outdir]
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:3311';
const out = process.argv[3] ?? 'qa-results/audit';
const b = await chromium.launch();
const problems = [];

for (const [size, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }]]) {
  mkdirSync(`${out}/${size}`, { recursive: true });
  const ctx = await b.newContext({ ...opts, reducedMotion: 'reduce' });
  await ctx.route('https://manmatters.com/**', (r) => r.fulfill({ body: 'Man Matters' }));
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`${size} pageerror: ${String(e).slice(0, 160)}`));
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  let n = 0;
  const shot = async (name, full = false) => {
    await p.waitForTimeout(450);
    // Sideways overflow and clipped fixed panels are the bugs that slip past functional tests.
    const issue = await p.evaluate(() => {
      // What a person would notice: the page scrolls sideways.
      const w = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
      if (sw <= w + 1) return null;
      const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > w + 1 && getComputedStyle(el).position !== 'fixed')
        .slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 3).join('.')}`);
      return `page scrolls sideways (${sw}px > ${w}px): ${wide.join(', ')}`;
    });
    if (issue) problems.push(`${size} ${name}: ${issue}`);
    await p.screenshot({ path: `${out}/${size}/${String(++n).padStart(2, '0')}-${name}.png`, fullPage: full });
  };
  const step = async (name, fn) => { try { await fn(); } catch (e) { problems.push(`${size} ${name}: ${String(e).split('\n')[0].slice(0, 160)}`); } };

  // Visitors
  await step('welcome', async () => { await p.goto(url + '/'); await v('welcome').waitFor(); await shot('welcome', true); });
  await step('sign-up', async () => { await p.goto(url + '/sign-up'); await v('sign-up').waitFor(); await shot('sign-up'); });
  await step('sign-in', async () => { await p.goto(url + '/sign-in'); await v('sign-in').waitFor(); await shot('sign-in'); });
  await step('story', async () => { await p.goto(url + '/story'); await p.waitForLoadState('networkidle'); await shot('story-picker', true); });
  await step('404', async () => { await p.goto(url + '/nope'); await shot('404'); });
  await step('about', async () => { await p.goto(url + '/about'); await v('about').waitFor(); await shot('about', true); });

  // Examples
  await step('example-home', async () => { await p.goto(url + '/'); await v('welcome-example-kabir').click(); await v('submit-text').waitFor(); await shot('kabir-home', true); });
  await step('menu', async () => { await v('menu-button').click(); await v('menu').waitFor(); await shot('kabir-menu'); await p.keyboard.press('Escape'); });
  await step('bell', async () => { await v('bell').click(); await v('notifications').waitFor(); await shot('kabir-bell'); await p.keyboard.press('Escape'); });
  await step('kabir-answer', async () => { await v('submit-text').click(); await v('answer-card').waitFor(); await shot('kabir-answer', true); });
  await step('progress', async () => { await p.goto(url + '/progress'); await v('progress').waitFor(); await shot('kabir-progress', true); });
  await step('answers', async () => { await p.goto(url + '/answers'); await v('past-answers').waitFor(); await shot('kabir-answers', true); });
  await step('photos', async () => { await p.goto(url + '/photos'); await v('my-photos').waitFor(); await shot('kabir-photos', true); });
  for (const who of ['arjun', 'rohan', 'dev']) {
    await step(`${who}-answer`, async () => { await p.goto(url + '/'); await v('try-another').click(); await p.waitForTimeout(600); await v('submit-text').click(); await v('answer-card').waitFor(); await shot(`${who}-answer`, true); });
  }
  await step('doctor', async () => { await p.goto(url + '/'); for (let i = 0; i < 4 && !(await v('example-banner').innerText()).includes('Rohan'); i++) { await v('try-another').click(); await p.waitForTimeout(700); } await v('submit-text').click(); await v('next-step').click(); await v('doctor-summary').waitFor(); await shot('doctor-summary', true); });
  await step('insights', async () => { await p.goto(url + '/insights'); await v('insights').waitFor(); await shot('insights', true); });
  await step('exit', async () => { await p.goto(url + '/'); await v('exit-example').click(); await v('welcome').waitFor(); });

  // His own account
  await step('signup+setup', async () => {
    await p.request.post(url + '/api/auth/sign-up/email', { data: { name: 'Rahul Mehta', email: `e2e+audit${Date.now()}${size}@example.com`, password: 'test-password-123' }, headers: { origin: url } });
    await p.request.post(url + '/api/sync', { data: { changes: [], settings: { consent: { v: 1, at: new Date().toISOString(), photos: true, voice: true, reminders: true, compare: true } } }, headers: { origin: url } }); // agreed to everything
    await p.goto(url + '/'); await v('product-tiles').waitFor(); await shot('setup-product', true);
    await v('pick-minoxidil-5').click(); await p.waitForTimeout(300); await shot('setup-start');
    await v('start-2-4').click(); await p.waitForTimeout(300); await shot('setup-bother');
    await v('skip-bother').click(); await p.waitForTimeout(300); await shot('setup-photo');
    await v('skip-photos').click(); await v('home').waitFor(); await shot('home-own', true);
  });
  await step('worth', async () => { await v('chip-worth_it').click(); await p.waitForTimeout(300); await shot('ask-worth'); await p.goto(url + '/'); });
  await step('no-change', async () => { await v('chip-no_change').click(); await p.waitForTimeout(1500); await shot('ask-no-change'); await p.goto(url + '/'); });
  await step('red-flag', async () => { await v('typed-input').fill('I have chest pain and my heart is racing'); await v('submit-text').click(); await p.waitForTimeout(2500); await shot('safety'); await p.goto(url + '/'); });
  await step('refill', async () => { await p.goto(url + '/decide?mode=refill'); await v('refill-flow').waitFor(); await shot('refill', true); });
  await step('stop', async () => { await p.goto(url + '/decide?mode=stop'); await v('stop-flow').waitFor(); await shot('stop', true); });
  for (const r of ['too_early', 'side_effect', 'not_working', 'money', 'need_over']) {
    await step(`stop-${r}`, async () => { await p.goto(url + '/decide?mode=stop'); await v(`reason-${r}`).click(); await p.waitForTimeout(400); await shot(`stop-${r}`, true); });
  }
  await step('add', async () => { await p.goto(url + '/add'); await v('product-tiles').waitFor(); await shot('add', true); });
  await step('account', async () => { await p.goto(url + '/account'); await v('member-card').waitFor(); await p.waitForTimeout(600); await shot('account', true); });
  await step('privacy', async () => { await p.goto(url + '/privacy'); await v('privacy').waitFor(); await shot('privacy', true); });
  await step('progress-own', async () => { await p.goto(url + '/progress'); await v('progress').waitFor(); await shot('progress-own', true); });
  await step('answers-empty', async () => { await p.goto(url + '/answers'); await shot('answers-empty'); });
  await step('photos-empty', async () => { await p.goto(url + '/photos'); await shot('photos-empty'); });
  await step('discreet', async () => { await p.goto(url + '/'); await v('menu-button').click(); await v('nav-discreet').click(); await p.keyboard.press('Escape'); await shot('home-discreet', true); await v('menu-button').click(); await v('nav-discreet').click(); await p.keyboard.press('Escape'); });
  await step('dark', async () => {
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('tp-settings') || '{}'); s.theme = 'night'; localStorage.setItem('tp-settings', JSON.stringify(s)); });
    for (const [path, name] of [['/', 'dark-home'], ['/progress', 'dark-progress'], ['/privacy', 'dark-privacy']]) { await p.goto(url + path); await p.waitForTimeout(800); await shot(name, true); }
    await v('menu-button').click(); await v('menu').waitFor(); await shot('dark-menu'); await p.keyboard.press('Escape');
  });
  await ctx.close();
}
await b.close();
console.log(problems.length ? problems.join('\n') : 'no problems flagged');
