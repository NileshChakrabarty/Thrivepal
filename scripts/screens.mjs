// Screenshot every screen in light + dark (DESIGN §10). Usage: node scripts/screens.mjs [baseUrl] [outDir] [filter]
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const OUT = process.argv[3] ?? 'docs/screens';
const FILTER = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });

const shots = [
  { name: '01-landing', go: async (p) => p.goto(BASE + '/') },
  { name: '02-sample-playback', go: async (p) => { await p.goto(BASE + '/doubt?sample=kabir'); await p.waitForTimeout(900); } },
  { name: '03-answer-kabir-on-track', go: async (p) => sample(p, 'kabir') },
  { name: '04-answer-arjun-worth-it', go: async (p) => sample(p, 'arjun') },
  { name: '05-answer-rohan-doctor', go: async (p) => sample(p, 'rohan') },
  { name: '06-answer-dev-bottle', go: async (p) => sample(p, 'dev') },
  { name: '07-journey-kabir', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/journey'); await p.waitForSelector('[data-testid=journey-home]'); } },
  { name: '08-doctor-summary-rohan', go: async (p) => { await sample(p, 'rohan'); await p.goto(BASE + '/doctor-summary/sample-rohan'); await p.waitForSelector('[data-testid=doctor-summary]'); } },
  { name: '09-doubt-input', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/doubt'); await p.waitForSelector('[data-testid=doubt-input]'); } },
  { name: '10-doubt-rumour', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/doubt?chip=rumour'); await p.waitForSelector('[data-testid=doubt-step]'); } },
  { name: '11-doubt-capture-drain', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/doubt?chip=shedding_increase'); await p.waitForSelector('[data-testid=guided-camera]'); } },
  { name: '12-start-pack', go: async (p) => { await p.goto(BASE + '/start'); await p.waitForSelector('[data-testid=day-zero]'); } },
  { name: '13-start-voice', go: async (p) => { await p.goto(BASE + '/start'); await p.click('[data-testid=choose-instead]'); await p.click('[data-testid=pick-minoxidil-5]'); await p.click('[data-testid=start-today]'); await p.click('[data-testid=dose-twice]'); await p.click('[data-testid=step-next]'); await p.click('[data-testid=skip-photos]'); } },
  { name: '14-start-expectations', go: async (p) => { await p.goto(BASE + '/start'); await p.click('[data-testid=choose-instead]'); await p.click('[data-testid=pick-t-booster]'); await p.click('[data-testid=start-today]'); await p.click('[data-testid=step-next]'); await p.fill('[data-testid=typed-input]', 'I am wiped out by 4pm and skip the gym. Sleep is bad.'); await p.click('[data-testid=baseline-extract]'); await p.waitForSelector('[data-testid=marker-chips]'); await p.click('[data-testid=step-next]'); } },
  { name: '15-decide-stop', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/decide?mode=stop'); await p.waitForSelector('[data-testid=stop-flow]'); } },
  { name: '16-decide-refill', go: async (p) => { await sample(p, 'arjun'); await p.goto(BASE + '/decide?mode=refill'); await p.waitForSelector('[data-testid=refill-flow]'); } },
  { name: '17-insights', go: async (p) => { await p.goto(BASE + '/insights'); await p.waitForSelector('[data-testid=insights]'); await p.waitForTimeout(800); } },
  { name: '18-privacy', go: async (p) => { await p.goto(BASE + '/privacy'); await p.waitForSelector('[data-testid=privacy]'); } },
  { name: '19-about', go: async (p) => { await p.goto(BASE + '/about'); } },
  { name: '20-safety-card', go: async (p) => { await sample(p, 'kabir'); await p.goto(BASE + '/doubt'); await p.fill('[data-testid=typed-input]', 'I have chest pain and feel dizzy'); await p.click('[data-testid=submit-text]'); await p.waitForSelector('[data-testid=safety-card]'); } },
];

async function sample(p, id) {
  await p.goto(BASE + `/doubt?sample=${id}`);
  await p.waitForSelector('[data-testid=answer-card]', { timeout: 15000 });
  await p.waitForTimeout(900);
}

const browser = await chromium.launch();
for (const scheme of ['light', 'dark']) {
  for (const vp of [{ tag: 'mobile', width: 390, height: 844 }]) {
    for (const s of shots) {
      if (FILTER && !s.name.includes(FILTER)) continue;
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(`[${s.name}] pageerror`, e.message));
      try {
        await s.go(page);
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${OUT}/${s.name}-${scheme}.png`, fullPage: true });
        console.log('ok', s.name, scheme);
      } catch (e) {
        console.log('FAIL', s.name, scheme, e.message.split('\n')[0]);
      }
      await ctx.close();
    }
  }
  if (!FILTER || 'desktop'.includes(FILTER)) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 }, colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    await page.screenshot({ path: `${OUT}/00-desktop-landing-${scheme}.png` });
    await sample(page, 'rohan');
    await page.screenshot({ path: `${OUT}/00-desktop-answer-${scheme}.png` });
    await ctx.close();
  }
}
await browser.close();
