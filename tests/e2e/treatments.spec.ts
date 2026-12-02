// More than one treatment: add, switch, and every per-treatment screen follows the one you picked.
import { expect, test } from '@playwright/test';
import { setupTyped, tapUntil, v, gotoReady } from './helpers';

test('two treatments: add from Home, switch, menu lists both, refill links to that product on manmatters.com', async ({ page }) => {
  await page.context().route('https://manmatters.com/**', (r) => r.fulfill({ body: 'Man Matters' }));
  await setupTyped(page, 'minoxidil-5');
  await expect(v(page, 'home-top')).toBeVisible();
  await expect(v(page, 'just-added')).toContainText('Using anything else from Man Matters?');
  await v(page, 'add-another').click();
  await expect(page).toHaveURL(/\/add$/);
  await v(page, 'product-search').fill('shilajit');
  await expect(page.locator('[data-testid="product-tiles"] button[data-sku]')).toHaveCount(3);
  await page.locator('[data-testid="product-tiles"] button[data-sku]').first().click();
  await v(page, 'start-week').click();
  await v(page, 'skip-bother').click();
  await expect(v(page, 'treatments').locator('button[aria-pressed]')).toHaveCount(2);
  await expect(v(page, 'home-title')).toContainText('Shilajit');

  // Switch back from the strip
  await v(page, 'treatments').locator('button[aria-pressed="false"]').click();
  await expect(v(page, 'home-title')).toContainText('Minoxidil');

  // Menu: this treatment, your treatments (both), add
  await v(page, 'menu-button').click();
  const vh = page.viewportSize()!.height;
  const menu = await v(page, 'menu').boundingBox();
  expect(menu!.height).toBeGreaterThanOrEqual(vh - 2); // full height on a phone too
  await expect(v(page, 'menu').locator('[data-testid^="menu-treatment-"]')).toHaveCount(2);
  await expect(v(page, 'menu-add')).toBeVisible();
  await v(page, 'menu-refill').click();
  await expect(v(page, 'refill-yes')).toHaveAttribute('href', /^https:\/\/manmatters\.com\/dp\/.*utm_source=thrivepal/);
  await expect(v(page, 'decide-switcher').locator('button')).toHaveCount(2);

  // Regression: Refill → "I want to stop" from the menu used to stay on Refill.
  await v(page, 'menu-button').click();
  await v(page, 'menu-stop').click();
  await expect(v(page, 'stop-flow')).toBeVisible();
  await v(page, 'menu-button').click();
  await v(page, 'menu-refill').click();
  await expect(v(page, 'refill-flow')).toBeVisible();
});

test('account: member card and treatments; privacy: start date can be fixed; no hair counts anywhere', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await page.goto('/account');
  await expect(v(page, 'member-card')).toContainText('Member since');
  await expect(v(page, 'member-line')).toContainText(/Week \d+ of|weeks of|top \d+%/);
  await expect(v(page, 'account-treatments')).toContainText('Week');
  const standing = await page.request.get('/api/account/standing');
  expect(standing.ok()).toBe(true);
  const s = await standing.json();
  expect(s.members).toBeGreaterThanOrEqual(1);
  expect(s.top === null || (s.top >= 1 && s.top <= 100)).toBe(true);

  await gotoReady(page, '/privacy');
  const date = page.locator('[data-testid^="start-"]:visible').first();
  await date.fill('2026-10-01');
  await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible();
  await expect(v(page, 'stored-list')).toContainText('Voice notes');
  await expect(page.locator('main')).not.toContainText(/hair count/i);
  await page.goto('/');
  await expect(v(page, 'home-title')).toContainText(/Week (8|9|10)\b/);
});

test('tapping the logo goes home and replays the opening animation, without blocking taps', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await gotoReady(page, '/privacy');
  await expect(page.locator('html')).toHaveAttribute('data-splash', 'off'); // automated browsers skip it on load
  await v(page, 'back-home').click();
  await expect(page.locator('html')).toHaveAttribute('data-splash', 'on');
  await expect(page.getByTestId('splash')).toBeVisible();
  await expect(v(page, 'home')).toBeVisible();
  await v(page, 'typed-input').fill('still works'); // taps go through while it plays
  await expect(page.getByTestId('splash')).toBeHidden({ timeout: 4000 });
});

test('keyboard: the menu takes focus when it opens, keeps Tab inside, and gives focus back on Escape', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await v(page, 'menu-button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Close menu' }).last()).toBeFocused();
  for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="menu"]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(v(page, 'menu-button')).toBeFocused();
});

test('discreet mode: the product name appears nowhere on screen — pages, headlines, lists, the bell', async ({ page }) => {
  await setupTyped(page, 't-booster'); // Shilajit Gummies
  await gotoReady(page, '/privacy');
  await tapUntil(v(page, 'toggle-discreet'), 'aria-checked', 'true');
  for (const path of ['/', '/progress', '/decide?mode=refill', '/decide?mode=stop', '/account', '/privacy', '/answers', '/photos']) {
    await gotoReady(page, path);
    await page.waitForTimeout(600);
    expect(await page.locator('body').innerText(), path).not.toMatch(/shilajit/i);
  }
  await gotoReady(page, '/');
  await v(page, 'bell').click();
  await expect(v(page, 'notifications')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/shilajit/i);
});
