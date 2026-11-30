// Screenshot every screen in light + dark. Usage: node scripts/screens.mjs [baseUrl] [outDir] [filter]
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const OUT = process.argv[3] ?? 'docs/screens';
const FILTER = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });

const v = (p, id) => p.locator(`[data-testid="${id}"]:visible`).first();
const ORDER = ['kabir', 'arjun', 'rohan', 'dev'];

async function example(p, id) {
  await p.goto(BASE + '/');
  await v(p, 'see-example').click();
  await v(p, 'home').waitFor();
  for (let i = 0; i < ORDER.indexOf(id); i++) {
    const before = await v(p, 'example-banner').innerText();
    await v(p, 'try-another').click();
    await p.waitForFunction((b) => document.querySelector('[data-testid="example-banner"]')?.textContent !== b, before);
  }
  await p.waitForTimeout(300);
}
async function answer(p, id) {
  await example(p, id);
  await v(p, 'submit-text').click();
  await v(p, 'answer-card').waitFor({ timeout: 15000 });
  await p.waitForTimeout(900);
}
async function own(p, product = 'minoxidil-5', when = 'start-2-4') {
  await p.goto(BASE + '/');
  await v(p, `pick-${product}`).click();
  await v(p, when).click();
  await v(p, 'typed-input').fill('Hair fall, Thinning on top');
  await v(p, 'submit-text').click();
  if (product === 'minoxidil-5') await v(p, 'skip-photos').click();
  await v(p, 'home').waitFor();
}

const shots = [
  { name: '01-setup-product', go: async (p) => { await p.goto(BASE + '/'); await v(p, 'product-tiles').waitFor(); } },
  { name: '02-setup-when', go: async (p) => { await p.goto(BASE + '/'); await v(p, 'pick-minoxidil-5').click(); } },
  { name: '03-setup-bothering', go: async (p) => { await p.goto(BASE + '/'); await v(p, 'pick-minoxidil-5').click(); await v(p, 'start-2-4').click(); } },
  { name: '04-setup-photo', go: async (p) => { await p.goto(BASE + '/'); await v(p, 'pick-minoxidil-5').click(); await v(p, 'start-2-4').click(); await v(p, 'typed-input').fill('Hair fall'); await v(p, 'submit-text').click(); } },
  { name: '05-home', go: async (p) => own(p) },
  { name: '06-home-example-kabir', go: async (p) => example(p, 'kabir') },
  { name: '07-answer-kabir-normal', go: async (p) => answer(p, 'kabir') },
  { name: '08-answer-arjun-improved', go: async (p) => answer(p, 'arjun') },
  { name: '09-answer-rohan-doctor', go: async (p) => answer(p, 'rohan') },
  { name: '10-answer-dev-bottle', go: async (p) => answer(p, 'dev') },
  { name: '11-photo-step-drain', go: async (p) => { await own(p, 'minoxidil-5', 'start-3m'); await v(p, 'typed-input').fill('My hair fall is more than before'); await v(p, 'submit-text').click(); await v(p, 'capture-intro').waitFor(); } },
  { name: '12-follow-up-worth', go: async (p) => { await own(p); await v(p, 'chip-worth_it').click(); await v(p, 'worth-better').waitFor(); } },
  { name: '13-menu', go: async (p) => { await own(p); await v(p, 'menu-button').click(); } },
  { name: '14-past-answers', go: async (p) => { await answer(p, 'rohan'); await p.goto(BASE + '/answers'); await v(p, 'past-answers').waitFor(); } },
  { name: '15-my-photos', go: async (p) => { await answer(p, 'rohan'); await p.goto(BASE + '/photos'); await v(p, 'my-photos').waitFor(); } },
  { name: '16-doctor-call', go: async (p) => { await answer(p, 'rohan'); await v(p, 'next-step').click(); await v(p, 'doctor-summary').waitFor(); } },
  { name: '17-refill', go: async (p) => { await own(p); await p.goto(BASE + '/decide?mode=refill'); await v(p, 'refill-flow').waitFor(); } },
  { name: '18-stop', go: async (p) => { await own(p); await p.goto(BASE + '/decide?mode=stop'); await v(p, 'stop-flow').waitFor(); } },
  { name: '19-stop-too-early', go: async (p) => { await own(p); await p.goto(BASE + '/decide?mode=stop'); await v(p, 'reason-too_early').click(); await v(p, 'stop-path-too_early').waitFor(); } },
  { name: '20-settings-privacy', go: async (p) => { await own(p); await p.goto(BASE + '/privacy'); await v(p, 'privacy').waitFor(); } },
  { name: '21-about', go: async (p) => { await own(p); await p.goto(BASE + '/about'); await v(p, 'about').waitFor(); } },
  { name: '22-for-mosaic', go: async (p) => { await p.goto(BASE + '/insights'); await v(p, 'insights').waitFor(); await p.waitForTimeout(800); } },
  { name: '24-camera', go: async (p) => { await p.goto(BASE + '/'); await v(p, 'pick-minoxidil-5').click(); await v(p, 'start-2-4').click(); await v(p, 'typed-input').fill('Hair fall'); await v(p, 'submit-text').click(); await v(p, 'take-photo').click(); await v(p, 'guided-camera').waitFor(); }, viewportOnly: true },
  { name: '23-safety', go: async (p) => { await own(p); await v(p, 'typed-input').fill('I have chest pain and feel dizzy'); await v(p, 'submit-text').click(); await v(p, 'safety-card').waitFor(); } },
];

const browser = await chromium.launch();
// DESIGN §10: every screen at 1440×900 (desktop, primary) and 390×844 (mobile). Light is the default theme.
for (const vp of [{ tag: 'desktop', width: 1440, height: 900, dpr: 1 }, { tag: 'mobile', width: 390, height: 844, dpr: 2 }]) {
  for (const s of shots) {
    if (FILTER && !s.name.includes(FILTER)) continue;
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr, colorScheme: 'light', reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(`[${s.name}] pageerror`, e.message));
    try {
      await s.go(page);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${s.name}-${vp.tag}.png`, fullPage: !s.viewportOnly });
      console.log('ok', s.name, vp.tag);
    } catch (e) {
      console.log('FAIL', s.name, vp.tag, e.message.split('\n')[0]);
    }
    await ctx.close();
  }
}
await browser.close();
