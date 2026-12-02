// How-to questions are answered from the product's guide (never by the decision rules, never a guess);
// anything the guide doesn't cover goes to a doctor; red flags still come first. AI is off here: this is the
// on-device fallback, which has to be right on its own.
import { expect, test } from '@playwright/test';
import { setupTyped, v } from './helpers';

const ask = async (page: import('@playwright/test').Page, q: string) => {
  await v(page, 'typed-input').fill(q);
  await v(page, 'submit-text').click();
};

test('"Can I apply it on wet hair?" → the guide’s answer, with where it came from', async ({ page }) => {
  await setupTyped(page, 'minoxidil-5');
  await ask(page, 'Can I apply it on wet hair?');
  await expect(v(page, 'info-answer')).toBeVisible({ timeout: 15_000 });
  await expect(v(page, 'info-text')).toContainText('towel-dried');
  await expect(v(page, 'answer-card')).toHaveCount(0); // not a verdict
  await v(page, 'info-ask-again').click();
  await ask(page, 'I forgot to apply it for 3 days');
  await expect(v(page, 'info-text')).toContainText('Don’t double up');
});

test('a question the guide doesn’t cover gets an honest "I won’t guess" and a doctor', async ({ page }) => {
  await setupTyped(page, 'minoxidil-5');
  await ask(page, 'Can I use it if I have a tattoo on my head?');
  await expect(v(page, 'info-not-covered')).toBeVisible({ timeout: 15_000 });
  await expect(v(page, 'info-doctor')).toBeVisible();
});

test('a worry is still a decision for the rules, and a red flag still comes first', async ({ page }) => {
  await setupTyped(page, 'minoxidil-5');
  await ask(page, 'Can I keep applying it? I have chest pain since yesterday');
  await expect(v(page, 'safety-card')).toBeVisible({ timeout: 15_000 });
  await page.goto('/');
  await ask(page, 'my hair fall has increased a lot, should I stop?');
  await expect(v(page, 'answer-card')).toBeVisible({ timeout: 15_000 });
});
