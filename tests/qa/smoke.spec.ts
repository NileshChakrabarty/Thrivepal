// Phase 1 — smoke. Runs on every browser (@xb). Point QA_URL at the live site to smoke production.
import { test, expect, v, tap, setup, ask, primaryCount } from './qa';

test.describe('Phase 1 smoke @xb', () => {
  test('S1 site loads with no console errors and no failed requests', async ({ page, log, baseURL }) => {
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    if (baseURL?.startsWith('https')) expect(page.url()).toMatch(/^https:/);
    await v(page, 'welcome').waitFor();
    await page.waitForLoadState('networkidle');
    expect(log.pageErrors).toEqual([]);
    expect(log.console).toEqual([]);
    expect(log.failed).toEqual([]);
  });

  test('S2 first screen shows a clear question and one primary action', async ({ page }) => {
    await page.goto('/');
    await v(page, 'welcome').waitFor();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Before you quit or switch, ask.');
    expect(await primaryCount(page, true)).toBeLessThanOrEqual(1); // the page repeats its one action at the end
  });

  test('S3 "See an example" reaches an answer in ≤ 3 clicks', async ({ page, log }) => {
    await page.goto('/');
    let clicks = 0;
    await tap(v(page, 'see-example')); clicks++;
    await tap(v(page, 'story-explore')); clicks++;
    await tap(v(page, 'submit-text')); clicks++;
    await expect(v(page, 'answer-card')).toBeVisible({ timeout: 15_000 });
    expect(clicks).toBeLessThanOrEqual(3);
    expect(log.ai).toEqual([]);
  });

  test('S4 own setup reaches Home in ≤ 5 screens', async ({ page }) => {
    const screens = await setup(page, 'minoxidil-5');
    expect(screens).toBeLessThanOrEqual(5);
    await expect(v(page, 'home-title')).toBeVisible();
  });

  test('S5 a typed question returns an answer', async ({ page }) => {
    await setup(page, 't-booster');
    const rule = await ask(page, 'Is it worth the money?');
    expect(rule).toMatch(/^R10_/);
    await expect(v(page, 'headline')).not.toBeEmpty();
  });
});
