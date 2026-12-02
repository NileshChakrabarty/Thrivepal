// Phase 4 — main flows under Fast 4G, Slow 3G and 4× CPU slowdown (Chromium DevTools protocol).
// Run against production: QA_URL=https://thrivepal.vercel.app
import { writeFileSync } from 'node:fs';
import { test, expect, v, tap, openExampleHome, signUpQA } from './qa';

const PROFILES = {
  'Fast 4G': { latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8, cpu: 1 },
  'Slow 3G': { latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8, cpu: 1 },
  '4× CPU (no throttle)': { latency: 0, downloadThroughput: -1, uploadThroughput: -1, cpu: 4 },
  'Slow 3G + 4× CPU': { latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8, cpu: 4 },
} as const;
const results: Record<string, Record<string, number>> = {};

for (const [name, p] of Object.entries(PROFILES)) {
  test(`T ${name}: first screen, example answer, own setup`, async ({ page, context }) => {
    test.setTimeout(180_000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: p.latency, downloadThroughput: p.downloadThroughput, uploadThroughput: p.uploadThroughput });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
    const r: Record<string, number> = {};
    let t = Date.now();
    await signUpQA(page); // a new member: the first screen is the product picker
    await page.goto('/', { waitUntil: 'commit' });
    await v(page, 'product-tiles').waitFor({ timeout: 90_000 });
    r['first screen usable (ms)'] = Date.now() - t;
    t = Date.now();
    await openExampleHome(page);
    await v(page, 'home').waitFor({ timeout: 60_000 });
    r['See an example → Home (ms)'] = Date.now() - t;
    t = Date.now();
    await tap(v(page, 'submit-text'));
    await v(page, 'answer-card').waitFor({ timeout: 60_000 });
    r['See answer → answer (ms)'] = Date.now() - t;
    t = Date.now();
    await tap(v(page, 'exit-example'));
    await v(page, 'product-tiles').waitFor({ timeout: 60_000 });
    await tap(v(page, 'pick-t-booster'));
    await tap(v(page, 'start-week'));
    await tap(v(page, 'skip-bother'));
    await v(page, 'home').waitFor({ timeout: 60_000 });
    r['own setup taps → Home (ms)'] = Date.now() - t;
    r['JS transferred (KB)'] = Math.round(await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => (e as PerformanceResourceTiming).initiatorType === 'script' || e.name.endsWith('.js')).reduce((n, e) => n + (e as PerformanceResourceTiming).transferSize, 0)) / 1024);
    results[name] = r;
    writeFileSync('qa-results/throttle.json', JSON.stringify(results, null, 2));
    await test.info().attach('timings', { body: JSON.stringify(r, null, 2), contentType: 'application/json' });
    expect(r['See answer → answer (ms)']).toBeLessThan(15_000);
  });
}
