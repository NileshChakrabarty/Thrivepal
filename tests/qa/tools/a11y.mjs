// WCAG 2.2 AA (axe) on every page, light and dark, phone and laptop.
//   node tests/qa/tools/a11y.mjs [url]
import { chromium, devices } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
const url = process.argv[2] ?? 'http://localhost:3311';
const b = await chromium.launch();
const out = [];
for (const theme of ['day', 'night']) for (const [size, opts] of [['phone', devices['Pixel 7']], ['laptop', { viewport: { width: 1440, height: 900 } }]]) {
  const ctx = await b.newContext({ ...opts, reducedMotion: 'reduce' });
  await ctx.addInitScript((t) => { const s = JSON.parse(localStorage.getItem('tp-settings') || '{}'); s.theme = t; localStorage.setItem('tp-settings', JSON.stringify(s)); }, theme);
  const p = await ctx.newPage();
  const v = (id) => p.locator(`[data-testid="${id}"]:visible`).first();
  const check = async (name) => {
    await p.waitForTimeout(700);
    const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    for (const x of r.violations) out.push(`${theme}/${size} ${name}: ${x.id} (${x.impact}) ×${x.nodes.length} — ${x.nodes[0].target.join(' ')} — ${x.nodes[0].failureSummary?.split('\n')[1]?.trim().slice(0, 120) ?? ''}`);
  };
  await p.goto(url + '/'); await v('welcome').waitFor(); await check('welcome');
  await p.goto(url + '/sign-up'); await check('sign-up');
  await p.goto(url + '/story'); await check('story');
  await p.goto(url + '/about'); await check('about');
  await p.goto(url + '/'); await v('welcome-example-kabir').click(); await v('submit-text').waitFor(); await check('home(example)');
  await v('submit-text').click(); await v('answer-card').waitFor(); await p.waitForTimeout(1200); await check('answer');
  await p.goto(url + '/progress'); await v('progress').waitFor(); await check('progress');
  await p.goto(url + '/photos'); await check('photos');
  await p.goto(url + '/answers'); await check('answers');
  await p.goto(url + '/decide?mode=refill'); await check('refill');
  await p.goto(url + '/decide?mode=stop'); await check('stop');
  await p.goto(url + '/insights'); await check('insights');
  await p.goto(url + '/'); await v('menu-button').click(); await v('menu').waitFor(); await check('menu');
  await p.keyboard.press('Escape'); await v('bell').click(); await check('bell');
  await ctx.close();
}
await b.close();
console.log(out.length ? [...new Set(out)].join('\n') : 'no violations');
