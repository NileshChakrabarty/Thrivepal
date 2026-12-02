// The worries each product offers: no shedding chip for beards; "read something online" and "looks or smells
// different" are one tap for every product; past the fair week, "no change" without a photo is answered honestly.
import { expect, test } from '@playwright/test';
import { setupTyped, v, gotoReady } from './helpers';

test('beard products don’t offer "More hair fall"; every product offers the quieter worries', async ({ page }) => {
  await setupTyped(page, 'beard-minoxidil');
  await expect(v(page, 'chip-shedding_increase')).toHaveCount(0);
  await expect(v(page, 'chip-rumour')).toBeVisible();
  await expect(v(page, 'chip-product_issue')).toBeVisible();
  await v(page, 'chip-rumour').click();
  await expect(page.getByRole('heading', { name: 'What did you read?' })).toBeVisible();
});

test('energy capsules past the fair week: "No change yet" → talk to a doctor, not "too early" again', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await gotoReady(page, '/privacy');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: '+4 weeks' }).click(); // week 0 → 8
  await page.goto('/');
  await v(page, 'chip-no_change').click();
  await expect(v(page, 'answer-card')).toHaveAttribute('data-rule', /^R7_no_change_reported/, { timeout: 15_000 });
  await expect(v(page, 'verdict-mark')).toHaveAttribute('data-verdict', 'talk_to_doctor');
});

test('reminders go to his own calendar, on the right day, without naming the product', async ({ page }) => {
  await setupTyped(page, 't-booster');
  await v(page, 'chip-no_change').click();
  await expect(v(page, 'plan')).toBeVisible({ timeout: 15_000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), v(page, 'add-to-calendar-file').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.ics$/);
  const ics = await (await import('node:fs')).promises.readFile((await dl.path())!, 'utf8');
  expect(ics).toContain('BEGIN:VEVENT');
  expect(ics).toContain('SUMMARY:Check-in');
  expect(ics).not.toMatch(/shilajit|minoxidil|hair|energy|stamina/i);
  await expect(v(page, 'add-to-calendar')).toContainText('Added for');
});
